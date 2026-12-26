const BASE_URL = '/.netlify/functions'

/** A database row as the functions return it: its columns in `data`, next to its database id. */
export interface FunctionRow<Data = any> {
  id: string
  data: Data
  createdAt?: string
  updatedAt?: string
}

/** A function answered with an error status. `serverMessage` is the reason it gave, when it gave one. */
export class FunctionError extends Error {
  readonly status: number

  readonly serverMessage?: string

  constructor(path: string, status: number, serverMessage?: string) {
    super(`${path} failed (${status})${serverMessage ? `: ${serverMessage}` : ''}`)
    this.name = 'FunctionError'
    this.status = status
    this.serverMessage = serverMessage
  }
}

const readServerMessage = async (response: Response): Promise<string | undefined> => {
  try {
    const { error } = await response.json()
    return typeof error === 'string' ? error : undefined
  } catch {
    // An HTML error page: Netlify's own, or the dev server's, which has no functions.
    return undefined
  }
}

/** Calls a Netlify function. An error status throws, so an `{ error }` body is never taken for data. */
export const callFunction = async (path: string, init?: RequestInit): Promise<Response> => {
  const response = await fetch(`${BASE_URL}/${path}`, init)
  if (!response.ok) throw new FunctionError(path, response.status, await readServerMessage(response))
  return response
}

export const postInit = (body?: unknown): RequestInit => ({ body: JSON.stringify(body), method: 'POST' })

export const getJson = async <Result>(path: string): Promise<Result> => (await callFunction(path)).json()

export const postJson = async <Result>(path: string, body?: unknown): Promise<Result> =>
  (await callFunction(path, postInit(body))).json()

/** The functions every table has, named `<table>-create`, `<table>-read-all`, and so on. */
export const functionTable = <Input extends object, Data = any>(table: string) => ({
  create: (data: Input) => postJson<FunctionRow<Data>>(`${table}-create`, data),
  readAll: () => getJson<FunctionRow<Data>[]>(`${table}-read-all`),
  read: (id: string) => getJson<FunctionRow<Data>>(`${table}-read/${id}`),
  /** Rows whose `key` matches: `readBy('userId', '0x…')` calls `<table>-read-by-userId/0x…`. */
  readBy: (key: string, ...values: (string | number)[]) =>
    getJson<FunctionRow<Data>[]>(`${table}-read-by-${key}/${values.join('/')}`),
  update: (id: string, data: Partial<Input>) => postJson<FunctionRow<Data>>(`${table}-update/${id}`, data),
  remove: (id: string) => postJson<FunctionRow<Data>>(`${table}-delete/${id}`),
})
