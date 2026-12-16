import { Pool } from '@neondatabase/serverless'
import { notesApi } from '../server/api.js'

let pool
let ready

function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  pool ||= new Pool({ connectionString: process.env.DATABASE_URL })
  ready ||= (async () => {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY NOT NULL,
      notebook TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      pinned INTEGER NOT NULL,
      "createdAt" BIGINT NOT NULL,
      "updatedAt" BIGINT NOT NULL
    )`)
    await pool.query('CREATE INDEX IF NOT EXISTS by_notebook ON notes (notebook)')
  })()
  return ready.then(() => ({
    query: async (sql, args) => {
      let index = 0
      const postgresSql = sql
        .replace(/\bcreatedAt\b/g, '"createdAt"')
        .replace(/\bupdatedAt\b/g, '"updatedAt"')
        .replace(/\?/g, () => '$' + (++index))
      const result = await pool.query(postgresSql, args)
      return result.rows
    },
    batch: async statements => {
      for (const [sql, args] of statements) {
        let index = 0
        const postgresSql = sql
          .replace(/\bcreatedAt\b/g, '"createdAt"')
          .replace(/\bupdatedAt\b/g, '"updatedAt"')
          .replace(/\?/g, () => '$' + (++index))
        await pool.query(postgresSql, args)
      }
    }
  }))
}

export default async function handler(req, res) {
  try {
    const db = await database()
    const path = new URL(req.url, 'https://vercel.local').pathname
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const result = await notesApi(db, {
      method: req.method,
      path,
      cookie: req.headers.cookie || '',
      secure: true,
      body
    })
    res.status(result.status)
    for (const [key, value] of Object.entries(result.headers)) res.setHeader(key, value)
    if (result.status === 204 || result.data === undefined) return res.end()
    return res.json(result.data)
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'Database unavailable.' })
  }
}
