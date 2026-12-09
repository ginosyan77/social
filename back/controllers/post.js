import prisma from '../lib/prisma.js'
import { publicUser, toId, nowSeconds, extractHashtags, postInclude, shapePost, shapeComment, visiblePostsWhere, getBlockedIds } from '../lib/helpers.js'

const STORY_LIFETIME_SECONDS = 24 * 60 * 60
const newestFirst = [{ createdAt: 'desc' }, { id: 'desc' }]

const loadPost = async (id, viewerId) => {
    const post = await prisma.post.findUnique({ where: { id }, include: postInclude })
    return post ? shapePost(post, viewerId) : null
}

class PostController {
    async addHandler(req, res) {
        const title = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
        const picture = req.file ? '/images/' + req.file.filename : null

        if (!title && !picture) {
            return res.status(400).send({ status: 'error', message: 'Write something or add a photo.' })
        }

        const created = await prisma.post.create({ data: { title, picture, userId: req.user.id } })
        res.send({ status: 'ok', message: 'post created successfully', payload: await loadPost(created.id, req.user.id) })
    }

    async getAll(req, res) {
        const posts = await prisma.post.findMany({
            where: { userId: req.user.id },
            include: postInclude,
            orderBy: newestFirst,
        })
        return res.send({ status: 'ok', payload: posts.map(post => shapePost(post, req.user.id)) })
    }

    async handleDelete(req, res) {
        const id = toId(req.params.id)
        const post = id && (await prisma.post.findUnique({ where: { id } }))
        if (!post) {
            return res.send({ status: 'error', message: 'no such post' })
        }
        if (post.userId !== req.user.id) {
            return res.send({ status: 'error', message: 'you do not have rights to delete this post' })
        }

        await prisma.post.delete({ where: { id } })
        return res.send({ status: 'ok', payload: id })
    }

    async handleUpdate(req, res) {
        const id = toId(req.params.id)
        const title = typeof req.body?.title === 'string' ? req.body.title.trim() : null

        const post = id && (await prisma.post.findUnique({ where: { id } }))
        if (!post) {
            return res.send({ status: 'error', message: 'no such post' })
        }
        if (post.userId !== req.user.id) {
            return res.send({ status: 'error', message: 'you do not have rights to edit this post' })
        }
        if (title === null || (!title && !post.picture)) {
            return res.status(400).send({ status: 'error', message: 'The post text cannot be empty.' })
        }

        await prisma.post.update({ where: { id }, data: { title } })
        return res.send({ status: 'ok', payload: await loadPost(id, req.user.id) })
    }

    async reactPost(req, res) {
        const post = req.post
        const me = req.user.id
        const where = { postId: post.id, userId: me }

        const found = await prisma.like.findFirst({ where })
        if (found) {
            await prisma.like.deleteMany({ where })
            await prisma.notification.deleteMany({ where: { userId: post.userId, fromUserId: me, type: 'like', postId: post.id } })
            return res.send({ status: 'ok', payload: 'unliked' })
        }

        await prisma.like.create({ data: where })
        if (post.userId !== me) {
            await prisma.notification.create({ data: { userId: post.userId, fromUserId: me, type: 'like', postId: post.id } })
        }
        return res.send({ status: 'ok', payload: 'liked' })
    }

    async addComment(req, res) {
        const post = req.post
        const me = req.user.id
        const content = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
        if (!content) {
            return res.status(400).send({ status: 'error', message: 'The comment cannot be empty.' })
        }

        const comment = await prisma.comment.create({
            data: { content, userId: me, postId: post.id },
            include: { author: { select: publicUser } },
        })
        if (post.userId !== me) {
            await prisma.notification.create({ data: { userId: post.userId, fromUserId: me, type: 'comment', postId: post.id } })
        }

        return res.send({ status: 'ok', payload: { ...shapeComment(comment), userId: me } })
    }

    async handleDeleteComment(req, res) {
        const id = toId(req.params.id)
        const comment = id && (await prisma.comment.findUnique({ where: { id }, include: { post: true } }))

        // The author of the comment and the owner of the post may delete it.
        if (comment && (comment.userId === req.user.id || comment.post?.userId === req.user.id)) {
            await prisma.comment.delete({ where: { id } })
            // Drop the notification that this comment produced.
            const notification = await prisma.notification.findFirst({
                where: { userId: comment.post?.userId, fromUserId: comment.userId, type: 'comment', postId: comment.postId },
                orderBy: { id: 'desc' },
            })
            if (notification) await prisma.notification.delete({ where: { id: notification.id } })
            return res.send({ status: 'ok', payload: id })
        }
        return res.send({ status: 'error', message: 'you do not have access' })
    }

