import React from 'react'
import styled from 'styled-components'
import { Card, CardBody, Flex, LinkExternal, Message, Text } from '@plantswap/uikit'
import ConnectWalletButton from 'components/ConnectWalletButton'
import {
  BURN_ADDRESS,
  BURN_ISOLATED_WALLET,
  BURN_WALLET,
  DEVELOPMENT_FUND_SPLIT,
  DEVELOPMENT_FUND_WALLET,
  OPERATING_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from 'config/constants/fundWallets'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useUserSlippageTolerance } from 'state/user/hooks'
import { getBscScanLink } from 'utils'
import { sameAddress } from './format'
import { isInfoOnly, Mode } from './wallets'

interface DescriptionProps {
  wallet: string
  onShowWallet: (wallet: string) => void
}

const DevelopmentFundDescription: React.FC<DescriptionProps> = ({ onShowWallet }) => {
  const { t } = useTranslation()
  return (
    <>
      <Text>{t('Each split sends three transfers from the current balance of the token:')}</Text>
      <Text>
        🔥 {DEVELOPMENT_FUND_SPLIT.burn / 100}% {t('goes to the burn wallet')}{' '}
        <WalletLink onClick={() => onShowWallet(BURN_WALLET)}>{BURN_WALLET}</WalletLink> {t('to be burned from there')}
      </Text>
      <Text>
        🌲 {DEVELOPMENT_FUND_SPLIT.trees / 100}% {t('goes to the tree planting wallet')}{' '}
        <WalletLink onClick={() => onShowWallet(TREE_PLANTING_WALLET)}>{TREE_PLANTING_WALLET}</WalletLink>
      </Text>
      <Text>
        💸 {DEVELOPMENT_FUND_SPLIT.treasury / 100}% {t('goes to the treasury wallet')}{' '}
        <WalletLink onClick={() => onShowWallet(OPERATING_MAIN_WALLET)}>{OPERATING_MAIN_WALLET}</WalletLink>
      </Text>
      <Text>
        🔁{' '}
        {t(
          'A token other than PLANT can also be swapped for PLANT at market price first, with the PLANT coming back to this wallet to be split.',
        )}
      </Text>
    </>
  )
}

const BurnDescription: React.FC<DescriptionProps> = ({ wallet }) => {
  const { t } = useTranslation()
  return (
    <>
      {wallet === BURN_ISOLATED_WALLET && (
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
  )
}

const TreePlantingDescription: React.FC<DescriptionProps> = ({ onShowWallet }) => {
  const { t } = useTranslation()
  return (
    <>
      <Text>
        🌲 {t('Receives')} {DEVELOPMENT_FUND_SPLIT.trees / 100}% {t('of every split of the')}{' '}
        <WalletLink onClick={() => onShowWallet(DEVELOPMENT_FUND_WALLET)}>{t('Development Fund')}</WalletLink>{' '}
        {t('and funds the donations to environmental non-profits listed below.')}
      </Text>
      <Text>
        {t(
          'PLANT or another token received here is usually converted to USDC and kept in this wallet until the amount is large enough to make sense to transfer to the selected non-profits. PLANT is sold slowly to avoid a large price impact.',
        )}
      </Text>
    </>
  )
}

const OperatingExpensesDescription: React.FC<DescriptionProps> = () => {
  const { t } = useTranslation()
  return (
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
  )
}

const DESCRIPTIONS: Record<Mode, React.FC<DescriptionProps>> = {
  [Mode.DEVELOPMENT_FUND]: DevelopmentFundDescription,
  [Mode.BURN]: BurnDescription,
  [Mode.TREE_PLANTING]: TreePlantingDescription,
  [Mode.OPERATING_EXPENSES]: OperatingExpensesDescription,
}

interface WalletInfoCardProps extends DescriptionProps {
  mode: Mode
  holdsNative: boolean
}

/** What the selected wallet is for, and who can send from it. */
const WalletInfoCard: React.FC<WalletInfoCardProps> = ({ mode, wallet, holdsNative, onShowWallet }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [slippageBips] = useUserSlippageTolerance()
  const Description = DESCRIPTIONS[mode]

  return (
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
          <Description wallet={wallet} onShowWallet={onShowWallet} />
          {!isInfoOnly(mode) && (
            <Text color="textSubtle" small>
              {t('Swaps use your slippage tolerance of %slippage%%. LP tokens need their liquidity removed first.', {
                slippage: slippageBips / 100,
              })}
            </Text>
          )}
          {holdsNative && (
            <Text color="textSubtle" small>
              {t('BNB is shown for information: it stays in the wallet to pay the gas of the transfers.')}
            </Text>
          )}
          {!account && <ConnectWalletButton width="fit-content" />}
          {account && !sameAddress(account, wallet) && !isInfoOnly(mode) && (
            <Message variant="warning">
              <Text>{t('Connect with this wallet to send the transfers. The balances below are read-only.')}</Text>
            </Message>
          )}
        </Flex>
      </CardBody>
    </Card>
  )
}

export default WalletInfoCard

const WalletLink = styled.button.attrs({ type: 'button' })`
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
