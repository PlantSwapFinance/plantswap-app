import React, { useState } from 'react'
import { AutoRenewIcon, Button, Checkbox, Flex, InjectedModalProps, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useGetProfileCosts from 'views/Profile/hooks/useGetProfileCosts'
import { useProfile } from 'state/profile/hooks'
import { fetchProfile } from 'state/profile/store'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait } from 'utils/calls'
import { getBalanceNumber } from 'utils/formatBalance'
import { useProfile as useProfileContract } from 'hooks/useContract'
import useActiveWeb3React from '../../../../hooks/useActiveWeb3React'

type PauseProfilePageProps = InjectedModalProps

const PauseProfilePage: React.FC<PauseProfilePageProps> = ({ onDismiss }) => {
  const [isAcknowledged, setIsAcknowledged] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const { profile } = useProfile()
  const { numberPlantToReactivate } = useGetProfileCosts()
  const { t } = useTranslation()
  const plantswapProfileContract = useProfileContract()
  const { account } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const addTransaction = useTransactionAdder()

  const handleChange = () => setIsAcknowledged(!isAcknowledged)

  const handleDeactivateProfile = async () => {
    setIsConfirming(true)
    try {
      // ethers v6 tx.wait() throws if the transaction reverts, so resolving means it succeeded
      await submitAndWait(plantswapProfileContract.pauseProfile(), (tx) =>
        addTransaction(tx, { summary: 'Pause profile' }),
      )
      // Re-fetch profile
      await fetchProfile(account)
      toastSuccess(t('Profile Paused!'))
      onDismiss()
    } catch (e) {
      console.error(e)
      toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))
      setIsConfirming(false)
    }
  }

  if (!profile) {
    return null
  }

  return (
    <>
      <Text as="p" color="failure" mb="24px">
        {t('This will suspend your profile and send your Collectible back to your wallet')}
      </Text>
      <Text as="p" color="textSubtle" mb="24px">
        {t(
          "While your profile is suspended, you won't be able to earn points, but your achievements and points will stay associated with your profile",
        )}
      </Text>
      <Text as="p" color="textSubtle" mb="24px">
        {t('Cost to reactivate in the future: %cost% PLANT', { cost: getBalanceNumber(numberPlantToReactivate) })}
      </Text>
      <label htmlFor="acknowledgement" style={{ cursor: 'pointer', display: 'block', marginBottom: '24px' }}>
        <Flex alignItems="center">
          <Checkbox id="acknowledgement" checked={isAcknowledged} onChange={handleChange} scale="sm" />
          <Text ml="8px">{t('I understand')}</Text>
        </Flex>
      </label>
      <Button
        width="100%"
        isLoading={isConfirming}
        endIcon={isConfirming ? <AutoRenewIcon spin color="currentColor" /> : null}
        disabled={!isAcknowledged || isConfirming}
        onClick={handleDeactivateProfile}
        mb="8px"
      >
        {t('Confirm')}
      </Button>
      <Button variant="text" width="100%" onClick={onDismiss}>
        {t('Close Window')}
      </Button>
    </>
  )
}

export default PauseProfilePage
