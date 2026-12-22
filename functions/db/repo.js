/**
 * Generic repository + Netlify handler factory on top of typed Postgres columns.
 * The HTTP contract is unchanged: every row is returned as { id, data } where
 * `data` is rebuilt from columns (+ the `extra` JSONB overflow column).
 */
const { getClient } = require('./neon')
const tables = require('./tables')
const getId = require('../utils/getId')
const getPathParams = require('../utils/getPathParams')

const json = (statusCode, body) => ({ statusCode, body: JSON.stringify(body) })

const colSpec = (spec) => spec.columns.map(([key, col, type, opts]) => ({ key, col, type, ...(opts || {}) }))

const CAST = { int: '::integer', bool: '::boolean', ts: '::timestamptz', jsonb: '::jsonb', text: '' }

const normalize = (c, value) => {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  switch (c.type) {
    case 'int': {
      const n = parseInt(value, 10)
      return Number.isNaN(n) ? null : n
    }
    case 'bool':
      return value === true || value === 'true'
    case 'jsonb':
      return JSON.stringify(value)
    case 'ts': {
      const d = new Date(value)
      return Number.isNaN(d.getTime()) ? null : d.toISOString()
    }
    default:
      return c.wallet ? String(value).toLowerCase() : String(value)
  }
}

/** Split an API payload into known column values and the `extra` overflow. */
function split(spec, data) {
  const cols = colSpec(spec)
  const known = {}
  const extra = {}
  const ignored = new Set(spec.ignore || [])
  const readOnly = new Set(spec.readOnly || [])
  Object.keys(data || {}).forEach((k) => {
    // Read-only columns are maintained by the database (e.g. triggers): clients cannot set them.
    if (readOnly.has(k)) return
    const c = cols.find((x) => x.key === k)
    if (c) known[c.col] = normalize(c, data[k])
    else if (!ignored.has(k)) extra[k] = data[k]
  })
  return { known, extra }
}

function toResponse(spec, row) {
  if (!row) return null
  const data = {}
  colSpec(spec).forEach((c) => {
    if (row[c.col] !== null && row[c.col] !== undefined) data[c.key] = row[c.col]
  })
  Object.assign(data, typeof row.extra === 'string' ? JSON.parse(row.extra) : row.extra || {})
  return { id: row.id, data, createdAt: row.created_at, updatedAt: row.updated_at }
}

