import React, { useCallback, useState } from 'react'
import styled from 'styled-components'
import { Contract, formatUnits, parseEther } from 'ethers'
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
  BURN_WALLET,
  DEVELOPMENT_FUND_SPLIT,
  DEVELOPMENT_FUND_WALLET,
} from 'config/constants/fundWallets'
import { getBep20Contract } from 'utils/contractHelpers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { submitAndWait } from 'utils/calls/farms'
import { getBscScanLink, getSigner, isAddress } from 'utils'
import { applySlippage, splitBalance } from 'utils/fundSplit'
import getTokenLogoURL from 'utils/getTokenLogoURL'
import Logo from 'components/Logo/Logo'
import useWalletTokenBalances, { NATIVE_TOKEN, TokenBalance } from './useWalletTokenBalances'
import { isPlant, quotePlant, usePlantQuotes, useUsdValues } from './routerQuotes'

enum Mode {
  DEVELOPMENT_FUND = 0,
  BURN_ONLY = 1,
}

// 'toBurnWallet': the split's burn share, sent to the burn wallet, which burns it from there.
// 'burn': PLANT sent straight to the dead address, from the burn wallet.
// 'buyAndBurn': swapped for PLANT on the router, with the PLANT sent straight to the dead address.
type Step = { kind: 'toBurnWallet' | 'trees' | 'burn' | 'buyAndBurn'; amount: bigint }

const formatUsd = (value: number) =>
  `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}$`

const formatAmount = (amount: bigint, decimals: number) => {
  const value = Number(formatUnits(amount, decimals))
  if (amount > 0n && value < 0.000001) return '<0.000001'
  return value.toLocaleString(undefined, { maximumFractionDigits: 6 })
}

const sameAddress = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase())

/** BNB left in the wallet to pay the gas of the next transfers. */
const NATIVE_GAS_RESERVE = parseEther('0.002')

const isNative = (token: TokenBalance) => token.address === NATIVE_TOKEN

/** What can be sent: the whole token balance, or the BNB balance less the gas reserve. */
const getSpendable = (token: TokenBalance) => {
  if (!isNative(token)) return token.balance
  return token.balance > NATIVE_GAS_RESERVE ? token.balance - NATIVE_GAS_RESERVE : 0n
}

