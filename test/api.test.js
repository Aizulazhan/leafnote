import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { createApp } from '../server/app.js'
import { openDatabase } from '../server/sqlite.js'
import { notesApi } from '../server/api.js'
import { examples } from '../server/examples.js'
import { titleLimit, contentLimit } from '../shared.js'

const sample = { title: 'Field notes', content: "It's raining.\n今日は雨。 🍃", category: 'Travel', pinned: true }

async function start(t) {
  const db = openDatabase(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); db.close() })
  const base = 'http://127.0.0.1:' + server.address().port
  return async function http(method, path, data, cookie) {
    const headers = { 'Content-Type': 'application/json' }
    if (cookie) headers.Cookie = cookie
    const res = await fetch(base + path, { method, headers, body: JSON.stringify(data) })
    return {
      status: res.status, body: res.status === 204 ? null : await res.json(),
      cookie: res.headers.get('set-cookie')?.split(';')[0], location: res.headers.get('location')
    }
  }
}

test('Express creates, lists, reads, updates and deletes a note', async t => {
  const http = await start(t)
  const { status, location, body, cookie } = await http('POST', '/api/notes', sample)
  assert.equal(status, 201)
  assert.equal(location, '/api/notes/' + body.id)
  assert.equal(body.content, sample.content)
  assert.equal(body.pinned, true)
  assert.deepEqual((await http('GET', '/api/notes', undefined, cookie)).body, [body])
  assert.deepEqual((await http('GET', location, undefined, cookie)).body, body)
  const update = await http('PUT', location, { ...sample, title: ' Edited ', pinned: false }, cookie)
  assert.equal(update.status, 200)
  assert.equal(update.body.createdAt, body.createdAt)
  assert.equal(update.body.pinned, false)
  assert.equal(update.body.title, 'Edited')
  assert.equal((await http('DELETE', location, undefined, cookie)).status, 204)
  assert.equal((await http('GET', location, undefined, cookie)).status, 404)
  assert.equal((await http('DELETE', location, undefined, cookie)).status, 404)
})

test('API rejects invalid notes without changing the original', async t => {
  const http = await start(t)
  const { location, cookie, body } = await http('POST', '/api/notes', sample)
  for (const invalid of [null, {}, { title: ' ' }, { content: '\n' }, { pinned: 'false' },
    { title: 'a'.repeat(titleLimit + 1) }, { content: 'x'.repeat(contentLimit + 1) }, { category: 'Unknown' }]) {
    const data = invalid && Object.keys(invalid).length ? { ...sample, ...invalid } : invalid
    assert.equal((await http('POST', '/api/notes', data, cookie)).status, 400)
    assert.equal((await http('PUT', location, data, cookie)).status, 400)
  }
  assert.deepEqual((await http('GET', '/api/notes', undefined, cookie)).body, [body])
  assert.equal((await http('PATCH', location, sample, cookie)).status, 405)
})

test('another browser cannot read, replace or remove a note even with its ID', async t => {
  const http = await start(t)
  const { location } = await http('POST', '/api/notes', sample)
  const { cookie, body } = await http('GET', '/api/notes')
  assert.deepEqual(body, [])
  for (const method of ['GET', 'PUT', 'DELETE']) {
    assert.equal((await http(method, location, method === 'PUT' ? sample : undefined, cookie)).status, 404)
  }
})

test('new notebooks start empty and stay empty after refresh', async t => {
  const http = await start(t)
  const { cookie } = await http('POST', '/api/notebook')
  const { body } = await http('GET', '/api/notes', undefined, cookie)
  assert.deepEqual(body, [])
  await http('POST', '/api/notebook', undefined, cookie)
  assert.deepEqual((await http('GET', '/api/notes', undefined, cookie)).body, [])
})

test('opening an old notebook only removes untouched examples from that browser', async t => {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  const key = crypto.randomUUID()
  const other = crypto.randomUUID()
  const time = Date.now() - 10000
  const add = (book, [category, title, content, hours], pinned, delta = 0) => {
    const id = crypto.randomUUID()
    db.query('INSERT INTO notes (id, notebook, category, title, content, pinned, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, book, category, title, content, pinned, time - hours * 3600000, time - hours * 3600000 + delta])
    return id
  }
  examples.forEach((row, i) => add(key, row, Number(i < 2)))
  const [category, title, content, hours] = examples[0]
  const keep = [
    add(other, examples[0], 1),
    add(other, examples[1], 1),
    add(key, [category, title, content, 0], 1),
    add(key, [category, title, 'My own plan', hours], 1),
    add(key, examples[0], 0),
    add(key, examples[0], 1, 1)
  ]
  for (let i = 0; i < 2; i++) {
    await notesApi(db, { method: 'POST', path: '/api/notebook', cookie: 'leafnote=' + key })
    assert.deepEqual(db.query('SELECT id FROM notes ORDER BY rowid', []).map(row => row.id), keep)
  }
})

test('a file database can be closed and reopened without losing data', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'leafnote-'))
  const path = join(dir, 'test.sqlite')
  t.after(() => { unlinkSync(path); rmdirSync(dir) })
  const db = openDatabase(path)
  const saved = await notesApi(db, { method: 'POST', path: '/api/notes', body: sample })
  db.close()
  const reopened = openDatabase(path)
  const cookie = saved.headers['Set-Cookie'].split(';')[0]
  const list = await notesApi(reopened, { method: 'GET', path: '/api/notes', cookie })
  reopened.close()
  assert.deepEqual(list.data, [saved.data])
})
