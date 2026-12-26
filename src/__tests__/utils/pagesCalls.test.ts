import pagesApi from 'utils/calls/pages'

describe('pages access calls', () => {
  const realFetch = global.fetch

  afterEach(() => {
    global.fetch = realFetch
  })

  it('go to the pages access functions, never to those of the pages or the users access', async () => {
    const paths: string[] = []
    global.fetch = (async (url: string) => {
      paths.push(url.replace('/.netlify/functions/', ''))
      return new Response('[]')
    }) as typeof fetch
    await pagesApi.readAllPagesAccess()
    await pagesApi.createPagesAccess({ pageId: 'p1', pageName: 'Pages', pageShortName: 'pages', pageDescription: '' })
    await pagesApi.readPageAccess('1')
    await pagesApi.readPageAccessByPageId('p1')
    await pagesApi.updatePagesAccess('1', { pageName: 'Page' })
    await pagesApi.deletePagesAccess('1')
    expect(paths).toEqual([
      'pages-access-read-all',
      'pages-access-create',
      'pages-access-read/1',
      'pages-access-read-by-pageId/p1',
      'pages-access-update/1',
      'pages-access-delete/1',
    ])
  })
})
