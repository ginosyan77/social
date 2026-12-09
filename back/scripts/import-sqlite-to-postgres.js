// One-time copy of all data from the local SQLite file (social.db) into the
// PostgreSQL database behind DATABASE_URL / DIRECT_URL.
//
//   pnpm --filter social run db:import-sqlite
//
// Ids are preserved and the Postgres id sequences are moved past the copied
// rows. The script refuses to run if the target already contains data.

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { PrismaClient } from '../generated/prisma/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const sqlite = new Database(path.join(here, '..', 'social.db'), { readonly: true })

// Use the direct (non-pooled) connection for the bulk copy.
const prisma = new PrismaClient({
  datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL,
})

// [SQLite table, Prisma delegate, Postgres table] in foreign-key order.
const TABLES = [
  ['users', 'user', 'users'],
  ['session', 'session', 'session'],
  ['posts', 'post', 'posts'],
  ['comments', 'comment', 'comments'],
  ['likes', 'like', 'likes'],
  ['follows', 'follow', 'follows'],
  ['requests', 'request', 'requests'],
  ['blocks', 'block', 'blocks'],
  ['notifications', 'notification', 'notifications'],
  ['reposts', 'repost', 'reposts'],
  ['reports', 'report', 'reports'],
  ['stories', 'story', 'stories'],
  ['messages', 'message', 'messages'],
]

async function main() {
  for (const [, delegate, pgTable] of TABLES) {
    const existing = await prisma[delegate].count()
    if (existing > 0) {
      throw new Error(`Target table "${pgTable}" already has ${existing} rows. Aborting, nothing was copied.`)
    }
  }

  const sequences = new Map(
    sqlite.prepare('SELECT name, seq FROM sqlite_sequence').all().map((r) => [r.name.toLowerCase(), r.seq])
  )

  await prisma.$transaction(
    async (tx) => {
      for (const [sqliteTable, delegate, pgTable] of TABLES) {
        const rows = sqlite.prepare(`SELECT * FROM "${sqliteTable}"`).all()
        if (rows.length) await tx[delegate].createMany({ data: rows })

        if (pgTable !== 'session') {
          // Continue numbering where SQLite's AUTOINCREMENT left off.
          const maxId = rows.reduce((m, r) => Math.max(m, r.id), 0)
          const next = Math.max(maxId, sequences.get(sqliteTable.toLowerCase()) ?? 0)
          if (next > 0) {
            await tx.$executeRawUnsafe(
              `SELECT setval(pg_get_serial_sequence('"${pgTable}"', 'id'), ${next}, true)`
            )
          }
        }
        console.log(`${pgTable.padEnd(14)} ${rows.length} rows copied`)
      }
    },
    { timeout: 120_000, maxWait: 30_000 }
  )

  console.log('\nVerification (SQLite -> PostgreSQL):')
  let ok = true
  for (const [sqliteTable, delegate, pgTable] of TABLES) {
    const src = sqlite.prepare(`SELECT COUNT(*) AS c FROM "${sqliteTable}"`).get().c
    const dst = await prisma[delegate].count()
    if (src !== dst) ok = false
    console.log(`${pgTable.padEnd(14)} ${String(src).padStart(4)} -> ${String(dst).padStart(4)} ${src === dst ? 'OK' : 'MISMATCH'}`)
  }
  if (!ok) throw new Error('Row counts do not match.')
}

main()
  .catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
    sqlite.close()
  })
