import React from 'react'
import { parseUnits } from 'ethers'
import { InputSetting } from './AdminUi'
import { validateAmount } from './format'
import type { OwnerControls } from './useOwnerCalls'

/** A setting that takes one amount of 18 decimals: PLANT, or USD. */
const AmountSetting: React.FC<{
  controls: OwnerControls
  /** The method called, which is also the key of its transaction. */
  method: string
  /** Names the transaction in the wallet's list. */
  summary: (value: string) => string
  /** The arguments of the call, the amount alone unless given. */
  args?: (amount: bigint) => unknown[]
  label: string
  current: React.ReactNode
  hint: string
  placeholder?: string
  buttonLabel: string
}> = ({ controls, method, summary, args = (amount) => [amount], placeholder = '0', ...props }) => (
  <InputSetting
    {...props}
    controls={controls}
    callKey={method}
    placeholder={placeholder}
    validate={validateAmount}
    onSubmit={(value) => controls.call(method, summary(value), method, args(parseUnits(value, 18)))}
  />
)

export default AmountSetting
