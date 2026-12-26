import times from 'lodash/times'
import uniqueId from 'lodash/uniqueId'

/** A line of a list the user writes. The id keeps the input in place while other lines come and go. */
export interface TextItem {
  id: string
  value: string
}

export const makeTextItem = (): TextItem => ({ id: uniqueId(), value: '' })

export const makeTextItems = (count: number): TextItem[] => times(count, makeTextItem)

export const setItemValue = (items: TextItem[], id: string, value: string): TextItem[] =>
  items.map((item) => (item.id === id ? { ...item, value } : item))

export const removeItem = (items: TextItem[], id: string): TextItem[] => items.filter((item) => item.id !== id)

export const hasFilledItems = (items: TextItem[], minimum: number): boolean =>
  items.filter((item) => item.value.length > 0).length >= minimum
