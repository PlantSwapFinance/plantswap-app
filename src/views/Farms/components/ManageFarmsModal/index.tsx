import React from 'react'
import styled from 'styled-components'
import { Modal, ModalBody, Text } from '@plantswap/uikit'
import { farmsConfig } from 'config/constants'
import { useTranslation } from 'contexts/Localization'
import useMasterGardenerOwner from 'hooks/useMasterGardenerOwner'
import useTheme from 'hooks/useTheme'
import truncateWalletAddress from 'utils/truncateWalletAddress'
import useFetchMasterGardenerPools from '../../hooks/useFetchMasterGardenerPools'
import AddPoolForm from './AddPoolForm'
import PoolList from './PoolList'

interface ManageFarmsModalProps {
  /** Lists only the single-token pools, the gardens. Otherwise every pool of the contract is listed. */
  tokenMode?: boolean
  onDismiss?: () => void
}

const SectionTitle = styled(Text)`
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-size: 14px;
  margin-bottom: 12px;
`

const isGarden = (pid: number) => farmsConfig.some((config) => config.pid === pid && config.isTokenOnly)

/** Lets the owner of the MasterGardener edit its pools and add new ones. */
const ManageFarmsModal: React.FC<ManageFarmsModalProps> = ({ tokenMode = false, onDismiss }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { owner, isOwner } = useMasterGardenerOwner()
  const { pools, totalAllocPoint, isLoading, refresh } = useFetchMasterGardenerPools()

  return (
    <Modal
      title={`${t('Manage')} ${tokenMode ? t('Gardens') : t('Farms')}`}
      onDismiss={onDismiss}
      headerBackground={theme.colors.gradients.newTrees}
      minWidth="min(95vw, 1100px)"
    >
      <ModalBody>
        {isOwner ? (
          <Text fontSize="12px" color="textSubtle" mb="16px">
            {t('Connected as owner: %addr%', { addr: truncateWalletAddress(owner, 6) })}
          </Text>
        ) : (
          <Text color="failure" mb="16px">
            {t('You are not the contract owner')}
          </Text>
        )}

        <SectionTitle>{t('Edit existing pools')}</SectionTitle>
        <PoolList
          pools={tokenMode ? pools.filter(({ pid }) => isGarden(pid)) : pools}
          totalAllocPoint={totalAllocPoint}
          isLoading={isLoading}
          onSaved={refresh}
        />

        <SectionTitle mt="32px">{t('Add a pool')}</SectionTitle>
        {isOwner && <AddPoolForm onAdded={refresh} />}
      </ModalBody>
    </Modal>
  )
}

export default ManageFarmsModal
