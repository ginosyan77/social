// Runs `prisma generate` after an install.
// On Windows the running API keeps the query engine file open, so generating
// fails with EPERM while `pnpm dev` is running. When a client already exists
// that is not fatal: warn and carry on (run `pnpm db:generate` after stopping
// the server if the schema changed).

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const result = spawnSync('prisma generate', { cwd: root, shell: true, encoding: 'utf8' })
const output = `${result.stdout || ''}${result.stderr || ''}`

if (result.status === 0) {
    process.exit(0)
}
if (output.includes('EPERM') && fs.existsSync(path.join(root, 'generated', 'prisma', 'index.js'))) {
    console.warn('prisma generate skipped: the client is in use by the running server. Stop it and run `pnpm db:generate` if the schema changed.')
    process.exit(0)
}
process.stderr.write(output)
process.exit(result.status || 1)
