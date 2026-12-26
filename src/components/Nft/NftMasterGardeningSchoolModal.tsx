import React from 'react'
import BigNumber from 'bignumber.js'
import { Button, InjectedModalProps } from '@plantswap/uikit'
import { usePlant } from 'hooks/useContract'
import { getMasterGardeningSchoolNftAddress } from 'utils/addressHelpers'
import { useTranslation } from 'contexts/Localization'
import NftGiveawayModal from './NftGiveawayModal'

const NFT_COST = new BigNumber(1000000000000000000)

/** The giveaway of an NFT that costs PLANT to mint, so the wallet can approve the contract first. */
const NftMasterGardeningSchoolModal: React.FC<InjectedModalProps> = ({ onDismiss }) => {
  const { t } = useTranslation()
  const plantContract = usePlant()

  const handleApprove = () => {
    plantContract.approve(getMasterGardeningSchoolNftAddress(), NFT_COST.toJSON())
  }

  return (
    <NftGiveawayModal onDismiss={onDismiss}>
      <Button onClick={handleApprove}>{t('Approve')}</Button>
    </NftGiveawayModal>
  )
}

export default NftMasterGardeningSchoolModal
