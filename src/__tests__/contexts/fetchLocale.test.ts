import { fetchLocale } from 'contexts/Localization/helpers'

describe('fetchLocale', () => {
  const originalFetch = global.fetch
  afterEach(() => {
    global.fetch = originalFetch
  })

  it('asks this site for the file, not a site named "locales"', async () => {
    const urls: string[] = []
    global.fetch = (async (url: string) => {
      urls.push(url)
      return new Response('{"Stake":"Staker"}')
    }) as typeof fetch

    expect(await fetchLocale('fr-FR')).toEqual({ Stake: 'Staker' })
    expect(urls[0]).toMatch(/(^|[^/])\/?locales\/fr-FR\.json$/)
    expect(urls[0]).not.toContain('//locales')
  })

  it('throws when the file is missing', async () => {
    global.fetch = (async () => new Response('<html>', { status: 404 })) as typeof fetch
    expect(fetchLocale('fr-FR')).rejects.toThrow('404')
  })
})
