import { Button } from '@plantswap/uikit'
import { ModalActions, ModalInput } from 'components/Modal'
import { useTranslation } from 'contexts/Localization'
import type useStakeAmount from './useStakeAmount'

interface StakeAmountFormProps {
  form: ReturnType<typeof useStakeAmount>
  symbol: string
  inputTitle: string
  addLiquidityUrl?: string
  onDismiss?: () => void
}

/** The amount and the buttons of a stake or unstake modal. */
const StakeAmountForm = ({ form, symbol, inputTitle, addLiquidityUrl, onDismiss }: StakeAmountFormProps) => {
  const { t } = useTranslation()
  return (
    <>
      <ModalInput
        value={form.value}
        onSelectMax={form.onSelectMax}
        onChange={form.onChange}
        max={form.fullBalance}
        symbol={symbol}
        addLiquidityUrl={addLiquidityUrl}
        inputTitle={inputTitle}
      />
      <ModalActions>
        <Button variant="secondary" onClick={onDismiss} width="100%" disabled={form.pending}>
          {t('Cancel')}
        </Button>
        <Button width="100%" disabled={form.pending || !form.isValid} onClick={form.submit}>
          {form.pending ? t('Confirming') : t('Confirm')}
        </Button>
      </ModalActions>
    </>
  )
}

export default StakeAmountForm
