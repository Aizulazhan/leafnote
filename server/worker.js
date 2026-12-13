import { notesApi } from './api.js'
import assets from 'virtual:assets'

function d1Adapter(db) {
  const prepare = (sql, args) => db.prepare(sql).bind(...args)
  return {
    query: async (sql, args) => (await prepare(sql, args).all()).results,
    batch: statements => db.batch(statements.map(([sql, args]) => prepare(sql, args)))
  }
}

export default {
  async fetch(request, env) {
    const { pathname: path } = new URL(request.url)
    if (!path.startsWith('/api/')) {
      const entry = assets[path === '/' ? '/index.html' : path]
      if (!entry) return new Response('Not found', { status: 404 })
      const [type, base64] = entry
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
      return new Response(bytes, { headers: {
        'Content-Type': type,
        'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
      } })
    }
    let body
    if (request.body) {
      const raw = await request.text()
      if (raw.length > 262144) return Response.json({ error: 'Request too large.' }, { status: 413 })
      // The host can forward a bodyless POST or DELETE as a zero-byte stream.
      if (raw.length > 0) {
        try { body = JSON.parse(raw) }
        catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }) }
      }
    }
    try {
      const { data, status, headers } = await notesApi(d1Adapter(env.DB), {
        method: request.method, path, cookie: request.headers.get('Cookie') || '', secure: true, body
      })
      return new Response(data === undefined ? null : JSON.stringify(data), {
        status, headers: { ...headers, 'Content-Type': 'application/json' }
      })
    } catch (error) {
      console.error(error)
      return Response.json({ error: 'Database unavailable.' }, { status: 500 })
    }
  }
}
