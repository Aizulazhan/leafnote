import express from 'express'
import { openDatabase } from './sqlite.js'
import { createApp } from './app.js'

const db = openDatabase(process.env.DB_PATH || 'data/notes.sqlite')
const app = createApp(db)
const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 3000)
const server = app.listen(port, process.env.HOST || '127.0.0.1')
if (dev) {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true, hmr: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist/client'))
}
console.log('Leafnote running at http://localhost:' + port)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => { db.close(); process.exit(0) }))
}
