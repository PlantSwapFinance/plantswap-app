import React from 'react'
import ReactDatePicker, { DatePickerProps as ReactDatePickerProps } from 'react-datepicker'
import { Input, InputProps } from '@plantswap/uikit'

import 'react-datepicker/dist/react-datepicker.css'

export type DatePickerProps = ReactDatePickerProps & {
  inputProps?: InputProps
}

const DatePicker: React.FC<DatePickerProps> = ({ inputProps = {}, ...props }) => {
  return (
    <ReactDatePicker customInput={<Input {...inputProps} />} portalId="reactDatePicker" dateFormat="PPP" {...props} />
  )
}

export default DatePicker
