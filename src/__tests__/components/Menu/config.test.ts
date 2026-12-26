import getMenuEntries from 'components/Menu/config'

const t = (key: string) => key

describe('getMenuEntries', () => {
  it('adds one section for the admin wallet and nothing else', () => {
    const publicEntries = getMenuEntries(t, false)
    const adminEntries = getMenuEntries(t, true)

    expect(adminEntries.slice(0, -1)).toEqual(publicEntries)
    expect(adminEntries[adminEntries.length - 1].label).toBe('Admin')
  })

  it('does not link other visitors to admin pages', () => {
    const hrefs = getMenuEntries(t, false).flatMap(({ href, items = [] }) => [href, ...items.map((item) => item.href)])

    expect(hrefs).not.toContain('/dashboard')
    expect(hrefs).not.toContain('/voting')
    expect(hrefs).not.toContain('/market')
  })

  it('uses absolute links, which work from every page', () => {
    getMenuEntries(t, true)
      .flatMap(({ href, items = [] }) => [href, ...items.map((item) => item.href)])
      .filter(Boolean)
      .forEach((href) => expect(href).toMatch(/^(\/|https:\/\/)/))
  })
})
