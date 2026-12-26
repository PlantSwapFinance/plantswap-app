import { updateVerticalGardensUserData, useVerticalGardensStore } from 'state/verticalGardens/store'

const getGarden = (vgId: number) => useVerticalGardensStore.getState().data.find((garden) => garden.vgId === vgId)

describe('vertical gardens store', () => {
  it.each([[1], ['1']])('updates the wallet data of the garden with id %p only', (vgId) => {
    const other = getGarden(2)
    const value = `allowance for ${typeof vgId}`
    updateVerticalGardensUserData({ vgId, field: 'allowance', value })
    expect(getGarden(1).userData).toMatchObject({ allowance: value })
    expect(getGarden(2)).toBe(other)
  })
})
