import React, { useState } from 'react'
import styled from 'styled-components'
import { AutoRenewIcon, Box, Button, Flex, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getTxErrorToast } from 'utils/txError'
import { MasterGardenerPool } from '../../hooks/useFetchMasterGardenerPools'
import type useUpdateFarm from '../../hooks/useUpdateFarm'
import PoolSettingsFields from './PoolSettingsFields'
import { getPoolSettingsErrors, PoolSettings } from './poolSettings'

const Frame = styled(Box)`
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: 8px;
`

interface EditPoolFormProps {
  pool: MasterGardenerPool
  label: string
  address: string
  onUpdate: ReturnType<typeof useUpdateFarm>['onUpdate']
  isPending: boolean
  onSaved: () => void
  onCancel: () => void
}

/** Takes the place of a pool's row while its settings are edited. */
const EditPoolForm: React.FC<EditPoolFormProps> = ({
  pool,
  label,
  address,
  onUpdate,
  isPending,
  onSaved,
  onCancel,
}) => {
  const { t } = useTranslation()
  const { toastSuccess, toastError } = useToast()
  const [settings, setSettings] = useState<PoolSettings>({
    allocPoint: pool.allocPoint,
    depositFeeBP: String(pool.depositFeeBP),
    withUpdate: true,
  })
  const errors = getPoolSettingsErrors(settings, t)

  const handleSave = async () => {
    try {
      await onUpdate(pool.pid, settings.allocPoint, Number(settings.depositFeeBP), settings.withUpdate)
      toastSuccess(t('Pool updated'), t('Allocation points saved'))
      onSaved()
    } catch (e) {
      console.error(e)
      const { title, description } = getTxErrorToast(e)
      toastError(t(title), t(description))
    }
  }

  return (
    <Frame my="16px" p="12px">
      <Flex justifyContent="space-between" alignItems="center" mb="8px">
        <Text bold>
          #{pool.pid} — {label}
        </Text>
        <Text fontSize="12px" color="textSubtle">
          {address}
        </Text>
      </Flex>
      <PoolSettingsFields
        idPrefix={`pool-${pool.pid}`}
        settings={settings}
        errors={errors}
        onChange={(change) => setSettings((current) => ({ ...current, ...change }))}
      />
      <Flex>
        <Button
          isLoading={isPending}
          disabled={isPending || Object.keys(errors).length > 0}
          onClick={handleSave}
          endIcon={isPending ? <AutoRenewIcon spin color="currentColor" /> : undefined}
          mr="8px"
        >
          {t('Save')}
        </Button>
        <Button variant="text" onClick={onCancel} disabled={isPending}>
          {t('Cancel')}
        </Button>
      </Flex>
    </Frame>
  )
}

export default EditPoolForm
