import React, { useCallback, useState } from 'react'
import styled from 'styled-components'
import { formatUnits, parseEther } from 'ethers'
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
import { DEFAULT_GAS_LIMIT } from 'config'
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
import { splitBalance } from 'utils/fundSplit'
import getTokenLogoURL from 'utils/getTokenLogoURL'
import Logo from 'components/Logo/Logo'
import useWalletTokenBalances, { NATIVE_TOKEN, TokenBalance } from './useWalletTokenBalances'

enum Mode {
  DEVELOPMENT_FUND = 0,
  BURN_ONLY = 1,
}

// 'toBurnWallet': the split's burn share, sent to the burn wallet, which burns it from there.
// 'burn': sent straight to the dead address, from the burn wallet.
type Step = { kind: 'toBurnWallet' | 'trees' | 'burn'; amount: bigint }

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

  const treesAddress = isAddress(treesRecipient)
  const treesAddressError =
    treesRecipient && !treesAddress
      ? t('Not a valid address')
      : treesAddress &&
          [BURN_ADDRESS, BURN_WALLET, DEVELOPMENT_FUND_WALLET].some((address) => sameAddress(treesAddress, address))
        ? t('Use a different wallet than the fund wallets or the burn address')
        : null
  const canSendTrees = Boolean(treesAddress) && !treesAddressError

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
          remaining = remaining.slice(1)
          setPendingSteps((prev) => ({ ...prev, [token.address]: remaining }))
          toastSuccess(t('Transfer confirmed'), summary)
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
    [library, account, treesAddress, addTransaction, toastSuccess, toastError, t],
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

  const handleBurnAll = (token: TokenBalance) => sendSteps(token, [{ kind: 'burn', amount: getSpendable(token) }])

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
      return (
        <Button scale="sm" onClick={() => handleBurnAll(token)} disabled={disabled} isLoading={isBusy}>
          {isBusy ? t('Burning') : t('Burn all')}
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
          {t('Fund wallet tools')}
        </Heading>
        <Heading scale="lg" color="text">
          {t('Split the tokens collected by the Development Fund, or burn the tokens of the burn wallet')}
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
                <Text>
                  {t('Every token held by this wallet is burned by sending it to')} {BURN_ADDRESS}
                </Text>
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
                        <th>🔥 {t('Burn')}</th>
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
                          <td>{formatAmount(token.balance, token.decimals)}</td>
                          {mode === Mode.DEVELOPMENT_FUND ? (
                            <>
                              <td>{formatAmount(split.burn, token.decimals)}</td>
                              <td>{formatAmount(split.trees, token.decimals)}</td>
                              <td>{formatAmount(split.treasury, token.decimals)}</td>
                            </>
                          ) : (
                            <td>{formatAmount(getSpendable(token), token.decimals)}</td>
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
