import { categories, titleLimit, contentLimit } from '../shared.js'
import { examples } from './examples.js'

const fields = 'id, title, content, category, pinned, createdAt, updatedAt'
const insert = `INSERT INTO notes (notebook, ${fields}) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${fields}`
const asNote = row => ({ ...row, pinned: Boolean(row.pinned) })

function validate(data) {
  if (typeof data?.title !== 'string' || !data.title.trim() || data.title.length > titleLimit)
    return 'Enter a title of up to ' + titleLimit + ' characters.'
  if (typeof data.content !== 'string' || !data.content.trim() || data.content.length > contentLimit)
    return 'Enter note content of up to ' + contentLimit + ' characters.'
  if (data.category !== undefined && !categories.includes(data.category)) return 'Unknown category.'
  if (data.pinned !== undefined && typeof data.pinned !== 'boolean') return 'Pinned must be a boolean.'
}

// Both adapters supply a parameterized query function and a transactional batch.
export async function notesApi(db, { method, path, cookie = '', body, secure }) {
  const previous = cookie.match(/(?:^|;\s*)leafnote=([a-f0-9-]{36})(?:;|$)/)?.[1]
  const key = previous || crypto.randomUUID()
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!previous) {
    headers['Set-Cookie'] = 'leafnote=' + key + '; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax' + (secure ? '; Secure' : '')
  }

  const send = (status, data) => ({ status, data, headers })
  const error = (status, message) => send(status, { error: message })
  const now = Date.now()
  if (path === '/api/notebook' && method === 'POST') {
    if (!previous) {
      await db.batch(examples.map(([category, title, content, hours], i) => {
        const time = now - hours * 3600000
        return [insert, [key, crypto.randomUUID(), title, content, category, Number(i < 2), time, time]]
      }))
    }
    return send(204)
  }

  const route = path.match(/^\/api\/notes(?:\/([a-f0-9-]{36}))?$/)
  if (!route) return error(404, 'Endpoint not found.')
  const id = route[1]
  if (!id && method === 'GET') {
    const rows = await db.query(`SELECT ${fields} FROM notes WHERE notebook = ? ORDER BY updatedAt DESC`, [key])
    return send(200, rows.map(asNote))
  }
  if ((!id && method === 'POST') || (id && method === 'PUT')) {
    const message = validate(body)
    if (message) return error(400, message)
    const { title, content, category = 'Personal', pinned = false } = body
    const values = [title.trim(), content, category, Number(pinned)]
    if (!id) {
      const [created] = await db.query(insert, [key, crypto.randomUUID(), ...values, now, now])
      headers.Location = '/api/notes/' + created.id
      return send(201, asNote(created))
    }
    const [updated] = await db.query(
      `UPDATE notes SET title=?, content=?, category=?, pinned=?, updatedAt=?
       WHERE notebook=? AND id=? RETURNING ${fields}`, [...values, now, key, id])
    return updated ? send(200, asNote(updated)) : error(404, 'Note no longer exists.')
  }
  if (id && (method === 'GET' || method === 'DELETE')) {
    const deleting = method === 'DELETE'
    const sql = deleting ? 'DELETE FROM notes WHERE notebook=? AND id=? RETURNING id'
      : `SELECT ${fields} FROM notes WHERE notebook=? AND id=?`
    const [row] = await db.query(sql, [key, id])
    if (!row) return error(404, 'Note no longer exists.')
    return deleting ? send(204) : send(200, asNote(row))
  }
  headers.Allow = id ? 'GET, PUT, DELETE' : 'GET, POST'
  return error(405, 'Method not allowed.')
}