    async getPost(req, res) {
        return res.send({ status: 'ok', payload: await loadPost(req.post.id, req.user.id) })
    }

    async getByHash(req, res) {
        const tag = '#' + String(req.params.hash || '').replace(/^#/, '').toLowerCase()

        const posts = await prisma.post.findMany({
            where: { AND: [await visiblePostsWhere(req.user), { title: { contains: tag, mode: 'insensitive' } }] },
            include: postInclude,
            orderBy: newestFirst,
        })
        // `contains` also matches longer tags (#art inside #artist), so compare whole tags.
        const payload = posts
            .filter(post => extractHashtags(post.title).some(found => found.toLowerCase() === tag))
            .map(post => shapePost(post, req.user.id))

        return res.send({ status: 'ok', payload })
    }

    async getFeed(req, res) {
        const me = req.user.id
        const blockedIds = await getBlockedIds(me)
        const authorIds = [me, ...req.user.following.map(user => user.id)].filter(id => !blockedIds.includes(id))

        const posts = await prisma.post.findMany({
            where: { userId: { in: authorIds } },
            include: postInclude,
            orderBy: newestFirst,
            take: 100,
        })
        return res.send({ status: 'ok', payload: posts.map(post => shapePost(post, me)) })
    }

    async repost(req, res) {
        const id = toId(req.params.id)
        const me = req.user.id
        const post = id && (await prisma.post.findUnique({ where: { id } }))
        if (!post) {
            return res.send({ status: 'error', message: 'post not found' })
        }

        const where = { userId: me, postId: id }
        const existing = await prisma.repost.findFirst({ where })
        if (existing) {
            await prisma.repost.deleteMany({ where })
            await prisma.notification.deleteMany({ where: { userId: post.userId, fromUserId: me, type: 'repost', postId: id } })
            return res.send({ status: 'ok', payload: 'unreposted' })
        }

        await prisma.repost.create({ data: where })
        if (post.userId !== me) {
            await prisma.notification.create({ data: { userId: post.userId, fromUserId: me, type: 'repost', postId: id } })
        }
        return res.send({ status: 'ok', payload: 'reposted' })
    }

    async getTrending(req, res) {
        const posts = await prisma.post.findMany({
            where: await visiblePostsWhere(req.user),
            include: postInclude,
        })

        // Trending score: likes + comments + reposts, weighted.
        const scored = posts
            .map(post => {
                const shaped = shapePost(post, req.user.id)
                return { ...shaped, score: shaped.likesCount * 2 + shaped.commentsCount * 3 + shaped.repostsCount * 4 }
            })
            .sort((a, b) => b.score - a.score || b.id - a.id)

        const hashtagCounts = new Map()
        posts.forEach(post => {
            new Set(extractHashtags(post.title).map(tag => tag.toLowerCase())).forEach(tag => {
                hashtagCounts.set(tag, (hashtagCounts.get(tag) || 0) + 1)
            })
        })
        const hashtags = [...hashtagCounts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([tag]) => tag)

        return res.send({ status: 'ok', payload: { posts: scored.slice(0, 10), hashtags } })
    }

    async addStory(req, res) {
        if (!req.file) {
            return res.status(400).send({ status: 'error', message: 'Please choose a picture for the story.' })
        }

        const now = nowSeconds()
        const story = await prisma.story.create({
            data: {
                userId: req.user.id,
                picture: '/images/' + req.file.filename,
                createdAt: now,
                expiresAt: now + STORY_LIFETIME_SECONDS,
            },
            include: { author: { select: publicUser } },
        })

        const { author, ...rest } = story
        return res.send({ status: 'ok', payload: { ...rest, user: author, isExpired: false } })
    }

    async getStories(req, res) {
        const me = req.user.id
        const blockedIds = await getBlockedIds(me)
        // Own stories first, then the people the user follows.
        const authorIds = [me, ...req.user.following.map(user => user.id)].filter(id => !blockedIds.includes(id))

        const stories = await prisma.story.findMany({
            where: { userId: { in: authorIds }, expiresAt: { gt: nowSeconds() } },
            include: { author: { select: publicUser } },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })

        const groups = new Map()
        stories.forEach(({ author, ...story }) => {
            if (!author) return
            if (!groups.has(author.id)) groups.set(author.id, { user: author, stories: [] })
            groups.get(author.id).stories.push({ ...story, user: author, isExpired: false })
        })
        const payload = authorIds.map(id => groups.get(id)).filter(Boolean)

        return res.send({ status: 'ok', payload })
    }
}

export default new PostController()
