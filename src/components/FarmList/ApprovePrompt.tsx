import React from 'react'
import { Link } from 'react-router-dom'
import { Button, Text } from '@plantswap/uikit'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import { useTranslation } from 'contexts/Localization'
import { Farm } from 'state/types'
import { trackEvent } from 'utils/analytics'
import { getFarmTokenPath } from './farmUrls'
import { getFunnelParams } from './helpers'
import useFarmApprove from './useFarmApprove'

interface ApprovePromptProps {
  farm: Farm
  /** The wallet holds and stakes none of the token of a farm that still pays: getting some comes first. */
  needsToken: boolean
  variant?: 'primary' | 'secondary'
}

/** The step before staking, for a wallet that has not approved the token yet. Shown once its balances are known. */
const ApprovePrompt: React.FC<ApprovePromptProps> = ({ farm, needsToken, variant = 'primary' }) => {
  const { t } = useTranslation()
  const { handleApprove, requestedApproval } = useFarmApprove(farm)
  const symbol = farm.lpSymbol

  if (needsToken) {
    return (
      <>
        <Button
          width="100%"
          as={Link}
          to={getFarmTokenPath(farm)}
          onClick={() => trackEvent('get_lp_click', getFunnelParams(farm))}
        >
          {t('Get %symbol%', { symbol })}
        </Button>
        <Text fontSize="12px" color="textSubtle" mt="4px">
          {t('You have no %symbol% to stake yet. Get some, then come back to stake.', { symbol })}
        </Text>
      </>
    )
  }

  return (
    <>
      <Button width="100%" variant={variant} disabled={requestedApproval} onClick={handleApprove}>
        {t('Approve %symbol%', { symbol })}
      </Button>
      <Text fontSize="12px" color="textSubtle" mt="4px">
        {t('Step 1 of 2: allow the PlantSwap farm contract to use your %symbol%. Small network fee, no funds move.', {
          symbol,
        })}
      </Text>
      <LowBnbBalanceNotice compact mt="4px" />
    </>
  )
}

export default ApprovePrompt
