import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { Button, Flex, Text, InjectedModalProps } from '@plantswap/uikit'
import { getFullDisplayBalance } from 'utils/formatBalance'
import { getPlantProfileAddress } from 'utils/addressHelpers'
import { usePlant } from 'hooks/useContract'
import { useTranslation } from 'contexts/Localization'
import useGetProfileCosts from 'views/Profile/hooks/useGetProfileCosts'
import useHasPlantBalance from 'hooks/useHasPlantBalance'
import { useProfile } from 'state/profile/hooks'
import { UseEditProfileResponse } from './reducer'
import ProfileAvatar from '../ProfileAvatar'
import useActiveWeb3React from '../../../../hooks/useActiveWeb3React'

interface StartPageProps extends InjectedModalProps {
  goToChange: UseEditProfileResponse['goToChange']
  goToRemove: UseEditProfileResponse['goToRemove']
  goToApprove: UseEditProfileResponse['goToApprove']
}

const DangerOutline = styled(Button).attrs({ variant: 'secondary' })`
  border-color: ${({ theme }) => theme.colors.failure};
  color: ${({ theme }) => theme.colors.failure};
  margin-bottom: 24px;

  &:hover:not(:disabled):not(.button--disabled):not(:active) {
    border-color: ${({ theme }) => theme.colors.failure};
    opacity: 0.8;
  }
`

const AvatarWrapper = styled.div`
  height: 64px;
  width: 64px;

  ${({ theme }) => theme.mediaQueries.sm} {
    height: 128px;
    width: 128px;
  }
`

const StartPage: React.FC<StartPageProps> = ({ goToApprove, goToChange, goToRemove, onDismiss }) => {
  const [needsApproval, setNeedsApproval] = useState<boolean | null>(null)
  const { profile } = useProfile()
  const { numberPlantToUpdate, numberPlantToReactivate } = useGetProfileCosts()
  const cost = profile?.isActive ? numberPlantToUpdate : numberPlantToReactivate
  const hasMinimumPlantRequired = useHasPlantBalance(cost)
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const plantContract = usePlant()

  /**
   * Check if the wallet has the required PLANT allowance to change their profile pic or reactivate
   * If they don't, we send them to the approval screen first
   */
  useEffect(() => {
    let cancelled = false
    const checkApprovalStatus = async () => {
      try {
        const response = await plantContract.allowance(account, getPlantProfileAddress())
        if (!cancelled) {
          setNeedsApproval(new BigNumber(response.toString()).lt(cost))
        }
      } catch (error) {
        // Unknown allowance: keep the button disabled, do not ask for an approval that may not be needed
        console.error('Failed to read the PLANT allowance', error)
      }
    }

    if (account) {
      checkApprovalStatus()
    }
    return () => {
      cancelled = true
    }
  }, [account, cost, setNeedsApproval, plantContract])

  if (!profile) {
    return null
  }

  return (
    <Flex alignItems="center" justifyContent="center" flexDirection="column">
      <AvatarWrapper>
        <ProfileAvatar profile={profile} />
      </AvatarWrapper>
      <Flex alignItems="center" style={{ height: '48px' }} justifyContent="center">
        <Text as="p" color="failure">
          {!hasMinimumPlantRequired &&
            t('%minimum% PLANT required to change profile pic', {
              minimum: getFullDisplayBalance(cost),
            })}
        </Text>
      </Flex>
      {profile.isActive ? (
        <>
          <Button
            width="100%"
            mb="8px"
            onClick={needsApproval === true ? goToApprove : goToChange}
            disabled={!hasMinimumPlantRequired || needsApproval === null}
          >
            {t('Change Profile Pic')}
          </Button>
          <DangerOutline width="100%" onClick={goToRemove}>
            {t('Remove Profile Pic')}
          </DangerOutline>
        </>
      ) : (
        <Button
          width="100%"
          mb="8px"
          onClick={needsApproval === true ? goToApprove : goToChange}
          disabled={!hasMinimumPlantRequired || needsApproval === null}
        >
          {t('Reactivate Profile')}
        </Button>
      )}
      <Button variant="text" width="100%" onClick={onDismiss}>
        {t('Close Window')}
      </Button>
    </Flex>
  )
}

export default StartPage
