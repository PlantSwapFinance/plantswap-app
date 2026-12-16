import React, { useCallback, useState } from 'react'
import styled from 'styled-components'
import { Contract, formatUnits } from 'ethers'
import { abi as IUniswapV2Router02ABI } from '@uniswap/v2-periphery/build/IUniswapV2Router02.json'
import {
  Button,
  ButtonMenu,
  BinanceIcon,
  ButtonMenuItem,
  Card,
  CardBody,
  Flex,
  Heading,
  Input,
  LinkExternal,
  Message,
  Skeleton,
  Text,
  Toggle,
} from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import usePersistState from 'hooks/usePersistState'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useUserSlippageTolerance } from 'state/user/hooks'
import { DEFAULT_GAS_LIMIT } from 'config'
import { DEFAULT_DEADLINE_FROM_NOW, ROUTER_ADDRESS } from 'config/constants'
import {
  BURN_ADDRESS,
  BURN_ISOLATED_WALLET,
  BURN_WALLET,
  DEVELOPMENT_FUND_SPLIT,
  DEVELOPMENT_FUND_WALLET,
  OPERATING_DEV_WALLET,
  OPERATING_MAIN_WALLET,
  PLANTSWAP_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from 'config/constants/fundWallets'
import { getBep20Contract } from 'utils/contractHelpers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { submitAndWait } from 'utils/calls/farms'
import { recordBurn } from 'utils/calls/burnEvents'
import { getBscScanLink, getSigner, isAddress } from 'utils'
import { applySlippage, RouteQuote, splitBalance } from 'utils/fundSplit'
import getTokenLogoURL from 'utils/getTokenLogoURL'
import Logo from 'components/Logo/Logo'
import useWalletTokenBalances, { NATIVE_TOKEN, TokenBalance } from './useWalletTokenBalances'
import { isPlant, quotePlant, usePlantQuotes, useUsdValues } from './routerQuotes'
import donations from 'config/constants/donations'
import FundSaleCard from './FundSaleCard'
import FixedPriceSaleControls from './FixedPriceSaleControls'
import MasterGardenerControls from './MasterGardenerControls'

/** The wallets behind the child tabs of the burn wallet and operating expenses tabs, in tab order. */
const BURN_WALLETS = [BURN_WALLET, BURN_ISOLATED_WALLET]
const OPERATING_WALLETS = [OPERATING_MAIN_WALLET, OPERATING_DEV_WALLET, PLANTSWAP_MAIN_WALLET]

/** The operating child tab that holds the PlantSwap Manager wallet, owner of the MasterGardener and the sale. */
const MANAGER_CHILD = 2

/** Balances under this USD value are hidden while "hide small balances" is on. */
const MIN_VISIBLE_USD = 0.01

enum Mode {
  DEVELOPMENT_FUND = 0,
  BURN = 1,
  TREE_PLANTING = 2,
  OPERATING_EXPENSES = 3,
}

// 'toBurnWallet': the split's burn share, sent to the burn wallet, which burns it from there.
// 'burn': PLANT sent straight to the dead address, from the burn wallet.
// 'buyAndBurn': swapped for PLANT on the router, with the PLANT sent straight to the dead address.
// 'buyPlant': swapped for PLANT on the router, with the PLANT sent back to the Development Fund to be split.
// 'toTreasury': the split's treasury share, sent to the main operating expenses wallet.
type Step = { kind: 'toBurnWallet' | 'trees' | 'toTreasury' | 'burn' | 'buyAndBurn' | 'buyPlant'; amount: bigint }

const formatUsd = (value: number) =>
  `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}$`

const formatAmount = (amount: bigint, decimals: number) => {
  const value = Number(formatUnits(amount, decimals))
  if (amount > 0n && value < 0.000001) return '<0.000001'
  return value.toLocaleString(undefined, { maximumFractionDigits: 6 })
}

/** The chain a donation was sent on, from its explorer link. */
const getExplorerChain = (txUrl: string) => {
  const host = new URL(txUrl).hostname
  if (host.includes('etherscan')) return 'Ethereum'
  if (host.includes('bscscan')) return 'BNB Smart Chain'
  return host
}

const shortTx = (txUrl: string) => {
  const hash = txUrl.split('/').pop() ?? txUrl
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`
}

const sameAddress = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase())

/** BNB pays the wallets' gas: it is listed for information and never split, swapped or burned. */
const isNative = (token: TokenBalance) => token.address === NATIVE_TOKEN

const getSplit = (token: TokenBalance) => splitBalance(token.balance, DEVELOPMENT_FUND_SPLIT)

/**
 * Columns the table can be sorted by. Amounts of different tokens are not comparable, so the
 * balance and split columns sort by USD value, and the PLANT columns by the PLANT they amount to.
 */
type SortKey = 'token' | 'balance' | 'burn' | 'trees' | 'treasury' | 'buys' | 'burned'
type Sort = { key: SortKey; direction: 'asc' | 'desc' }

/** The value a row sorts by in `key`, or null when it has none (such rows sort last). */
const sortValue = (
  token: TokenBalance,
  key: SortKey,
  usdValues: Record<string, number>,
  plantQuotes: Record<string, RouteQuote | null>,
): string | number | null => {
  if (key === 'token') return token.symbol.toLowerCase()
  const usd = usdValues[token.address]
  // A part of the balance is worth its share of the token's USD value.
  const shareUsd = (amount: bigint) =>
    usd === undefined || token.balance === 0n ? null : (usd * Number(amount)) / Number(token.balance)
  const plantBought = () => {
    const quote = plantQuotes[token.address]
    return quote ? Number(formatUnits(quote.amountOut, 18)) : null
  }
  switch (key) {
    case 'balance':
      return usd ?? null
    case 'burn':
      return isNative(token) ? null : shareUsd(getSplit(token).burn)
    case 'trees':
      return isNative(token) ? null : shareUsd(getSplit(token).trees)
    case 'treasury':
      return isNative(token) ? null : shareUsd(getSplit(token).treasury)
    case 'buys':
      return isNative(token) || isPlant(token) || token.isLp ? null : plantBought()
    case 'burned':
      if (isPlant(token)) return Number(formatUnits(token.balance, token.decimals))
      return isNative(token) || token.isLp ? null : plantBought()
    default:
      return null
  }
}

const compareRows = (a: string | number | null, b: string | number | null, direction: Sort['direction']) => {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1
  const order = typeof a === 'string' && typeof b === 'string' ? a.localeCompare(b) : Number(a) - Number(b)
  return direction === 'asc' ? order : -order
}

const SortableHeader: React.FC<{ label: string; sortKey: SortKey; sort: Sort; onSort: (key: SortKey) => void }> = ({
  label,
  sortKey,
  sort,
  onSort,
}) => {
  const active = sort.key === sortKey
  const arrow = active ? (sort.direction === 'asc' ? '▲' : '▼') : '↕'
  return (
    <th aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <SortButton type="button" onClick={() => onSort(sortKey)}>
        {label} <span aria-hidden="true">{arrow}</span>
      </SortButton>
    </th>
  )
}

const getLogoSrcs = (address: string) => [
  `/images/tokens/${address}.svg`,
  `/images/tokens/${address}.png`,
  getTokenLogoURL(address),
]

const TokenIcon: React.FC<{ token: TokenBalance }> = ({ token }) => {
  if (isNative(token)) return <BinanceIcon width="24px" />
  return (
    <Flex>
      {token.logos.map((address, i) => (
        <TokenLogo
          key={address}
          srcs={getLogoSrcs(address)}
          alt={`${token.symbol} logo`}
          width="24px"
          height="24px"
          style={i > 0 ? { marginLeft: '-8px' } : undefined}
        />
      ))}
    </Flex>
  )
}

const FundSplit: React.FC = () => {
  const { t } = useTranslation()
  const { account, library } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const addTransaction = useTransactionAdder()
  const [slippageBips] = useUserSlippageTolerance()

  const [mode, setMode] = useState(Mode.DEVELOPMENT_FUND)
  const [burnChild, setBurnChild] = useState(0)
  const [operatingChild, setOperatingChild] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [extraTokenInput, setExtraTokenInput] = useState('')
  const [extraTokens, setExtraTokens] = usePersistState([], {
    localStorageKey: 'plantswap_fund_split_extra_tokens',
  })
  // Steps still to send per token. A split computes both amounts from one balance up front, so
  // when its second transfer fails it resumes with the same amounts instead of re-splitting what is left.
  const [pendingSteps, setPendingSteps] = useState<Record<string, Step[]>>({})
  const [busyToken, setBusyToken] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>({ key: 'token', direction: 'asc' })

  const wallet = {
    [Mode.DEVELOPMENT_FUND]: DEVELOPMENT_FUND_WALLET,
    [Mode.BURN]: BURN_WALLETS[burnChild],
    [Mode.TREE_PLANTING]: TREE_PLANTING_WALLET,
    [Mode.OPERATING_EXPENSES]: OPERATING_WALLETS[operatingChild],
  }[mode]
  const isWalletOwner = sameAddress(account, wallet)
  const { balances, isLoading, error } = useWalletTokenBalances(wallet, extraTokens, refreshKey)
  const { values: usdValues, loaded: pricesLoaded } = useUsdValues(balances)
  // The operating expenses and tree planting wallets are shown for information: no split, swap or burn there.
  const isInfoOnly = mode === Mode.OPERATING_EXPENSES || mode === Mode.TREE_PLANTING
  const plantQuotes = usePlantQuotes(balances, !isInfoOnly)
  const showWallet = (target: Mode) => {
    setMode(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const [hideSmall, setHideSmall] = usePersistState(true, { localStorageKey: 'plantswap_fund_split_hide_small' })
  // Hide only once prices are in, and never a token whose split is half done.
  const visibleBalances =
    hideSmall && pricesLoaded
      ? balances.filter(
          (token) => (usdValues[token.address] ?? 0) >= MIN_VISIBLE_USD || pendingSteps[token.address]?.length,
        )
      : balances
  const hiddenCount = balances.length - visibleBalances.length
  const plantBalance = balances.find(isPlant)?.balance ?? 0n

  /**
   * Swaps `amountIn` of the token for PLANT, sent to `recipient`: the burn address, or the Development
   * Fund itself so the PLANT bought gets split. Approves the router first if needed.
   */
  const buyPlant = async (
    token: TokenBalance,
    amountIn: bigint,
    signer,
    contract: Contract,
    recipient: typeof BURN_ADDRESS | typeof DEVELOPMENT_FUND_WALLET,
  ) => {
    const burns = recipient === BURN_ADDRESS
    const quote = await quotePlant(token, amountIn)
    if (!quote) throw new Error(`No route from ${token.symbol} to PLANT`)
    const router = new Contract(ROUTER_ADDRESS, IUniswapV2Router02ABI, signer)
    const amountOutMin = applySlippage(quote.amountOut, slippageBips)
    const deadline = Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_FROM_NOW
    const amount = `${formatAmount(amountIn, token.decimals)} ${token.symbol}`
    const summary = `${burns ? 'Buy and burn' : 'Buy'} ${formatAmount(quote.amountOut, 18)} PLANT with ${amount}`
    const allowance = BigInt((await contract.allowance(account, ROUTER_ADDRESS)).toString())
    if (allowance < amountIn) {
      await submitAndWait(
        callWithEstimateGas(contract, 'approve', [ROUTER_ADDRESS, amountIn], { fallbackGasLimit: DEFAULT_GAS_LIMIT }),
        (tx) =>
          addTransaction(tx, {
            summary: `Approve ${amount}`,
            approval: { tokenAddress: token.address, spender: ROUTER_ADDRESS },
          }),
      )
    }
    const hash = await submitAndWait(
      callWithEstimateGas(router, 'swapExactTokensForTokensSupportingFeeOnTransferTokens', [
        amountIn,
        amountOutMin,
        quote.path,
        recipient,
        deadline,
      ]),
      (tx) => addTransaction(tx, { summary }),
    )
    if (burns) await recordBurn(hash)
    toastSuccess(burns ? t('PLANT burned') : t('PLANT bought'), summary)
  }

  /** The PLANT a token's balance buys, or why it cannot. */
  const renderPlantQuote = (token: TokenBalance) => {
    if (token.isLp) return <Text color="textSubtle">{t('Remove liquidity first')}</Text>
    const quote = plantQuotes[token.address]
    if (quote === undefined) return <Skeleton width="80px" height="16px" />
    if (quote === null) return <Text color="textSubtle">{t('No route to PLANT')}</Text>
    return `≈ ${formatAmount(quote.amountOut, 18)} PLANT`
  }

  const sendSteps = useCallback(
    async (token: TokenBalance, steps: Step[]) => {
      setBusyToken(token.address)
      setPendingSteps((prev) => ({ ...prev, [token.address]: steps }))
      try {
        const signer = await getSigner(library, account)
        const contract = getBep20Contract(token.address, signer)
        let remaining = steps
        for (const step of steps) {
          const amount = `${formatAmount(step.amount, token.decimals)} ${token.symbol}`
          if (step.kind === 'buyAndBurn' || step.kind === 'buyPlant') {
            const recipient = step.kind === 'buyAndBurn' ? BURN_ADDRESS : DEVELOPMENT_FUND_WALLET
            await buyPlant(token, step.amount, signer, contract, recipient)
          } else {
            const { to, summary } = {
              toBurnWallet: { to: BURN_WALLET, summary: `Send ${amount} to the burn wallet` },
              trees: { to: TREE_PLANTING_WALLET, summary: `Send ${amount} to plant trees` },
              toTreasury: { to: OPERATING_MAIN_WALLET, summary: `Send ${amount} to the treasury` },
              burn: { to: BURN_ADDRESS, summary: `Burn ${amount}` },
            }[step.kind]
            const hash = await submitAndWait(
              callWithEstimateGas(contract, 'transfer', [to, step.amount], { fallbackGasLimit: DEFAULT_GAS_LIMIT }),
              (tx) => addTransaction(tx, { summary }),
            )
            if (step.kind === 'burn') await recordBurn(hash)
            toastSuccess(t('Transfer confirmed'), summary)
          }
          remaining = remaining.slice(1)
          setPendingSteps((prev) => ({ ...prev, [token.address]: remaining }))
        }
      } catch (e) {
        console.error(e)
        toastError(
          t('Transfer failed'),
          t('Nothing else was sent for %symbol%. Retry to send the remaining part.', { symbol: token.symbol }),
        )
      } finally {
        setBusyToken(null)
        setRefreshKey((key) => key + 1)
      }
    },
    // buyPlant is declared above and only changes with its own dependencies, listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [library, account, addTransaction, toastSuccess, toastError, t, slippageBips],
  )

  const handleSplit = (token: TokenBalance) => {
    const pending = pendingSteps[token.address]
    if (pending?.length) {
      sendSteps(token, pending)
      return
    }
    const { burn, trees, treasury } = getSplit(token)
    const steps: Step[] = [
      { kind: 'toBurnWallet' as const, amount: burn },
      { kind: 'trees' as const, amount: trees },
      { kind: 'toTreasury' as const, amount: treasury },
    ].filter((step) => step.amount > 0n)
    if (steps.length) sendSteps(token, steps)
  }

  const handleBuyPlant = (token: TokenBalance) => sendSteps(token, [{ kind: 'buyPlant', amount: token.balance }])

  const handleBurn = (token: TokenBalance) =>
    sendSteps(token, [{ kind: isPlant(token) ? 'burn' : 'buyAndBurn', amount: token.balance }])

  const handleAddToken = () => {
    const address = isAddress(extraTokenInput)
    if (!address) return
    if (!extraTokens.some((existing: string) => sameAddress(existing, address))) {
      setExtraTokens([...extraTokens, address])
    }
    setExtraTokenInput('')
  }

  const renderActions = (token: TokenBalance) => {
    if (!account || isNative(token) || isInfoOnly) return null
    const isBusy = busyToken === token.address
    const pending = pendingSteps[token.address]
    const disabled = !isWalletOwner || busyToken !== null || (!pending?.length && token.balance === 0n)
    const canBuy = Boolean(plantQuotes[token.address])
    if (mode === Mode.BURN) {
      const canBurn = isPlant(token) || canBuy
      return (
        <Button scale="sm" onClick={() => handleBurn(token)} disabled={disabled || !canBurn} isLoading={isBusy}>
          {isBusy ? t('Burning') : isPlant(token) ? t('Burn') : t('Buy PLANT & burn')}
        </Button>
      )
    }
    // A token other than PLANT can be split as it is or swapped for PLANT first: the wallet owner chooses.
    // Buying is offered only while no split of the token is half done.
    return (
      <Flex style={{ gap: '8px' }}>
        <Button scale="sm" onClick={() => handleSplit(token)} disabled={disabled} isLoading={isBusy}>
          {isBusy ? t('Sending') : pending?.length ? t('Resume split') : t('Split')}
        </Button>
        {!isPlant(token) && !pending?.length && (
          <Button scale="sm" variant="secondary" onClick={() => handleBuyPlant(token)} disabled={disabled || !canBuy}>
            {t('Buy PLANT')}
          </Button>
        )}
      </Flex>
    )
  }

  const onSort = (key: SortKey) =>
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'token' ? 'asc' : 'desc' },
    )
  const sortedBalances = [...visibleBalances].sort((a, b) =>
    compareRows(
      sortValue(a, sort.key, usdValues, plantQuotes),
      sortValue(b, sort.key, usdValues, plantQuotes),
      sort.direction,
    ),
  )

  return (
    <>
      <PageHeader>
        <Heading as="h1" scale="xxl" color="secondary" mb="24px">
          {t('PlantSwap wallets')}
        </Heading>
        <Heading scale="lg" color="text">
          {t(
            'Split the Development Fund fees 45/45/10, burn PLANT with what the burn wallet collects, and run the sale and the MasterGardener from the main wallet',
          )}
        </Heading>
      </PageHeader>
      <Page>
        <Flex flexDirection="column" alignItems="center" mb="24px" style={{ gap: '12px' }}>
          <ButtonMenu activeIndex={mode} onItemClick={(index) => setMode(index)} scale="sm" variant="subtle">
            <ButtonMenuItem>{t('Development Fund')}</ButtonMenuItem>
            <ButtonMenuItem>{t('Burn wallet')}</ButtonMenuItem>
            <ButtonMenuItem>{t('Tree planting')}</ButtonMenuItem>
            <ButtonMenuItem>{t('Operating expenses')}</ButtonMenuItem>
          </ButtonMenu>
          {mode === Mode.BURN && (
            <ButtonMenu
              activeIndex={burnChild}
              onItemClick={(index) => setBurnChild(index)}
              scale="sm"
              variant="subtle"
            >
              <ButtonMenuItem>{t('Main')}</ButtonMenuItem>
              <ButtonMenuItem>{t('Isolated')}</ButtonMenuItem>
            </ButtonMenu>
          )}
          {mode === Mode.OPERATING_EXPENSES && (
            <ButtonMenu
              activeIndex={operatingChild}
              onItemClick={(index) => setOperatingChild(index)}
              scale="sm"
              variant="subtle"
            >
              <ButtonMenuItem>{t('Main')}</ButtonMenuItem>
              <ButtonMenuItem>{t('Dev wallet')}</ButtonMenuItem>
              <ButtonMenuItem>{t('PlantSwap Manager')}</ButtonMenuItem>
            </ButtonMenu>
          )}
        </Flex>
        <Card mb="24px">
          <CardBody>
            <Flex flexDirection="column" style={{ gap: '12px' }}>
              <Flex alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
                <Text bold>{t('Wallet')}</Text>
                <LinkExternal href={getBscScanLink(wallet, 'address')}>{wallet}</LinkExternal>
                <Text color="textSubtle" small>
                  {t('Every transaction of this wallet is public on BscScan.')}
                </Text>
              </Flex>
              {mode === Mode.DEVELOPMENT_FUND ? (
                <>
                  <Text>{t('Each split sends three transfers from the current balance of the token:')}</Text>
                  <Text>
                    🔥 {DEVELOPMENT_FUND_SPLIT.burn / 100}% {t('goes to the burn wallet')}{' '}
                    <WalletLink
                      onClick={() => {
                        setBurnChild(0)
                        showWallet(Mode.BURN)
                      }}
                    >
                      {BURN_WALLET}
                    </WalletLink>{' '}
                    {t('to be burned from there')}
                  </Text>
                  <Text>
                    🌲 {DEVELOPMENT_FUND_SPLIT.trees / 100}% {t('goes to the tree planting wallet')}{' '}
                    <WalletLink onClick={() => showWallet(Mode.TREE_PLANTING)}>{TREE_PLANTING_WALLET}</WalletLink>
                  </Text>
                  <Text>
                    💸 {DEVELOPMENT_FUND_SPLIT.treasury / 100}% {t('goes to the treasury wallet')}{' '}
                    <WalletLink onClick={() => showWallet(Mode.OPERATING_EXPENSES)}>{OPERATING_MAIN_WALLET}</WalletLink>
                  </Text>
                  <Text>
                    🔁{' '}
                    {t(
                      'A token other than PLANT can also be swapped for PLANT at market price first, with the PLANT coming back to this wallet to be split.',
                    )}
                  </Text>
                </>
              ) : mode === Mode.TREE_PLANTING ? (
                <>
                  <Text>
                    🌲 {t('Receives')} {DEVELOPMENT_FUND_SPLIT.trees / 100}% {t('of every split of the')}{' '}
                    <WalletLink onClick={() => showWallet(Mode.DEVELOPMENT_FUND)}>{t('Development Fund')}</WalletLink>{' '}
                    {t('and funds the donations to environmental non-profits listed below.')}
                  </Text>
                  <Text>
                    {t(
                      'PLANT or another token received here is usually converted to USDC and kept in this wallet until the amount is large enough to make sense to transfer to the selected non-profits. PLANT is sold slowly to avoid a large price impact.',
                    )}
                  </Text>
                </>
              ) : mode === Mode.OPERATING_EXPENSES ? (
                <>
                  <Text>
                    {t(
                      'The operating expense wallets are shown for information: nothing is split, swapped or burned from them. The dev wallet is used for deployment and testing. The PlantSwap Manager wallet owns the MasterGardener and the fixed price sale; its controls are on its tab.',
                    )}
                  </Text>
                  <Text>
                    {t(
                      'The treasury share of the Development Fund can cover operating expenses such as hosting, development and more.',
                    )}
                  </Text>
                </>
              ) : (
                <>
                  {burnChild === 1 && (
                    <Text>
                      🛡️{' '}
                      {t(
                        'The isolated burn wallet is kept apart from the main burn wallet, so a token that turns out to be malicious cannot reach it.',
                      )}
                    </Text>
                  )}
                  <Text>
                    🔥 {t('PLANT held by this wallet is burned by sending it to')} {BURN_ADDRESS}
                  </Text>
                  <Text>
                    🔁{' '}
                    {t(
                      'Every other token is swapped for PLANT at market price, and the PLANT goes straight to the burn address in the same transaction.',
                    )}
                  </Text>
                </>
              )}
              {!isInfoOnly && (
                <Text color="textSubtle" small>
                  {t(
                    'Swaps use your slippage tolerance of %slippage%%. LP tokens need their liquidity removed first.',
                    {
                      slippage: slippageBips / 100,
                    },
                  )}
                </Text>
              )}
              {balances.some(isNative) && (
                <Text color="textSubtle" small>
                  {t('BNB is shown for information: it stays in the wallet to pay the gas of the transfers.')}
                </Text>
              )}
              {!account ? (
                <ConnectWalletButton width="fit-content" />
              ) : (
                !isWalletOwner &&
                !isInfoOnly && (
                  <Message variant="warning">
                    <Text>
                      {t('Connect with this wallet to send the transfers. The balances below are read-only.')}
                    </Text>
                  </Message>
                )
              )}
            </Flex>
          </CardBody>
        </Card>
        <Card mb="24px" id="tokens-held">
          <CardBody>
            <Flex justifyContent="space-between" alignItems="center" mb="16px" flexWrap="wrap" style={{ gap: '8px' }}>
              <Heading scale="md">{t('Tokens held')}</Heading>
              <Flex alignItems="center" style={{ gap: '12px' }}>
                <Flex alignItems="center" style={{ gap: '8px' }}>
                  <Toggle scale="sm" checked={hideSmall} onChange={() => setHideSmall(!hideSmall)} />
                  <Text small>{t('Hide tokens under %value%', { value: formatUsd(MIN_VISIBLE_USD) })}</Text>
                </Flex>
                <Button scale="sm" variant="secondary" onClick={() => setRefreshKey((key) => key + 1)}>
                  {t('Refresh')}
                </Button>
              </Flex>
            </Flex>
            {error && (
              <Message variant="danger" mb="16px">
                <Text>{t('Could not load the balances. Try refreshing.')}</Text>
              </Message>
            )}
            {isLoading && balances.length === 0 ? (
              <Skeleton height="120px" />
            ) : visibleBalances.length === 0 ? (
              <Text>
                {balances.length === 0
                  ? t('This wallet holds none of the known tokens.')
                  : t('Every token this wallet holds is worth less than %value%.', {
                      value: formatUsd(MIN_VISIBLE_USD),
                    })}
              </Text>
            ) : (
              <TableWrapper>
                <Table>
                  <thead>
                    <tr>
                      <SortableHeader label={t('Token')} sortKey="token" sort={sort} onSort={onSort} />
                      <SortableHeader label={t('Balance')} sortKey="balance" sort={sort} onSort={onSort} />
                      {mode === Mode.DEVELOPMENT_FUND ? (
                        <>
                          <SortableHeader label={`🔥 ${t('Burn')}`} sortKey="burn" sort={sort} onSort={onSort} />
                          <SortableHeader label={`🌲 ${t('Trees')}`} sortKey="trees" sort={sort} onSort={onSort} />
                          <SortableHeader
                            label={`💸 ${t('Treasury')}`}
                            sortKey="treasury"
                            sort={sort}
                            onSort={onSort}
                          />
                          <SortableHeader label={`🔁 ${t('Buys')}`} sortKey="buys" sort={sort} onSort={onSort} />
                        </>
                      ) : mode === Mode.BURN ? (
                        <SortableHeader
                          label={`🔥 ${t('PLANT burned')}`}
                          sortKey="burned"
                          sort={sort}
                          onSort={onSort}
                        />
                      ) : null}
                      {!isInfoOnly && <th aria-label={t('Actions')} />}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBalances.map((token) => {
                      const split = getSplit(token)
                      return (
                        <tr key={token.address}>
                          <td>
                            <Flex alignItems="center" style={{ gap: '8px' }}>
                              <TokenIcon token={token} />
                              {isNative(token) ? (
                                <Text bold>{token.symbol}</Text>
                              ) : (
                                <LinkExternal href={getBscScanLink(token.address, 'token')}>
                                  {token.symbol}
                                </LinkExternal>
                              )}
                            </Flex>
                          </td>
                          <td>
                            {formatAmount(token.balance, token.decimals)}
                            {usdValues[token.address] !== undefined && (
                              <UsdValue> ({formatUsd(usdValues[token.address])})</UsdValue>
                            )}
                          </td>
                          {isInfoOnly ? null : isNative(token) ? (
                            <td colSpan={mode === Mode.DEVELOPMENT_FUND ? 4 : 1}>
                              <Text color="textSubtle">{t('Kept for gas')}</Text>
                            </td>
                          ) : mode === Mode.DEVELOPMENT_FUND ? (
                            <>
                              <td>{formatAmount(split.burn, token.decimals)}</td>
                              <td>{formatAmount(split.trees, token.decimals)}</td>
                              <td>{formatAmount(split.treasury, token.decimals)}</td>
                              <td>{isPlant(token) ? '—' : renderPlantQuote(token)}</td>
                            </>
                          ) : (
                            <td>
                              {isPlant(token) ? formatAmount(token.balance, token.decimals) : renderPlantQuote(token)}
                            </td>
                          )}
                          {!isInfoOnly && <td>{renderActions(token)}</td>}
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              </TableWrapper>
            )}
            {hiddenCount > 0 && (
              <Text color="textSubtle" small mt="8px">
                {t('%count% tokens under %value% hidden.', { count: hiddenCount, value: formatUsd(MIN_VISIBLE_USD) })}
              </Text>
            )}
            <Text bold mt="24px" mb="8px">
              {t('Token not listed? Add its address')}
            </Text>
            <Flex style={{ gap: '8px' }}>
              <Input
                value={extraTokenInput}
                placeholder="0x…"
                onChange={(e) => setExtraTokenInput(e.target.value.trim())}
              />
              <Button scale="md" onClick={handleAddToken} disabled={!isAddress(extraTokenInput)}>
                {t('Add')}
              </Button>
            </Flex>
          </CardBody>
        </Card>
        {mode === Mode.DEVELOPMENT_FUND && (
          <FundSaleCard balance={plantBalance} canSend={isWalletOwner} onSent={() => setRefreshKey((key) => key + 1)} />
        )}
        {mode === Mode.TREE_PLANTING && (
          <Card mb="24px">
            <CardBody>
              <Heading scale="md" mb="8px">
                {t('Last donations')}
              </Heading>
              <Text color="textSubtle" small mb="12px">
                {t('Each donation links to its transaction, so anyone can check it.')}
              </Text>
              <TableWrapper>
                <Table>
                  <thead>
                    <tr>
                      <th>{t('Recipient')}</th>
                      <th>{t('Amount')}</th>
                      <th>{t('Chain')}</th>
                      <th>{t('Transaction')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((donation) => (
                      <tr key={donation.txUrl}>
                        <td>{donation.recipient}</td>
                        <td>{formatUsd(donation.amountUsd)}</td>
                        <td>{getExplorerChain(donation.txUrl)}</td>
                        <td>
                          <LinkExternal href={donation.txUrl}>{shortTx(donation.txUrl)}</LinkExternal>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>
                        {t('Total')} ({donations.length} {t('donations')})
                      </th>
                      <th>{formatUsd(donations.reduce((sum, donation) => sum + donation.amountUsd, 0))}</th>
                      <th aria-label={t('Chain')} />
                      <th aria-label={t('Transaction')} />
                    </tr>
                  </tfoot>
                </Table>
              </TableWrapper>
            </CardBody>
          </Card>
        )}
        {mode === Mode.OPERATING_EXPENSES && operatingChild === MANAGER_CHILD && (
          <>
            <FixedPriceSaleControls />
            <MasterGardenerControls />
          </>
        )}
      </Page>
    </>
  )
}

const WalletLink = styled.button`
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  text-decoration: underline;
  word-break: break-all;
`

const SortButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
  text-transform: inherit;
  color: inherit;
  white-space: nowrap;
`

const UsdValue = styled.span`
  color: ${({ theme }) => theme.colors.textSubtle};
`

const TokenLogo = styled(Logo)`
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.background};
`

const TableWrapper = styled.div`
  overflow-x: auto;
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.text};

  th,
  td {
    padding: 8px 12px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
  }

  thead th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-size: 12px;
    text-transform: uppercase;
  }

  tfoot th {
    font-weight: 600;
    border-bottom: none;
  }
`

export default FundSplit
