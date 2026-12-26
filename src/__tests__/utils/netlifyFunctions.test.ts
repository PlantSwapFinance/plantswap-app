import { FunctionError, functionTable, getJson } from 'utils/calls/netlifyFunctions'
import unchainedDatas from 'utils/calls/unchainedDatas'
import usersApi from 'utils/calls/users'

const originalFetch = globalThis.fetch

/** Answers each call with `respond(url)` and records what was asked. */
const mockFetch = (respond: (url: string) => Response) => {
  const calls: [string, RequestInit?][] = []
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push([url, init])
    return respond(url)
  }) as typeof fetch
  return calls
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('netlifyFunctions', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('names the functions of a table and posts JSON', async () => {
    const calls = mockFetch(() => json([]))
    const table = functionTable('things')
    await table.create({ a: 1 })
    await table.readAll()
    await table.readBy('cfid-and-address', 3, '0xabc')
    await table.update('id1', { a: 2 })
    await table.remove('id1')
    expect(calls).toEqual([
      ['/.netlify/functions/things-create', { method: 'POST', body: '{"a":1}' }],
      ['/.netlify/functions/things-read-all', undefined],
      ['/.netlify/functions/things-read-by-cfid-and-address/3/0xabc', undefined],
      ['/.netlify/functions/things-update/id1', { method: 'POST', body: '{"a":2}' }],
      ['/.netlify/functions/things-delete/id1', { method: 'POST', body: undefined }],
    ])
  })

  it('throws the reason of an error status instead of returning it as data', async () => {
    mockFetch(() => json({ error: 'users not found' }, 404))
    const error = (await usersApi.readUser('x').catch((e) => e)) as FunctionError
    expect(error).toBeInstanceOf(FunctionError)
    expect(error.status).toBe(404)
    expect(error.serverMessage).toBe('users not found')
  })

  it('throws on an HTML error page', async () => {
    mockFetch(() => new Response('<!DOCTYPE html>', { status: 502 }))
    const error = (await getJson('users-read-all').catch((e) => e)) as FunctionError
    expect(error).toBeInstanceOf(FunctionError)
    expect(error.serverMessage).toBeUndefined()
  })

  it('reads every unchained data and filters it when the lookup by type fails', async () => {
    const plant = { id: '1', data: { dataType: 'plantPrice', value: '2' } }
    mockFetch((url) =>
      url.includes('read-by') ? json({ error: 'down' }, 400) : json([plant, { id: '2', data: { dataType: 'other' } }]),
    )
    expect(await unchainedDatas.readUnchainedDatasByDataType('plantPrice')).toEqual([plant])
  })
})
