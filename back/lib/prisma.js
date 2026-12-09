import './env.js'
import { PrismaClient } from '@prisma/client'

// One shared client for the whole process (uses DATABASE_URL, the pooled Neon connection).
const prisma = new PrismaClient()

export default prisma
