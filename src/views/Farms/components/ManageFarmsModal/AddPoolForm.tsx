import React, { useState } from 'react'
import { AutoRenewIcon, Box, Button, Input } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getTxErrorToast } from 'utils/txError'
import useAddFarm from '../../hooks/useAddFarm'
import PoolSettingsFields, { FieldError, Label } from './PoolSettingsFields'
import { getLpTokenError, getPoolSettingsErrors, PoolSettings } from './poolSettings'

const NEW_POOL: PoolSettings = { allocPoint: '0', depositFeeBP: '0', withUpdate: true }

/** Registers a new pool on the MasterGardener. */
const AddPoolForm: React.FC<{ onAdded: () => void }> = ({ onAdded }) => {
  const { t } = useTranslation()
  const { toastSuccess, toastError } = useToast()
  const { onAddFarm } = useAddFarm()
  const [lpTokenAddress, setLpTokenAddress] = useState('')
  const [isAddressTouched, setIsAddressTouched] = useState(false)
  const [settings, setSettings] = useState(NEW_POOL)
  const [isPending, setIsPending] = useState(false)

  const addressError = getLpTokenError(lpTokenAddress, t)
  const settingsErrors = getPoolSettingsErrors(settings, t)

  const handleCreate = async () => {
    setIsPending(true)
    try {
      await onAddFarm(lpTokenAddress, settings.allocPoint, Number(settings.depositFeeBP), settings.withUpdate)
      toastSuccess(t('Farm Created'), t('The farm has been created!'))
      setLpTokenAddress('')
      setIsAddressTouched(false)
      setSettings(NEW_POOL)
      onAdded()
    } catch (e) {
      console.error(e)
      const { title, description } = getTxErrorToast(e)
      toastError(t(title), t(description))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <Box mb="16px">
        <Label htmlFor="add-lpTokenAddress">{t('LP Token Address')}</Label>
        <Input
          id="add-lpTokenAddress"
          value={lpTokenAddress}
          onChange={(event) => {
            setLpTokenAddress(event.currentTarget.value)
            setIsAddressTouched(true)
          }}
          required
        />
        <FieldError error={isAddressTouched ? addressError : undefined} />
      </Box>
      <PoolSettingsFields
        idPrefix="add"
        settings={settings}
        errors={settingsErrors}
        onChange={(change) => setSettings((current) => ({ ...current, ...change }))}
        feeHint={t('In basis points: 100 = 1%')}
      />
      <Button
        id="createByAdmin"
        isLoading={isPending}
        disabled={isPending || !!addressError || Object.keys(settingsErrors).length > 0}
        onClick={handleCreate}
        endIcon={isPending ? <AutoRenewIcon spin color="currentColor" /> : undefined}
      >
        {t('Add a pool')}
      </Button>
    </>
  )
}

export default AddPoolForm
