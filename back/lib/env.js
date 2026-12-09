// Loads the single project-wide .env from the repository root.
// Import this module before anything that reads process.env.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '.env')

if (fs.existsSync(envPath)) {
    // Variables already present in the environment are not overridden.
    process.loadEnvFile(envPath)
}

export const PORT = Number(process.env.PORT) || 4002
export const JWT_SECRET = process.env.JWT_SECRET || '/22Zi1W7aQTWCbadcasz1FQ4Hq5lHF1d0rRII9mMs2o='
export const IS_PRODUCTION = process.env.NODE_ENV === 'production'
