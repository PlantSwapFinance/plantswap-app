import { readUserPages } from 'views/Dashboard/useDashboardAccess'

const access = (page: string) => [{ id: page, data: { userAccessPageShortName: page } }]

describe('dashboard access', () => {
  const realFetch = global.fetch
  const realConsoleError = console.error
  let answers: Record<string, unknown>

  beforeEach(() => {
    console.error = () => null
    answers = {}
    global.fetch = (async (url: string) => {
      const answer = Object.entries(answers).find(([path]) => url.includes(path))?.[1]
      return new Response(JSON.stringify(answer ?? { error: 'down' }), { status: answer ? 200 : 500 })
    }) as typeof fetch
  })

  afterEach(() => {
    global.fetch = realFetch
    console.error = realConsoleError
  })

  it('joins the access of the user and of the user type', async () => {
    answers = {
      'users-read-by-userId': [{ id: '1', data: { userType: 'admin' } }],
      'read-by-userId/0x1': access('pages'),
      admin: access('users'),
    }
    expect([...(await readUserPages('0x1'))].sort()).toEqual(['pages', 'users'])
  })

  it('keeps the access of the user when the user type cannot be read', async () => {
    answers = { 'ccess-read-by-userId': access('pages') }
    expect([...(await readUserPages('0x1'))]).toEqual(['pages'])
  })

  it('fails when nothing could be read', async () => {
    await expect(readUserPages('0x1')).rejects.toThrow('failed (500)')
  })
})