function repo(name, run = (text, params) => getClient().query(text, params)) {
  const spec = tables[name]
  const cols = colSpec(spec)
  const select = ['id', ...cols.map((c) => c.col), 'extra', 'created_at', 'updated_at'].join(', ')
  const colByName = (n) => cols.find((x) => x.col === n)
  const updatedAt = spec.updatedAt || 'NOW()'

  // Wallet FK: make sure the owning user row exists before writing a child row.
  const ensureUsers = async (known) => {
    const wallets = cols.filter((c) => c.fk && known[c.col]).map((c) => known[c.col])
    await Promise.all(
      wallets.map((w) => run('INSERT INTO users (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [w]))
    )
  }

  return {
    async create(data) {
      const { known, extra } = split(spec, data)
      await ensureUsers(known)
      const names = [...Object.keys(known), 'extra']
      const params = [...Object.values(known), JSON.stringify(extra)]
      const placeholders = names.map((n, i) => `$${i + 1}${n === 'extra' ? '::jsonb' : CAST[colByName(n).type]}`)
      let conflict = ''
      // spec.conflict: one column, or several for a composite key (e.g. ['tx_hash', 'log_index'])
      const keys = [].concat(spec.conflict || [])
      if (keys.length && keys.every((key) => known[key] !== undefined)) {
        // Upsert: only overwrite what the caller actually provided.
        const sets = names.filter((n) => !keys.includes(n)).map((n) => `${n} = EXCLUDED.${n}`)
        sets.push(`updated_at = ${updatedAt}`)
        conflict = `ON CONFLICT (${keys.join(', ')}) DO UPDATE SET ${sets.join(', ')}`
      }
      const rows = await run(
        `INSERT INTO ${spec.table} (${names.join(', ')}) VALUES (${placeholders.join(', ')}) ${conflict} RETURNING ${select}`,
        params
      )
      return toResponse(spec, rows[0])
    },
    async update(id, data) {
      const { known, extra } = split(spec, data)
      await ensureUsers(known)
      const sets = []
      const params = [id]
      Object.entries(known).forEach(([col, v]) => {
        params.push(v)
        sets.push(`${col} = $${params.length}${CAST[colByName(col).type]}`)
      })
      params.push(JSON.stringify(extra))
      sets.push(`extra = extra || $${params.length}::jsonb`, `updated_at = ${updatedAt}`)
      const rows = await run(`UPDATE ${spec.table} SET ${sets.join(', ')} WHERE id = $1 RETURNING ${select}`, params)
      return toResponse(spec, rows[0])
    },
    async read(id) {
      const rows = await run(`SELECT ${select} FROM ${spec.table} WHERE id = $1`, [id])
      return toResponse(spec, rows[0])
    },
    async readAll() {
      const rows = await run(`SELECT ${select} FROM ${spec.table} ORDER BY created_at ASC`, [])
      return rows.map((r) => toResponse(spec, r))
    },
    async readBy(filters) {
      const conds = []
      const params = []
      Object.entries(filters).forEach(([key, value]) => {
        const c = cols.find((x) => x.key === key)
        if (!c) throw new Error(`Unknown lookup field ${key} on ${name}`)
        params.push(normalize(c, value))
        conds.push(`${c.col} = $${params.length}${CAST[c.type]}`)
      })
      const rows = await run(
        `SELECT ${select} FROM ${spec.table} WHERE ${conds.join(' AND ')} ORDER BY created_at ASC`,
        params
      )
      return rows.map((r) => toResponse(spec, r))
    },
    async remove(id) {
      const rows = await run(`DELETE FROM ${spec.table} WHERE id = $1 RETURNING ${select}`, [id])
      return toResponse(spec, rows[0])
    }
  }
}

const safe = (fn) => async (event) => {
  try {
    return await fn(event)
  } catch (error) {
    console.log('error', error)
    return json(400, { error: error.message })
  }
}

/** Build the Netlify handlers for one table. */
function handlers(name, label = name) {
  const r = repo(name)
  const notFound = () => json(404, { error: `${label} not found` })
  return {
    // A JSON array creates many rows in one request (in order), e.g. the events of one transaction.
    create: safe(async (event) => {
      const body = JSON.parse(event.body || '{}')
      if (Array.isArray(body)) {
        const rows = []
        for (const item of body) rows.push(await r.create(item))
        return json(200, rows)
      }
      return json(200, await r.create(body))
    }),
    update: safe(async (event) => {
      const row = await r.update(getId(event.path), JSON.parse(event.body || '{}'))
      return row ? json(200, row) : notFound()
    }),
    read: safe(async (event) => {
      const row = await r.read(getId(event.path))
      return row ? json(200, row) : notFound()
    }),
    readAll: safe(async () => json(200, await r.readAll())),
    delete: safe(async (event) => {
      const row = await r.remove(getId(event.path))
      return row ? json(200, row) : notFound()
    }),
    /** readBy('userId') -> .../<fn>/<value> ; readBy('cfId','address') -> .../<fn>/<a>/<b> */
    readBy: (...keys) =>
      safe(async (event) => {
        const values = keys.length === 1 ? [getPathParams(event.path, 1)] : getPathParams(event.path, keys.length)
        const filters = {}
        keys.forEach((k, i) => {
          filters[k] = decodeURIComponent(values[i])
        })
        return json(200, await r.readBy(filters))
      })
  }
}

module.exports = { repo, handlers, split, toResponse, normalize }
