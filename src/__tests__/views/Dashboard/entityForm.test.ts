import { getFieldErrors, getInitialValues, getPayload, searchRows } from 'views/Dashboard/entities/form'
import type { EntityField, Translate } from 'views/Dashboard/entities/types'

type Values = { id: string; kind: string; code: string; owner: string; email: string; password: string }

const fields: EntityField<Values>[] = [
  { name: 'kind', label: 'Kind', required: true },
  { name: 'code', label: 'Code', isVisible: ({ kind }) => kind !== 'owner' },
  { name: 'owner', label: 'Owner', isVisible: ({ kind }) => kind === 'owner' },
  {
    name: 'email',
    label: 'Email',
    required: 'create',
    validate: (v) => (v.includes('@') ? undefined : 'Not an email'),
  },
  { name: 'password', label: 'Password', type: 'password', required: true, createOnly: true },
]
const entity = { idField: 'id' as const, fields }
const t: Translate = (key, data) => (data ? key.replace('%field%', String(data.field)) : key)
const values = (change: Partial<Values> = {}) => ({ ...getInitialValues(entity), ...change })

describe('entity form', () => {
  it('starts from the row, with blanks for the columns the API left out', () => {
    expect(getInitialValues(entity, { id: '1', kind: 'type' })).toEqual({
      id: '1',
      kind: 'type',
      code: '',
      owner: '',
      email: '',
      password: '',
    })
  })

  it('asks for every required field on creation', () => {
    expect(getFieldErrors(fields, values(), false, t)).toEqual({
      kind: 'Kind is required',
      email: 'Email is required',
      password: 'Password is required',
    })
  })

  it('lets an edit leave out what only a creation needs, but not save a wrong value', () => {
    expect(getFieldErrors(fields, values({ kind: 'type' }), true, t)).toEqual({})
    expect(getFieldErrors(fields, values({ kind: 'type', email: 'x' }), true, t)).toEqual({ email: 'Not an email' })
  })

  it('blanks the hidden choice, so an access is never given to both a user and a type', () => {
    const payload = getPayload(entity, values({ id: '1', kind: 'owner', code: 'admin', owner: '0x1' }), false)
    expect(payload).toEqual({ id: '1', kind: 'owner', code: '', owner: '0x1', email: '', password: '' })
  })

  it('never sends a create-only field in an edit', () => {
    expect(getPayload(entity, values({ id: '1', kind: 'type' }), true)).not.toHaveProperty('password')
  })

  it('searches the shown columns, not the passwords', () => {
    const rows = [{ data: { id: '1', email: 'Ann@x.org' } }, { data: { id: '2', password: 'ann' } }]
    expect(searchRows(entity, rows, ' ann ')).toEqual([rows[0]])
    expect(searchRows(entity, rows, '')).toEqual(rows)
  })
})
