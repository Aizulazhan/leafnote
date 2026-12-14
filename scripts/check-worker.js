// Exercise the packaged worker with a D1-shaped adapter backed by real SQLite.
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
import { openDatabase } from '../server/sqlite.js'

const local = openDatabase(':memory:')
const env = { DB: {
  prepare(sql) {
    return { bind: (...args) => ({ all: () => ({ results: local.query(sql, args) }) }) }
  },
  batch: statements => statements.map(s => s.all())
} }
let cookie = ''
async function send(path, method = 'GET', data, { raw = JSON.stringify(data), status } = {}) {
  const request = new Request('https://example.com' + path, {
    method, headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: raw
  })
  const res = await worker.fetch(request, env)
  if (status) assert.equal(res.status, status, method + ' ' + path)
  else assert.ok(res.ok, method + ' ' + path + ' failed with status ' + res.status)
  if (res.headers.has('Set-Cookie')) cookie = res.headers.get('Set-Cookie').split(';')[0]
  return res
}
const html = await (await send('/')).text()
assert.match(html, /Leafnote/)
for (const [, asset] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) await send(asset)
// A hosted empty stream and a missing body must behave the same way.
await send('/api/notebook', 'POST', undefined, { raw: '', status: 204 })
await send('/api/notebook', 'POST', undefined, { status: 204 })
const all = async () => (await send('/api/notes')).json()
assert.deepEqual(await all(), [])
const invalid = await send('/api/notes', 'POST', undefined, { raw: '{bad', status: 400 })
assert.equal((await invalid.json()).error, 'Invalid JSON.')
await send('/api/notes', 'POST', undefined, { raw: '', status: 400 })
const res = await send('/api/notes', 'POST', { title: 'Check', content: 'Draft' })
const url = res.headers.get('Location')
assert.equal((await all()).length, 1)
await send('/api/notebook', 'POST', undefined, { raw: '', status: 204 })
await send(url, 'PUT', { title: 'Check', content: 'Updated' })
assert.equal((await (await send(url)).json()).content, 'Updated')
await send(url, 'DELETE', undefined, { raw: '', status: 204 })
assert.deepEqual(await all(), [])
local.close()
console.log('Worker assets, notebook setup, and CRUD passed.')
