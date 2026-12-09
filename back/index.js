import { PORT, IS_PRODUCTION } from './lib/env.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express';
import multer from 'multer'
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import apiRoutes from './routes/api.js';
import prisma from './lib/prisma.js'
import { asyncHandler } from './lib/helpers.js'
import { discardFailedUploads } from './lib/uploads.js'
import cors from 'cors'
import cookieParser from 'cookie-parser';

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const app = express();

app.use(express.json()) // for parsing application/json
app.use(express.urlencoded({ extended: true })) // for parsing application/x-www-form

app.use(cors({
  credentials:true,
  origin:["http://localhost:5173", "http://localhost:5174"]
}))
app.use(cookieParser())
app.set('views', path.join(ROOT, 'views'))
app.set('view engine', 'ejs')
app.use(express.static(path.join(ROOT, 'public')))


// Swagger set up
const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'Social Network API',
      version: '1.0.0',
      description: 'Social Network API for JavaScript EPIC!',
    },
  },
  apis: [path.join(ROOT, 'routes', '*.js').replace(/\\/g, '/')],
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api', swaggerUi.serve, swaggerUi.setup(swaggerDocs));


// Basic route
app.get('/', (req, res) => {
  res.redirect("/api")
});


// Read-only table browser for development. To edit data use `pnpm db:studio`.
const DB_TABLES = ['users', 'session', 'posts', 'comments', 'likes', 'follows', 'requests', 'blocks', 'notifications', 'reposts', 'reports', 'stories', 'messages']

if (!IS_PRODUCTION) {
  app.get('/db/:table?', asyncHandler(async (req, res) => {
    const { table } = req.params
    let columns = []
    let data = []

    if (table) {
      // The table name goes into raw SQL, so it must be one of the known tables.
      if (!DB_TABLES.includes(table)) {
        return res.status(404).send('Unknown table')
      }
      data = await prisma.$queryRawUnsafe(`SELECT * FROM "${table}" ORDER BY 1 LIMIT 500`)
      const info = await prisma.$queryRaw`
        SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ${table}
        ORDER BY ordinal_position`
      columns = info.map(row => row.column_name).filter(column => column !== 'password')
    }
    res.render('db', { tables: DB_TABLES, columns, data, table })
  }))
}


// Routes

// A rejected upload leaves no file behind
app.use(discardFailedUploads)
app.use('/', apiRoutes);

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Not found' })
})

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'The picture is too large (8 MB maximum).'
      : err.code === 'LIMIT_UNEXPECTED_FILE' && err.field === 'photos' ? 'A post can have at most 10 photos.'
      : 'The upload failed: ' + err.message
    return res.status(400).json({ status: 'error', message })
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ status: 'error', message: err.message })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', message: 'Invalid JSON body' })
  }

  console.error('Error occurred:', err);
  res.status(500).json({ status: 'error', message: 'Internal Server Error' });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

export default app;
