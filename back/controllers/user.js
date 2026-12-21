import bcrypt from 'bcrypt'
import prisma from '../lib/prisma.js'
import { removeUnusedUploads } from '../lib/uploads.js'
import { startSession } from '../lib/middleware.js'
import { publicUser, toId, extractHashtags, postInclude, shapePost, visiblePostsWhere, getBlockedIds } from '../lib/helpers.js'

const text = value => (typeof value === 'string' ? value.trim() : '')
const contains = value => ({ contains: value, mode: 'insensitive' })

/** People younger than this cannot create an account. */
const MIN_SIGNUP_AGE = 18

/** A real calendar date sent as YYYY-MM-DD (midnight UTC), or null. */
const parseBirthDate = value => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value))
    if (!match) return null
    const [year, month, day] = match.slice(1).map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    // Date rolls 2001-02-30 over to March: refuse such dates instead
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null
}

/** Full years between the birth date and today. */
const ageOn = (birthDate, today = new Date()) => {
    const hadBirthdayThisYear =
        today.getUTCMonth() > birthDate.getUTCMonth() ||
        (today.getUTCMonth() === birthDate.getUTCMonth() && today.getUTCDate() >= birthDate.getUTCDate())
    return today.getUTCFullYear() - birthDate.getUTCFullYear() - (hadBirthdayThisYear ? 0 : 1)
}

/** Users matching the search text, with the viewer's relation to each of them. */
const findMatchingUsers = async (searchText, viewer) => {
    const query = text(searchText)
    if (!query) return []

    const blockedIds = await getBlockedIds(viewer.id)
    const users = await prisma.user.findMany({
        where: {
            id: { notIn: [viewer.id, ...blockedIds] },
            OR: [{ name: contains(query) }, { surname: contains(query) }, { login: contains(query) }],
        },
        select: publicUser,
        orderBy: { id: 'asc' },
        take: 20,
    })
    return withRelation(users, viewer)
}

/** Adds the viewer's relation to each user: isYouFollowing, isFollowingYou, requested. */
const withRelation = async (users, viewer) => {
    if (!users.length) return []

    const requests = await prisma.request.findMany({
        where: { userId: viewer.id, requests: { in: users.map(user => user.id) } },
        select: { requests: true },
    })
    const followingIds = new Set(viewer.following.map(user => user.id))
    const followerIds = new Set(viewer.followers.map(user => user.id))
    const requestedIds = new Set(requests.map(request => request.requests))

    return users.map(user => ({
        ...user,
        isYouFollowing: followingIds.has(user.id),
        isFollowingYou: followerIds.has(user.id),
        requested: requestedIds.has(user.id),
    }))
}

const findMatchingPosts = async (searchText, viewer) => {
    const query = text(searchText)
    if (!query) return []

    const posts = await prisma.post.findMany({
        where: { AND: [await visiblePostsWhere(viewer), { title: contains(query) }] },
        include: postInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 20,
    })
    return posts.map(post => shapePost(post, viewer.id))
}

const findMatchingHashtags = async (searchText, viewer) => {
    const query = text(searchText).replace(/^#/, '').toLowerCase()
    if (!query) return []

    const posts = await prisma.post.findMany({
        where: { AND: [await visiblePostsWhere(viewer), { title: contains('#') }] },
        select: { title: true },
    })
    const counts = new Map()
    posts.forEach(post => {
        new Set(extractHashtags(post.title).map(tag => tag.toLowerCase())).forEach(tag => {
            if (tag.slice(1).includes(query)) counts.set(tag, (counts.get(tag) || 0) + 1)
        })
    })

    return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag]) => tag)
}

