import { makeTextItems } from 'components/Proposal/textItems'
import { combineDateAndTime, getFormErrors } from 'views/Voting/CreateProposal/helpers'
import { getFormErrors as getFoundationFormErrors } from 'views/Foundation/CreateProposal/helpers'

const t = (key: string, data: Record<string, string | number> = {}) =>
  Object.entries(data).reduce((text, [name, value]) => text.replace(`%${name}%`, String(value)), key)

const filled = (count: number) => makeTextItems(count).map((item) => ({ ...item, value: 'text' }))

describe('Voting getFormErrors', () => {
  const day = new Date(2026, 0, 10)
  const valid = {
    name: 'Title',
    body: 'Body',
    choices: filled(2),
    startDate: day,
    startTime: new Date(2026, 0, 1, 9),
    endDate: day,
    endTime: new Date(2026, 0, 1, 17),
    snapshot: 1,
  }

  it('accepts a complete proposal', () => {
    expect(getFormErrors(valid, t)).toEqual({})
  })

  it('compares the end with the start by day and hour', () => {
    const errors = getFormErrors({ ...valid, endTime: new Date(2026, 0, 1, 8) }, t)
    expect(errors.endDate).toEqual(['End date must be after the start date'])
  })

  it('asks for the dates before it compares them', () => {
    const errors = getFormErrors({ ...valid, startDate: null }, t)
    expect(errors.startDate).toEqual(['Please select a valid date'])
    expect(errors.endDate).toBeUndefined()
  })
})

describe('combineDateAndTime', () => {
  it('takes the day of one date and the hour of the other', () => {
    expect(combineDateAndTime(new Date(2026, 4, 2, 3), new Date(2020, 1, 1, 14, 30))).toBe(
      new Date(2026, 4, 2, 14, 30).getTime() / 1000,
    )
  })
})

describe('Foundation getFormErrors', () => {
  it('names the logo when it is missing', () => {
    const errors = getFoundationFormErrors(
      {
        name: 'Trees',
        body: 'Body',
        donationAddress: '0x0',
        teamId: 1,
        logoUrl: '',
        organisationTeam: filled(2),
        websiteAndSocialList: filled(1),
      },
      t,
    )
    expect(errors).toEqual({ logoUrl: ['Organisation logo is required'] })
  })
})
