// Loads the project-wide .env before the tests start (Jest gives each test file
// its own copy of process.env, taken from the real one at that moment).
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export default async () => {
    process.loadEnvFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env'))
}
