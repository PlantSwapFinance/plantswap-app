import { Text, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import NftSearchModal from '../SearchModal/NftSearchModal'
import { NumberField } from '../CurrencyInputPanel/NumericalInput'
import SelectInputPanel from '../CurrencyInputPanel/SelectInputPanel'

interface NftInputPanelProps {
  value: string
  /** Not called yet: the market keeps no token id of its own, so the field is read-only. */
  onUserInput: (value: string) => void
  label?: string
  onNftSelect: (tokenId: number) => void
  nft?: unknown
  id: string
}

export default function NftInputPanel({ value, label, onNftSelect, id }: NftInputPanelProps) {
  const { t } = useTranslation()
  const [onPresentNftModal] = useModal(<NftSearchModal onNftSelect={onNftSelect} />)

  return (
    <SelectInputPanel
      id={id}
      label={label || t('Input')}
      input={
        <NumberField
          className="token-amount-input"
          value={value}
          readOnly
          inputMode="numeric"
          title={t('Token Id')}
          placeholder="0"
        />
      }
      onSelect={onPresentNftModal}
    >
      <Text id="pair">{t('Select a nft address')}</Text>
    </SelectInputPanel>
  )
}