/** The split of the spendable amount; the treasury column is everything that stays in the wallet. */
const getSplit = (token: TokenBalance) => {
  const { burn, trees } = splitBalance(getSpendable(token), DEVELOPMENT_FUND_SPLIT)
  return { burn, trees, treasury: token.balance - burn - trees }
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
  const [refreshKey, setRefreshKey] = useState(0)
  const [treesRecipient, setTreesRecipient] = usePersistState('', {
    localStorageKey: 'plantswap_fund_split_trees_recipient',
  })
  const [extraTokenInput, setExtraTokenInput] = useState('')
  const [extraTokens, setExtraTokens] = usePersistState([], {
    localStorageKey: 'plantswap_fund_split_extra_tokens',
  })
  // Steps still to send per token. A split computes both amounts from one balance up front, so
  // when its second transfer fails it resumes with the same amounts instead of re-splitting what is left.
  const [pendingSteps, setPendingSteps] = useState<Record<string, Step[]>>({})
  const [busyToken, setBusyToken] = useState<string | null>(null)

  const wallet = mode === Mode.DEVELOPMENT_FUND ? DEVELOPMENT_FUND_WALLET : BURN_WALLET
  const isWalletOwner = sameAddress(account, wallet)
  const { balances, isLoading, error } = useWalletTokenBalances(wallet, extraTokens, refreshKey)
  const usdValues = useUsdValues(balances)
  const plantQuotes = usePlantQuotes(balances, getSpendable, mode === Mode.BURN_ONLY)

  const treesAddress = isAddress(treesRecipient)
  const treesAddressError =
    treesRecipient && !treesAddress
      ? t('Not a valid address')
      : treesAddress &&
          [BURN_ADDRESS, BURN_WALLET, DEVELOPMENT_FUND_WALLET].some((address) => sameAddress(treesAddress, address))
        ? t('Use a different wallet than the fund wallets or the burn address')
        : null
  const canSendTrees = Boolean(treesAddress) && !treesAddressError

  /** Swaps `amountIn` of the token for PLANT, sent straight to the burn address. Approves the router first if needed. */
  const buyAndBurn = async (token: TokenBalance, amountIn: bigint, signer, contract: Contract | null) => {
    const quote = await quotePlant(token, amountIn)
    if (!quote) throw new Error(`No route from ${token.symbol} to PLANT`)
    const router = new Contract(ROUTER_ADDRESS, IUniswapV2Router02ABI, signer)
    const amountOutMin = applySlippage(quote.amountOut, slippageBips)
    const deadline = Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_FROM_NOW
    const amount = `${formatAmount(amountIn, token.decimals)} ${token.symbol}`
    const summary = `Buy and burn ${formatAmount(quote.amountOut, 18)} PLANT with ${amount}`
    if (contract) {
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
      await submitAndWait(
        callWithEstimateGas(router, 'swapExactTokensForTokensSupportingFeeOnTransferTokens', [
          amountIn,
          amountOutMin,
          quote.path,
          BURN_ADDRESS,
          deadline,
        ]),
        (tx) => addTransaction(tx, { summary }),
      )
    } else {
      await submitAndWait(
        callWithEstimateGas(
          router,
          'swapExactETHForTokensSupportingFeeOnTransferTokens',
          [amountOutMin, quote.path, BURN_ADDRESS, deadline],
          { overrides: { value: amountIn } },
        ),
        (tx) => addTransaction(tx, { summary }),
      )
    }
    toastSuccess(t('PLANT burned'), summary)
  }

  const renderPlantBurned = (token: TokenBalance) => {
    if (isPlant(token)) return formatAmount(token.balance, token.decimals)
    if (token.isLp) return <Text color="textSubtle">{t('Remove liquidity first')}</Text>
    if (getSpendable(token) === 0n) return '0'
    const quote = plantQuotes[token.address]
    if (quote === undefined) return <Skeleton width="80px" height="16px" />
    if (quote === null) return <Text color="textSubtle">{t('No route to PLANT')}</Text>
    return `≈ ${formatAmount(quote.amountOut, 18)}`
  }

  const sendSteps = useCallback(
    async (token: TokenBalance, steps: Step[]) => {
      setBusyToken(token.address)
      setPendingSteps((prev) => ({ ...prev, [token.address]: steps }))
      try {
        const signer = await getSigner(library, account)
        const contract = isNative(token) ? null : getBep20Contract(token.address, signer)
        let remaining = steps
        for (const step of steps) {
          const amount = `${formatAmount(step.amount, token.decimals)} ${token.symbol}`
          if (step.kind === 'buyAndBurn') {
            await buyAndBurn(token, step.amount, signer, contract)
          } else {
            const { to, summary } = {
              toBurnWallet: { to: BURN_WALLET, summary: `Send ${amount} to the burn wallet` },
              trees: { to: treesAddress as string, summary: `Send ${amount} to plant trees` },
              burn: { to: BURN_ADDRESS, summary: `Burn ${amount}` },
            }[step.kind]
            await submitAndWait(
              contract
                ? callWithEstimateGas(contract, 'transfer', [to, step.amount], { fallbackGasLimit: DEFAULT_GAS_LIMIT })
                : signer.sendTransaction({ to, value: step.amount }),
              (tx) => addTransaction(tx, { summary }),
            )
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
    // buyAndBurn is declared below and only changes with its own dependencies, listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [library, account, treesAddress, addTransaction, toastSuccess, toastError, t, slippageBips],
  )

  const handleSplit = (token: TokenBalance) => {
    const pending = pendingSteps[token.address]
    if (pending?.length) {
      sendSteps(token, pending)
      return
    }
    const { burn, trees } = getSplit(token)
    const steps: Step[] = [
      { kind: 'toBurnWallet' as const, amount: burn },
      { kind: 'trees' as const, amount: trees },
    ].filter((step) => step.amount > 0n)
    if (steps.length) sendSteps(token, steps)
  }

  const handleBurn = (token: TokenBalance) =>
    sendSteps(token, [{ kind: isPlant(token) ? 'burn' : 'buyAndBurn', amount: getSpendable(token) }])

  const handleAddToken = () => {
    const address = isAddress(extraTokenInput)
    if (!address) return
    if (!extraTokens.some((existing: string) => sameAddress(existing, address))) {
      setExtraTokens([...extraTokens, address])
    }
    setExtraTokenInput('')
  }

  const renderActions = (token: TokenBalance) => {
    if (!account) return null
    const isBusy = busyToken === token.address
    const pending = pendingSteps[token.address]
    const disabled = !isWalletOwner || busyToken !== null || (!pending?.length && getSpendable(token) === 0n)
    if (mode === Mode.BURN_ONLY) {
      const canBurn = isPlant(token) || Boolean(plantQuotes[token.address])
      return (
        <Button scale="sm" onClick={() => handleBurn(token)} disabled={disabled || !canBurn} isLoading={isBusy}>
          {isBusy ? t('Burning') : isPlant(token) ? t('Burn') : t('Buy PLANT & burn')}
        </Button>
      )
    }
    const needsTrees = pending?.length ? pending.some((step) => step.kind === 'trees') : getSplit(token).trees > 0n
    return (
      <Button
        scale="sm"
        onClick={() => handleSplit(token)}
        disabled={disabled || (needsTrees && !canSendTrees)}
        isLoading={isBusy}
      >
        {isBusy ? t('Sending') : pending?.length ? t('Resume split') : t('Split')}
      </Button>
    )
  }

  return (
    <>
      <PageHeader>
        <Heading as="h1" scale="xxl" color="secondary" mb="24px">
          {t('Fee split & PLANT burn')}
        </Heading>
        <Heading scale="lg" color="text">
          {t(
            'Split the fees collected by the Development Fund 45/45/10, and turn what the burn wallet collects into burned PLANT',
          )}
        </Heading>
      </PageHeader>
      <Page>
        <Flex justifyContent="center" mb="24px">
          <ButtonMenu activeIndex={mode} onItemClick={(index) => setMode(index)} scale="sm" variant="subtle">
            <ButtonMenuItem>{t('Development Fund')}</ButtonMenuItem>
            <ButtonMenuItem>{t('Burn wallet')}</ButtonMenuItem>
          </ButtonMenu>
        </Flex>
        <Card mb="24px">
          <CardBody>
            <Flex flexDirection="column" style={{ gap: '12px' }}>
              <Flex alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
                <Text bold>{t('Wallet')}</Text>
                <LinkExternal href={getBscScanLink(wallet, 'address')}>{wallet}</LinkExternal>
              </Flex>
              {mode === Mode.DEVELOPMENT_FUND ? (
                <>
                  <Text>{t('Each split sends two transfers from the current balance:')}</Text>
                  <Text>
                    🔥 {DEVELOPMENT_FUND_SPLIT.burn / 100}% {t('goes to the burn wallet')} {BURN_WALLET}{' '}
                    {t('to be burned from there')}
                  </Text>
                  <Text>
                    🌲 {DEVELOPMENT_FUND_SPLIT.trees / 100}% {t('goes to the wallet that funds tree planting')}
                  </Text>
                  <Text>
                    💸 {DEVELOPMENT_FUND_SPLIT.treasury / 100}% {t('stays in this wallet as treasury')}
                  </Text>
                  <Text bold mt="8px">
                    {t('Tree planting wallet')}
                  </Text>
                  <Input
                    value={treesRecipient}
                    placeholder="0x…"
                    isWarning={Boolean(treesAddressError)}
                    onChange={(e) => setTreesRecipient(e.target.value.trim())}
                  />
                  {treesAddressError && <Text color="failure">{treesAddressError}</Text>}
                </>
              ) : (
                <>
                  <Text>
                    🔥 {t('PLANT held by this wallet is burned by sending it to')} {BURN_ADDRESS}
                  </Text>
                  <Text>
                    🔁{' '}
                    {t(
                      'Every other token is swapped for PLANT at market price, and the PLANT goes straight to the burn address in the same transaction.',
                    )}
                  </Text>
                  <Text color="textSubtle" small>
                    {t(
                      'Swaps use your slippage tolerance of %slippage%%. LP tokens need their liquidity removed first.',
                      {
                        slippage: slippageBips / 100,
                      },
                    )}
                  </Text>
                </>
              )}
              {balances.some(isNative) && (
                <Text color="textSubtle" small>
                  {t('%amount% BNB stays in the wallet to pay the gas of the transfers.', {
                    amount: formatUnits(NATIVE_GAS_RESERVE, 18),
                  })}
                </Text>
              )}
              {!account ? (
                <ConnectWalletButton width="fit-content" />
              ) : (
                !isWalletOwner && (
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
        <Card mb="24px">
          <CardBody>
            <Flex justifyContent="space-between" alignItems="center" mb="16px">
              <Heading scale="md">{t('Tokens held')}</Heading>
              <Button scale="sm" variant="secondary" onClick={() => setRefreshKey((key) => key + 1)}>
                {t('Refresh')}
              </Button>
            </Flex>
            {error && (
              <Message variant="danger" mb="16px">
                <Text>{t('Could not load the balances. Try refreshing.')}</Text>
              </Message>
            )}
            {isLoading && balances.length === 0 ? (
              <Skeleton height="120px" />
            ) : balances.length === 0 ? (
              <Text>{t('This wallet holds none of the known tokens.')}</Text>
            ) : (
              <TableWrapper>
                <Table>
                  <thead>
                    <tr>
                      <th>{t('Token')}</th>
                      <th>{t('Balance')}</th>
                      {mode === Mode.DEVELOPMENT_FUND ? (
                        <>
                          <th>🔥 {t('Burn')}</th>
                          <th>🌲 {t('Trees')}</th>
                          <th>💸 {t('Treasury')}</th>
                        </>
                      ) : (
                        <th>🔥 {t('PLANT burned')}</th>
                      )}
                      <th aria-label={t('Actions')} />
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((token) => {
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
                          {mode === Mode.DEVELOPMENT_FUND ? (
                            <>
                              <td>{formatAmount(split.burn, token.decimals)}</td>
                              <td>{formatAmount(split.trees, token.decimals)}</td>
                              <td>{formatAmount(split.treasury, token.decimals)}</td>
                            </>
                          ) : (
                            <td>{renderPlantBurned(token)}</td>
                          )}
                          <td>{renderActions(token)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              </TableWrapper>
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
      </Page>
    </>
  )
}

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

  th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-size: 12px;
    text-transform: uppercase;
  }
`

export default FundSplit
