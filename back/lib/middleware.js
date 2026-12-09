import jwt from 'jsonwebtoken'
import prisma from './prisma.js'
import { JWT_SECRET, IS_PRODUCTION } from './env.js'
import { publicUser, toId } from './helpers.js'

const SESSION_SECONDS = 7 * 24 * 60 * 60

/** Signs the auth token and stores it in the `token` cookie. */
export function startSession(res, user) {
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: SESSION_SECONDS })
    res.cookie('token', token, {
        maxAge: SESSION_SECONDS * 1000,
        httpOnly: true,
        sameSite: 'lax',
        secure: IS_PRODUCTION,
    })
}

/** Requires a valid token and loads `req.user` (with `followers` and `following`). */
export async function authMiddleware(req, res, next) {
    try {
        const token = req.cookies.token
        if (!token) {
            return res.status(403).send({ status: 'error', message: 'please login in order to continue', user: null })
        }

        let decoded
        try {
            decoded = jwt.verify(token, JWT_SECRET)
        } catch {
            return res.status(403).json({ status: 'error', message: 'Invalid or expired token' })
        }

        const found = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                ...publicUser,
                login: true, // own login only; never included for other users
                readReceipts: true, // own setting only
                followers: { select: { follower: { select: publicUser } }, orderBy: { id: 'desc' } },
                following: { select: { target: { select: publicUser } }, orderBy: { id: 'desc' } },
            },
        })
        if (!found) {
            res.clearCookie('token')
            return res.status(403).json({ status: 'error', message: 'Invalid or expired token' })
        }

        req.user = {
            ...found,
            followers: found.followers.map(row => row.follower).filter(Boolean),
            following: found.following.map(row => row.target).filter(Boolean),
        }
        next()
    } catch (err) {
        next(err)
    }
}

/**
 * Guards a single post (`:id`): it must exist, and when its author is private
 * the viewer has to be the author or one of their followers.
 */
export async function privateProfile(req, res, next) {
    try {
        const id = toId(req.params.id)
        const post = id && (await prisma.post.findUnique({ where: { id }, include: { author: true } }))
        if (!post) {
            return res.send({ status: 'error', message: 'no such post' })
        }

        const author = post.author
        if (author && author.id !== req.user.id) {
            const block = await prisma.block.findFirst({
                where: {
                    OR: [
                        { user: author.id, blocked: req.user.id },
                        { user: req.user.id, blocked: author.id },
                    ],
                },
            })
            if (block) {
                return res.send({ status: 'error', message: 'this post is not available' })
            }

            if (author.isPrivate && !req.user.following.some(user => user.id === author.id)) {
                return res.send({ status: 'error', message: 'you do not have a right to react this post' })
            }
        }

        req.post = post
        next()
    } catch (err) {
        next(err)
    }
}
