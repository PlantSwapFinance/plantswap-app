import localizeDocsUrl from 'utils/localizeDocsUrl'

describe('localizeDocsUrl', () => {
  const guide = 'https://docs.plantswap.finance/guides/swap-failed#expired'

  it('points at the translated page', () => {
    expect(localizeDocsUrl(guide, 'fr-FR')).toBe('https://docs.plantswap.finance/fr/guides/swap-failed#expired')
    expect(localizeDocsUrl(guide, 'zh-CN')).toBe('https://docs.plantswap.finance/zh/guides/swap-failed#expired')
  })

  it('leaves other languages and other sites alone', () => {
    expect(localizeDocsUrl(guide, 'de-DE')).toBe(guide)
    expect(localizeDocsUrl('https://bscscan.com/', 'fr-FR')).toBe('https://bscscan.com/')
  })
})