/** Profile of another user as the viewer is allowed to see it. */
const buildAccount = async (target, viewer) => {
    const [following, requested, blocks] = await Promise.all([
        prisma.follow.findFirst({ where: { userId: viewer.id, follows: target.id } }),
        prisma.request.findFirst({ where: { userId: viewer.id, requests: target.id } }),
        prisma.block.findMany({
            where: {
                OR: [
                    { user: viewer.id, blocked: target.id },
                    { user: target.id, blocked: viewer.id },
                ],
            },
        }),
    ])
    const didIBlock = blocks.some(block => block.user === viewer.id)
    const blockedMe = blocks.some(block => block.user === target.id)

    const connection = {
        following: Boolean(following),
        followsMe: viewer.followers.some(user => user.id === target.id),
        requested: Boolean(requested),
        blockedMe,
        didIBlock,
    }

    const account = {
        id: target.id,
        name: target.name,
        surname: target.surname,
        isPrivate: target.isPrivate,
        picture: target.picture,
        cover: target.cover,
        available: true,
        connection,
        followers: [],
        following: [],
        posts: [],
    }

    if (blockedMe || didIBlock) {
        return { ...account, picture: blockedMe ? null : target.picture, cover: null, available: false }
    }

    if (!target.isPrivate || connection.following) {
        const [followers, followings, posts] = await Promise.all([
            prisma.follow.findMany({ where: { follows: target.id }, select: { follower: { select: publicUser } }, orderBy: { id: 'desc' } }),
            prisma.follow.findMany({ where: { userId: target.id }, select: { target: { select: publicUser } }, orderBy: { id: 'desc' } }),
            prisma.post.findMany({ where: { userId: target.id }, include: postInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
        ])
        account.followers = followers.map(row => row.follower).filter(Boolean)
        account.following = followings.map(row => row.target).filter(Boolean)
        account.posts = posts.map(post => shapePost(post, viewer.id))
    }

    return account
}

class UserController {
    async signupHandler(req, res) {
        const name = text(req.body?.name)
        const surname = text(req.body?.surname)
        const login = text(req.body?.login)
        const password = typeof req.body?.password === 'string' ? req.body.password : ''
        const birthDate = parseBirthDate(req.body?.birthDate)
        const age = birthDate ? ageOn(birthDate) : null

        let error = ''
        if (!name || !surname || !login || !password.trim() || !text(req.body?.birthDate)) {
            error = 'Please fill all the fields'
        } else if (age === null || birthDate > new Date() || age > 120) {
            error = 'Please enter a valid date of birth'
        } else if (age < MIN_SIGNUP_AGE) {
            error = `You must be at least ${MIN_SIGNUP_AGE} years old to sign up`
        } else if (password.length < 6) {
            error = 'Please choose longer password'
        } else if (await prisma.user.findFirst({ where: { login } })) {
            error = 'Login is busy'
        }
        if (error) {
            return res.status(400).send({ status: 'error', message: error })
        }

        const user = await prisma.user.create({
            data: { name, surname, login, birthDate, password: await bcrypt.hash(password, 10) },
        })
        startSession(res, user)
        return res.send({ status: 'ok' })
    }

    async loginHandler(req, res) {
        const login = text(req.body?.login)
        const password = typeof req.body?.password === 'string' ? req.body.password : ''

        if (!login || !password.trim()) {
            return res.status(404).send({ status: 'error', message: 'please fill all the fields' })
        }

        const found = await prisma.user.findFirst({ where: { login } })
        if (!found) {
            return res.status(404).send({ status: 'error', message: 'Wrong user credentials: login' })
        }
        if (!(await bcrypt.compare(password, found.password || ''))) {
            return res.status(404).send({ status: 'error', message: 'Wrong user credentials: password' })
        }

        startSession(res, found)
        return res.send({ status: 'ok' })
    }

    async authHandler(req, res) {
        res.send({ status: 'ok', payload: req.user })
    }

    async logoutHandler(req, res) {
        res.clearCookie('token')
        return res.send({ status: 'ok', payload: null })
    }

    async passwordUpdate(req, res) {
        const { oldPassword, newPassword } = req.body || {}

        if (!oldPassword || !newPassword) {
            return res.status(400).json({ status: 'error', message: 'Missing fields: oldPassword and newPassword are required.' })
        }
        if (typeof newPassword !== 'string' || newPassword.length < 8) {
            return res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters.' })
        }

        const user = await prisma.user.findUnique({ where: { id: req.user.id } })
        if (!(await bcrypt.compare(String(oldPassword), user.password || ''))) {
            return res.status(401).json({ status: 'error', message: 'Old password is incorrect.' })
        }
        if (await bcrypt.compare(newPassword, user.password || '')) {
            return res.status(400).json({ status: 'error', message: 'New password must be different from the old password.' })
        }

        await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(newPassword, 12) } })
        return res.status(200).json({ status: 'success', message: 'Password updated successfully.' })
    }

    async loginUpdate(req, res) {
        const newLogin = text(req.body?.newLogin)
        const password = req.body?.password

        if (!newLogin || !password) {
            return res.status(400).json({ status: 'error', message: 'Missing fields: newLogin and password are required.' })
        }

        const user = await prisma.user.findUnique({ where: { id: req.user.id } })
        if (!(await bcrypt.compare(String(password), user.password || ''))) {
            return res.status(401).json({ status: 'error', message: 'Password is incorrect.' })
        }
        if (await prisma.user.findFirst({ where: { login: newLogin } })) {
            return res.status(409).json({ status: 'error', message: 'Login is already taken.' })
        }

        await prisma.user.update({ where: { id: user.id }, data: { login: newLogin } })
        return res.status(200).json({ status: 'success', message: 'Login updated successfully.' })
    }

    async profilePictureHandler(req, res) {
        if (!req.file) {
            return res.status(400).json({ status: 'error', message: 'Please choose a picture.' })
        }
        const source = '/images/' + req.file.filename
        await prisma.user.update({ where: { id: req.user.id }, data: { picture: source } })
        // The previous picture is not needed any more
        await removeUnusedUploads([req.user.picture])
        res.send({ status: 'ok', message: 'picture uploaded successfully', payload: source })
    }

    async coverPictureHandler(req, res) {
        if (!req.file) {
            return res.status(400).json({ status: 'error', message: 'Please choose a picture.' })
        }
        const source = '/images/' + req.file.filename
        await prisma.user.update({ where: { id: req.user.id }, data: { cover: source } })
        await removeUnusedUploads([req.user.cover])
        res.send({ status: 'ok', message: 'cover uploaded successfully', payload: source })
    }

    async searchUsers(req, res) {
        res.send({ status: 'ok', payload: await findMatchingUsers(req.params.text, req.user) })
    }

    async searchAll(req, res) {
        const { type } = req.query // 'users', 'posts', 'hashtags', or 'all'
        const wants = kind => !type || type === 'all' || type === kind

        const [users, posts, hashtags] = await Promise.all([
            wants('users') ? findMatchingUsers(req.params.text, req.user) : [],
            wants('posts') ? findMatchingPosts(req.params.text, req.user) : [],
            wants('hashtags') ? findMatchingHashtags(req.params.text, req.user) : [],
        ])

        res.send({ status: 'ok', payload: { users, posts, hashtags } })
    }

    /** What the search page shows before a query: people to follow, popular hashtags, photos to explore. */
    async discover(req, res) {
        const viewer = req.user
        const blockedIds = await getBlockedIds(viewer.id)
        const followingIds = viewer.following.map(user => user.id)
        const dayAgo = Math.floor(Date.now() / 1000) - 30 * 24 * 3600

        const [candidates, photoPosts, recentPosts] = await Promise.all([
            prisma.user.findMany({
                where: { id: { notIn: [viewer.id, ...blockedIds, ...followingIds] } },
                select: {
                    ...publicUser,
                    _count: { select: { followers: true, posts: true } },
                    // Followers of this person that the viewer follows: "followed by ..."
                    followers: {
                        where: { userId: { in: followingIds } },
                        select: { follower: { select: publicUser } },
                        take: 30,
                    },
                },
                take: 60,
            }),
            prisma.post.findMany({
                where: { AND: [await visiblePostsWhere(viewer), { picture: { not: null }, userId: { not: viewer.id } }] },
                select: {
                    id: true, title: true, picture: true, createdAt: true,
                    author: { select: publicUser },
                    _count: { select: { likes: true, comments: true } },
                },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: 80,
            }),
            prisma.post.findMany({
                where: { AND: [await visiblePostsWhere(viewer), { title: { contains: '#' } }] },
                select: { title: true, createdAt: true },
                orderBy: { id: 'desc' },
                take: 400,
            }),
        ])

        const followerIds = new Set(viewer.followers.map(user => user.id))
        const ranked = candidates
            .map(({ _count, followers, ...user }) => ({
                ...user,
                followersCount: _count.followers,
                postsCount: _count.posts,
                mutualCount: followers.length,
                mutuals: followers.slice(0, 3).map(row => row.follower).filter(Boolean),
                followsYou: followerIds.has(user.id),
            }))
            .sort((a, b) => b.mutualCount - a.mutualCount || Number(b.followsYou) - Number(a.followsYou) || b.followersCount - a.followersCount)
            .slice(0, 12)
        const people = (await withRelation(ranked, viewer))

        // Photos: the most liked ones first, but only from the latest posts
        const posts = photoPosts
            .map(({ _count, ...post }) => ({ ...post, likesCount: _count.likes, commentsCount: _count.comments }))
            .sort((a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2))
            .slice(0, 18)

        const tagCounts = new Map()
        for (const post of recentPosts) {
            if (post.createdAt && post.createdAt < dayAgo) continue
            for (const tag of new Set(extractHashtags(post.title).map(t => t.toLowerCase()))) {
                tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
            }
        }
        const hashtags = [...tagCounts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12)
            .map(([tag, count]) => ({ tag, count }))

        res.send({ status: 'ok', payload: { people, posts, hashtags } })
    }

    async getAccount(req, res) {
        const id = toId(req.params.id)
        if (id === req.user.id) {
            return res.send({ status: 'error', message: 'you cannot observe your own account' })
        }

        const target = id && (await prisma.user.findUnique({ where: { id } }))
        if (!target) {
            return res.send({ status: 'ok', payload: null })
        }

        return res.send({ status: 'ok', payload: await buildAccount(target, req.user) })
    }

    async changeStatus(req, res) {
        const next = req.user.isPrivate ? 0 : 1
        await prisma.user.update({ where: { id: req.user.id }, data: { isPrivate: next } })
        return res.send({ status: 'ok', payload: next })
    }

    /** Turns read receipts on or off and answers with the new value (1 or 0). */
    async toggleReadReceipts(req, res) {
        const next = req.user.readReceipts ? 0 : 1
        await prisma.user.update({ where: { id: req.user.id }, data: { readReceipts: next } })
        return res.send({ status: 'ok', payload: next })
    }

    async follow(req, res) {
        const id = toId(req.params.id)
        const me = req.user.id
        if (id === me) {
            return res.status(400).send({ status: 'error', message: 'you can not follow yourself' })
        }

        const them = id && (await prisma.user.findUnique({ where: { id } }))
        if (!them) {
            return res.status(404).send({ status: 'error', message: 'no such user' })
        }

        const existing = await prisma.follow.findFirst({ where: { userId: me, follows: id } })
        if (existing) {
            await prisma.follow.deleteMany({ where: { userId: me, follows: id } })
            await prisma.notification.deleteMany({ where: { userId: id, fromUserId: me, type: 'follow' } })
            return res.send({ status: 'ok', message: 'unfollowed' })
        }

        const blocked = await prisma.block.findFirst({
            where: { OR: [{ user: me, blocked: id }, { user: id, blocked: me }] },
        })
        if (blocked) {
            return res.status(403).send({ status: 'error', message: 'you can not follow this account' })
        }

        if (them.isPrivate) {
            const already = await prisma.request.findFirst({ where: { userId: me, requests: id } })
            if (already) {
                await prisma.request.deleteMany({ where: { userId: me, requests: id } })
                return res.send({ status: 'ok', message: 'cancelled' })
            }
            await prisma.request.create({ data: { userId: me, requests: id } })
            return res.send({ status: 'ok', message: 'requested' })
        }

        await prisma.follow.create({ data: { userId: me, follows: id } })
        await prisma.notification.create({ data: { userId: id, fromUserId: me, type: 'follow' } })
        return res.send({ status: 'ok', message: 'following' })
    }

    async accept(req, res) {
        const id = toId(req.params.id)
        const me = req.user.id

        const found = id && (await prisma.request.findUnique({ where: { id } }))
        if (!found) {
            return res.send({ status: 'error', message: 'no such request' })
        }
        if (found.requests !== me) {
            return res.send({ status: 'error', message: 'you do not have a right to accept this request' })
        }

        const already = await prisma.follow.findFirst({ where: { userId: found.userId, follows: me } })
        if (!already) {
            await prisma.follow.create({ data: { userId: found.userId, follows: me } })
            await prisma.notification.create({ data: { userId: me, fromUserId: found.userId, type: 'follow' } })
        }
        await prisma.request.delete({ where: { id } })
        return res.send({ status: 'ok', message: 'accepted' })
    }

    async decline(req, res) {
        const id = toId(req.params.id)

        const found = id && (await prisma.request.findUnique({ where: { id } }))
        if (!found) {
            return res.send({ status: 'error', message: 'no such request' })
        }
        if (found.requests !== req.user.id) {
            return res.send({ status: 'error', message: 'you do not have a right to decline this request' })
        }

        await prisma.request.delete({ where: { id } })
        return res.send({ status: 'ok', message: 'declined' })
    }

    async getRequests(req, res) {
        const requests = await prisma.request.findMany({
            where: { requests: req.user.id },
            include: { requester: { select: publicUser } },
            orderBy: { id: 'desc' },
        })
        const payload = requests
            .filter(request => request.requester)
            .map(request => ({ id: request.id, user: request.requester }))

        return res.send({ status: 'ok', payload })
    }

    async getFollowers(req, res) {
        return res.send({ status: 'ok', payload: await withRelation(req.user.followers, req.user) })
    }

    async getFollowings(req, res) {
        return res.send({ status: 'ok', payload: await withRelation(req.user.following, req.user) })
    }

    async block(req, res) {
        const me = req.user.id
        const id = toId(req.params.id)
        if (id === me) {
            return res.status(400).send({ status: 'error', message: 'you cannot block yourself' })
        }

        const them = id && (await prisma.user.findUnique({ where: { id } }))
        if (!them) {
            return res.status(404).send({ status: 'error', message: 'no such user' })
        }

        const found = await prisma.block.findFirst({ where: { user: me, blocked: id } })
        if (found) {
            await prisma.block.deleteMany({ where: { user: me, blocked: id } })
            return res.send({ status: 'ok', message: 'unblocked', payload: await buildAccount(them, req.user) })
        }

        // Blocking also cuts every existing connection between the two accounts.
        await prisma.$transaction([
            prisma.block.create({ data: { user: me, blocked: id } }),
            prisma.follow.deleteMany({ where: { OR: [{ userId: me, follows: id }, { userId: id, follows: me }] } }),
            prisma.request.deleteMany({ where: { OR: [{ userId: me, requests: id }, { userId: id, requests: me }] } }),
        ])
        return res.send({ status: 'ok', message: 'blocked' })
    }

    async report(req, res) {
        const me = req.user.id
        const id = toId(req.params.id)
        if (id === me) {
            return res.status(400).send({ status: 'error', message: 'you cannot report yourself' })
        }

        const them = id && (await prisma.user.findUnique({ where: { id } }))
        if (!them) {
            return res.status(404).send({ status: 'error', message: 'no such user' })
        }

        const existing = await prisma.report.findFirst({ where: { reporterId: me, reportedUserId: id } })
        if (existing) {
            return res.send({ status: 'error', message: 'you have already reported this user' })
        }

        await prisma.report.create({
            data: { reporterId: me, reportedUserId: id, reason: text(req.body?.reason) || 'No reason provided' },
        })
        return res.send({ status: 'ok', message: 'user reported' })
    }

    async getBlocked(req, res) {
        const blocks = await prisma.block.findMany({
            where: { user: req.user.id },
            include: { target: { select: publicUser } },
            orderBy: { id: 'desc' },
        })
        return res.send({ status: 'ok', payload: blocks.map(block => block.target).filter(Boolean) })
    }
}

export default new UserController()
