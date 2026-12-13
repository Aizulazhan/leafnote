import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function openDatabase(filename) {
  mkdirSync(dirname(filename), { recursive: true })
  const db = new DatabaseSync(filename)
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;')
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      work()
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  const folder = new URL('../drizzle/', import.meta.url)
  transaction(() => {
    db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)')
    for (const file of readdirSync(folder).filter(name => name.endsWith('.sql')).sort()) {
      if (db.prepare('SELECT 1 FROM migrations WHERE name=?').get(file)) continue
      db.exec(readFileSync(new URL(file, folder), 'utf8'))
      db.prepare('INSERT INTO migrations VALUES (?)').run(file)
    }
  })
  const query = (sql, args) => db.prepare(sql).all(...args)
  return {
    query,
    batch: statements => transaction(() => statements.forEach(([sql, args]) => query(sql, args))),
    close: () => db.close()
  }
}
