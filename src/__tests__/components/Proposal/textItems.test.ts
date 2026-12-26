import { hasFilledItems, makeTextItems, removeItem, setItemValue } from 'components/Proposal/textItems'

describe('textItems', () => {
  it('makes empty lines with their own ids', () => {
    const items = makeTextItems(3)
    expect(items.map((item) => item.value)).toEqual(['', '', ''])
    expect(new Set(items.map((item) => item.id)).size).toBe(3)
  })

  it('changes one line without touching the list it was given', () => {
    const items = makeTextItems(2)
    const changed = setItemValue(items, items[1].id, 'Yes')
    expect(changed.map((item) => item.value)).toEqual(['', 'Yes'])
    expect(items.map((item) => item.value)).toEqual(['', ''])
  })

  it('removes a line by id', () => {
    const items = makeTextItems(2)
    expect(removeItem(items, items[0].id)).toEqual([items[1]])
  })

  it('counts only filled lines towards the minimum', () => {
    const items = makeTextItems(2)
    expect(hasFilledItems(items, 1)).toBe(false)
    expect(hasFilledItems(setItemValue(items, items[0].id, 'a'), 1)).toBe(true)
    expect(hasFilledItems(setItemValue(items, items[0].id, 'a'), 2)).toBe(false)
  })
})
