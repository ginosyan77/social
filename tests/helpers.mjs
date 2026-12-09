// Shared by the API and browser tests.

import '../back/lib/env.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect } from '@jest/globals'
import prisma from '../back/lib/prisma.js'

const here = path.dirname(fileURLToPath(import.meta.url))

export const API = process.env.API_URL || `http://localhost:${process.env.PORT || 4002}`
export const APP = process.env.APP_URL || 'http://localhost:5173'
export const IMAGES_DIR = path.resolve(here, '..', 'back', 'public', 'images')

/** Part of every temporary login, so the accounts of one run can be found and removed. */
export const stamp = Date.now().toString(36)

// 1x1 PNG
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
export const image = (name = 'test.png') => ({ buffer: PNG, type: 'image/png', name })

/** A tiny HTTP client that keeps its own cookie, i.e. one logged-in browser. */
export const client = () => {
    let cookie = ''
    const call = async (method, url, { json, form } = {}) => {
        const headers = cookie ? { cookie } : {}
        let body
        if (json) {
            headers['content-type'] = 'application/json'
            body = JSON.stringify(json)
        } else if (form) {
            body = new FormData()
            for (const [key, entry] of Object.entries(form)) {
                // An array sends the same field several times (several files)
                for (const value of Array.isArray(entry) ? entry : [entry]) {
                    if (value && value.buffer) body.append(key, new Blob([value.buffer], { type: value.type }), value.name)
                    else body.append(key, value)
                }
            }
        }
        const res = await fetch(API + url, { method, headers, body })
        const setCookie = res.headers.getSetCookie?.() || []
        setCookie.forEach(line => {
            if (line.startsWith('token=')) cookie = line.split(';')[0] === 'token=' ? '' : line.split(';')[0]
        })
        let data = null
        try {
            data = await res.json()
        } catch {
            /* not JSON */
        }
        return { status: res.status, data, payload: data?.payload }
    }
    return {
        get: url => call('GET', url),
        post: (url, options) => call('POST', url, options),
        patch: (url, options) => call('PATCH', url, options),
        del: url => call('DELETE', url),
    }
}

/**
 * Named checks inside one test: all of them run, and the test fails at the end
 * with the list of the ones that did not hold.
 */
export const checker = () => {
    const failed = []
    return {
        check: (name, condition, detail = '') => {
            if (!condition) failed.push(detail ? `${name} -> ${detail}` : name)
        },
        done: () => expect(failed).toEqual([]),
    }
}

/** When this run started: test uploads are the files created after it */
const startedAt = Date.now()

/**
 * Deletes the temporary accounts of this run with everything they own, and
 * every picture the run uploaded (the test pixel, saved after the run started,
 * that no row uses), including uploads the server refused or left behind.
 */
export const removeTestAccounts = async () => {
    await prisma.user.deleteMany({ where: { login: { contains: stamp } } })

    const used = new Set(
        (
            await Promise.all([
                prisma.user.findMany({ select: { picture: true, cover: true } }),
                prisma.post.findMany({ where: { picture: { not: null } }, select: { picture: true } }),
                prisma.postImage.findMany({ select: { picture: true } }),
                prisma.story.findMany({ where: { picture: { not: null } }, select: { picture: true } }),
                prisma.message.findMany({ where: { picture: { not: null } }, select: { picture: true } }),
            ])
        )
            .flat()
            .flatMap(row => Object.values(row))
            .filter(Boolean)
            .map(picture => path.basename(picture))
    )
    for (const name of fs.readdirSync(IMAGES_DIR)) {
        const file = path.join(IMAGES_DIR, name)
        const stat = fs.statSync(file)
        if (stat.mtimeMs < startedAt - 1000 || stat.size !== PNG.length || used.has(name)) continue
        if (fs.readFileSync(file).equals(PNG)) fs.rmSync(file, { force: true })
    }
    await prisma.$disconnect()
}
