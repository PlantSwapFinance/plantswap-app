import { fetchLocale } from 'contexts/Localization/helpers'

describe('fetchLocale', () => {
  const originalFetch = globalThis.fetch
  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  const answerWith = (body: string, status: number) => {
    globalThis.fetch = (async () => new Response(body, { status })) as unknown as typeof fetch
  }

  it('returns the translations', async () => {
    answerWith('{"Farms":"Fermes"}', 200)
    expect(await fetchLocale('fr-FR')).toEqual({ Farms: 'Fermes' })
  })

  it('fails on an HTTP error, even one with a JSON body', async () => {
    answerWith('{"message":"Not found"}', 404)
    await expect(fetchLocale('fr-FR')).rejects.toThrow('404')
  })
})
