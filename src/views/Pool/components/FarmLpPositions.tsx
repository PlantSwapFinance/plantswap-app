import styled from 'styled-components'
import { Button, Card, Flex, Tag, Text } from '@plantswap/uikit'
import { Link } from 'react-router-dom'
import { useTranslation } from 'contexts/Localization'
import { getFullDisplayBalance } from 'utils/formatBalance'
import getLiquidityUrlPathParts from 'utils/getLiquidityUrlPathParts'
import { FarmLpPosition } from '../hooks/useFarmLpPositions'
import { getCardId } from '../ponds/pondsModel'

const PositionCard = styled(Card)`
  padding: 16px;
`

const BalanceRow = ({ label, value }: { label: string; value: string }) => (
  <Flex justifyContent="space-between" mb="4px">
    <Text fontSize="14px" color="textSubtle">
      {label}
    </Text>
    <Text fontSize="14px">{value}</Text>
  </Flex>
)

const formatLp = (balance: FarmLpPosition['walletBalance']) => getFullDisplayBalance(balance, 18, 6)

const FarmLpPositionCard = ({ position, mb }: { position: FarmLpPosition; mb: string | number }) => {
  const { t } = useTranslation()
  const { farm, walletBalance, stakedBalance, isLive, isSupportedPair } = position
  const pathParts = getLiquidityUrlPathParts({
    quoteTokenAddress: farm.quoteToken.address,
    tokenAddress: farm.token.address,
  })

  return (
    <PositionCard id={getCardId({ id: position.lpAddress, list: 'farm' })} tabIndex={-1} mb={mb}>
      <Flex justifyContent="space-between" alignItems="center" mb="8px">
        <Text bold>{farm.lpSymbol.split(' ')[0].toUpperCase()}</Text>
        {isLive ? (
          <Tag variant="success" outline scale="sm">
            {t('Live')}
          </Tag>
        ) : (
          <Tag variant="textDisabled" outline scale="sm">
            {t('Finished')}
          </Tag>
        )}
      </Flex>
      <BalanceRow label={t('In wallet')} value={`${formatLp(walletBalance)} LP`} />
      <BalanceRow label={t('Staked in farm')} value={`${formatLp(stakedBalance)} LP`} />
      {!isSupportedPair && (
        <Text fontSize="12px" color="textSubtle" mt="4px">
          {t('This LP comes from an older exchange version. Unstake it, then remove the liquidity on PancakeSwap V1.')}
        </Text>
      )}
      <Flex mt="12px" style={{ gap: '8px' }}>
        {stakedBalance.gt(0) && (
          <Button as={Link} to={isLive ? '/farms' : '/farms/history'} variant="secondary" scale="sm" width="100%">
            {t('Manage stake')}
          </Button>
        )}
        {/* A finished farm no longer gives rewards, so only a live one is offered to stake in. */}
        {isLive && stakedBalance.isZero() && (
          <Button as={Link} to="/farms" variant="secondary" scale="sm" width="100%">
            {t('Stake in farm')}
          </Button>
        )}
        {isSupportedPair && walletBalance.gt(0) && (
          <Button as={Link} to={`/remove/${pathParts}`} variant="secondary" scale="sm" width="100%">
            {t('Remove')}
          </Button>
        )}
      </Flex>
    </PositionCard>
  )
}

const FarmLpPositions = ({ positions }: { positions: FarmLpPosition[] }) => {
  const { t } = useTranslation()
  if (positions.length === 0) return null

  return (
    <Flex flexDirection="column" mt="24px">
      <Text bold mb="4px">
        {t('Your farm LPs')}
      </Text>
      <Text fontSize="14px" color="textSubtle" mb="12px">
        {t('LP tokens of our live and finished farms that you hold or have staked.')}
      </Text>
      {positions.map((position, index) => (
        <FarmLpPositionCard
          key={position.farm.pid}
          position={position}
          mb={index < positions.length - 1 ? '12px' : 0}
        />
      ))}
    </Flex>
  )
}

export default FarmLpPositions
