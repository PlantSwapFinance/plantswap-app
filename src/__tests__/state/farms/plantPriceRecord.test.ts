import { readRecordedPlantPrice, recordPlantPrice } from 'state/farms/plantPriceRecord'

const record = { id: 'ref-1', data: { dataType: 'plantPrice', value: '0.0081' } }

describe('PLANT price record', () => {
  const realFetch = global.fetch
  let requests: { name: string; body?: Record<string, unknown> }[]

  beforeEach(() => {
    requests = []
    global.fetch = (async (url: string, init?: RequestInit) => {
      const name = url.replace('/.netlify/functions/', '')
      requests.push(init ? { name, body: JSON.parse(init.body as string) } : { name })
      return new Response(JSON.stringify(name.includes('-read-') ? [record] : {}))
    }) as typeof fetch
  })

  afterEach(() => {
    global.fetch = realFetch
  })

  it('reads the last price once for all the components that show it', async () => {
    const prices = await Promise.all([readRecordedPlantPrice(), readRecordedPlantPrice()])
    expect(prices).toEqual(['0.0081', '0.0081'])
    expect(requests).toEqual([{ name: 'unchainedDatas-read-by-dataType/plantPrice' }])
  })

  it('updates the record and adds to the log, once per visit', async () => {
    await recordPlantPrice('0')
    expect(requests).toEqual([])

    await Promise.all([recordPlantPrice('0.0082'), recordPlantPrice('0.0082')])
    await recordPlantPrice('0.0083')

    expect(requests.map(({ name }) => name)).toEqual([
      'unchainedLogDatas-create',
      'unchainedDatas-read-by-dataType/plantPrice',
      'unchainedDatas-update/ref-1',
    ])
    expect(requests[0].body).toMatchObject({ dataType: 'plantPrice', value: '0.0082', userId: 'test' })
    expect(Object.keys(requests[2].body).sort()).toEqual(['dataType', 'dateAdded', 'dateUpdated', 'value'])
  })
})
