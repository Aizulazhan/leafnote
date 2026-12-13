import express from 'express'
import { notesApi } from './api.js'

export function createApp(db) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', express.json({ limit: '256kb' }), async (req, res) => {
    const result = await notesApi(db, {
      method: req.method, path: '/api' + req.path, cookie: req.headers.cookie,
      secure: req.secure, body: req.body
    })
    res.status(result.status).set(result.headers).json(result.data)
  })
  app.use((err, req, res, next) => {
    const status = err.status === 413 ? 413 : err.status === 400 ? 400 : 500
    if (status === 500) console.error(err)
    res.status(status).json({ error: status === 500 ? 'Database unavailable.' : 'Invalid JSON or request too large.' })
  })
  return app
}
