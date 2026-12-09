// Uploaded pictures live in public/images and are referenced from the database
// as "/images/<file>". These helpers remove files nothing points to any more.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import prisma from './prisma.js'

export const IMAGES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images')

const fileOf = picture =>
    typeof picture === 'string' && picture.startsWith('/images/') ? path.join(IMAGES_DIR, path.basename(picture)) : null

/** Is the picture still used by a user, post, post photo, story or message? */
const isUsed = async picture => {
    const counts = await Promise.all([
        prisma.user.count({ where: { OR: [{ picture }, { cover: picture }] } }),
        prisma.post.count({ where: { picture } }),
        prisma.postImage.count({ where: { picture } }),
        prisma.story.count({ where: { picture } }),
        prisma.message.count({ where: { picture } }),
    ])
    return counts.some(Boolean)
}

/** Deletes the files of these pictures that no row uses any more. Never throws. */
export const removeUnusedUploads = async pictures => {
    for (const picture of new Set(pictures.filter(fileOf))) {
        try {
            if (!(await isUsed(picture))) fs.rmSync(fileOf(picture), { force: true })
        } catch (err) {
            console.warn('Could not remove the upload', picture, err.message)
        }
    }
}

/** Paths of the files multer stored for this request. */
const uploadedFiles = req => [
    ...(req.file ? [req.file] : []),
    ...(Array.isArray(req.files) ? req.files : Object.values(req.files || {}).flat()),
]

/**
 * Express middleware: when a request with uploads ends with an error status
 * (validation failed, not allowed, server error), its files are deleted, as no
 * row was created for them.
 */
export const discardFailedUploads = (req, res, next) => {
    res.on('finish', () => {
        if (res.statusCode < 400) return
        uploadedFiles(req).forEach(file => fs.rm(file.path, { force: true }, () => {}))
    })
    next()
}
