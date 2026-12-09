import prisma from '../lib/prisma.js'
import { removeUnusedUploads } from '../lib/uploads.js'
import { publicUser, toId, nowSeconds, extractHashtags, postInclude, shapePost, shapeComment, visiblePostsWhere, getBlockedIds, notifyMentions } from '../lib/helpers.js'

const STORY_LIFETIME_SECONDS = 24 * 60 * 60
// How long one story stays on screen in the viewer (seconds)
const STORY_DURATION = { min: 3, max: 30, fallback: 6 }
const newestFirst = [{ createdAt: 'desc' }, { id: 'desc' }]
/** Photos one post may have (shown as a carousel) */
export const MAX_POST_IMAGES = 10
// Feed page size: the client asks for the next page with the last post id it has
const FEED_PAGE = { fallback: 10, max: 50 }

const loadPost = async (id, viewerId) => {
    const post = await prisma.post.findUnique({ where: { id }, include: postInclude })
    return post ? shapePost(post, viewerId) : null
}

class PostController {
    async addHandler(req, res) {
        const title = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
        // `photo` (one file, older clients) and `photos` (several) are both accepted
        const files = [...(req.files?.photo || []), ...(req.files?.photos || [])].slice(0, MAX_POST_IMAGES)
        const pictures = files.map(file => '/images/' + file.filename)

        if (!title && !pictures.length) {
            return res.status(400).send({ status: 'error', message: 'Write something or add a photo.' })
        }

        const created = await prisma.post.create({
            data: {
                title,
                picture: pictures[0] ?? null,
                userId: req.user.id,
                images: { create: pictures.map((picture, position) => ({ picture, position })) },
            },
        })
        await notifyMentions({ text: title, fromUserId: req.user.id, postId: created.id })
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

        const images = await prisma.postImage.findMany({ where: { postId: id }, select: { picture: true } })
        await prisma.post.delete({ where: { id } })
        // The photos go with the post
        await removeUnusedUploads([post.picture, ...images.map(image => image.picture)])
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
        await notifyMentions({ text: title, previousText: post.title, fromUserId: req.user.id, postId: id })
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
        await notifyMentions({ text: content, fromUserId: me, postId: post.id })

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

    /**
     * Newest posts of the user and the people they follow, one page at a time.
     * `?cursor=<id of the last post you have>` gives the next page; `nextCursor` is null on the last one.
     */
    async getFeed(req, res) {
        const me = req.user.id
        const blockedIds = await getBlockedIds(me)
        const authorIds = [me, ...req.user.following.map(user => user.id)].filter(id => !blockedIds.includes(id))

        const requested = Math.round(Number(req.query.limit))
        const limit = Number.isFinite(requested) && requested > 0 ? Math.min(FEED_PAGE.max, requested) : FEED_PAGE.fallback
        const cursor = toId(req.query.cursor)
        const where = { userId: { in: authorIds } }

        // A cursor that is not in this feed (deleted post, unfollowed author) restarts from the top
        const usable = cursor && (await prisma.post.count({ where: { ...where, id: cursor } }))
        const posts = await prisma.post.findMany({
            where,
            include: postInclude,
            orderBy: newestFirst,
            take: limit + 1,
            ...(usable ? { cursor: { id: cursor }, skip: 1 } : {}),
        })
        const page = posts.slice(0, limit)
        const nextCursor = posts.length > limit ? page[page.length - 1].id : null
        return res.send({ status: 'ok', payload: page.map(post => shapePost(post, me)), nextCursor })
    }

    /** Saves a post for later, or removes it from the saved ones (toggle). */
    async toggleBookmark(req, res) {
        const where = { userId: req.user.id, postId: req.post.id }
        const existing = await prisma.bookmark.findUnique({ where: { userId_postId: where } })
        if (existing) {
            await prisma.bookmark.delete({ where: { id: existing.id } })
            return res.send({ status: 'ok', payload: 'unsaved' })
        }
        await prisma.bookmark.create({ data: where })
        return res.send({ status: 'ok', payload: 'saved' })
    }

    /** Posts the user saved, most recently saved first (ones they can no longer see are left out). */
    async getBookmarks(req, res) {
        const visible = await visiblePostsWhere(req.user)
        const bookmarks = await prisma.bookmark.findMany({
            where: { userId: req.user.id, post: visible },
            include: { post: { include: postInclude } },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        })
        return res.send({ status: 'ok', payload: bookmarks.map(bookmark => shapePost(bookmark.post, req.user.id)) })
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

        const requested = Math.round(Number(req.body?.duration))
        const duration = Number.isFinite(requested) && requested > 0
            ? Math.min(STORY_DURATION.max, Math.max(STORY_DURATION.min, requested))
            : STORY_DURATION.fallback

        const now = nowSeconds()
        const story = await prisma.story.create({
            data: {
                userId: req.user.id,
                duration,
                picture: '/images/' + req.file.filename,
                createdAt: now,
                expiresAt: now + STORY_LIFETIME_SECONDS,
            },
            include: { author: { select: publicUser } },
        })

        const { author, ...rest } = story
        return res.send({ status: 'ok', payload: { ...rest, user: author, isExpired: false, seen: true, viewsCount: 0 } })
    }

    async getStories(req, res) {
        const me = req.user.id
        const blockedIds = await getBlockedIds(me)
        // Own stories first, then the people the user follows.
        const authorIds = [me, ...req.user.following.map(user => user.id)].filter(id => !blockedIds.includes(id))

        const stories = await prisma.story.findMany({
            where: { userId: { in: authorIds }, expiresAt: { gt: nowSeconds() } },
            include: {
                author: { select: publicUser },
                views: { where: { userId: me }, select: { id: true } },
                _count: { select: { views: true } },
            },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })

        const groups = new Map()
        stories.forEach(({ author, views, _count, ...story }) => {
            if (!author) return
            if (!groups.has(author.id)) groups.set(author.id, { user: author, stories: [], allSeen: true })
            const group = groups.get(author.id)
            const own = author.id === me
            // Your own stories never count as "new"; you see how many people opened them instead.
            const seen = own || views.length > 0
            group.stories.push({ ...story, user: author, isExpired: false, seen, ...(own ? { viewsCount: _count.views } : {}) })
            if (!seen) group.allSeen = false
        })
        // Own stories first, then people with something new, then the ones already watched.
        const ordered = authorIds.map(id => groups.get(id)).filter(Boolean)
        const payload = [
            ...ordered.filter(group => group.user.id === me),
            ...ordered.filter(group => group.user.id !== me && !group.allSeen),
            ...ordered.filter(group => group.user.id !== me && group.allSeen),
        ]

        return res.send({ status: 'ok', payload })
    }

    /** Remembers that the logged-in user has opened this story. */
    async viewStory(req, res) {
        const id = toId(req.params.id)
        const me = req.user.id
        const story = id && (await prisma.story.findUnique({ where: { id } }))
        if (!story || story.expiresAt <= nowSeconds()) {
            return res.send({ status: 'error', message: 'this story is no longer available' })
        }

        const canSee = story.userId === me || req.user.following.some(user => user.id === story.userId)
        if (!canSee) {
            return res.status(403).send({ status: 'error', message: 'you do not follow this account' })
        }

        if (story.userId !== me) {
            await prisma.storyView.upsert({
                where: { storyId_userId: { storyId: id, userId: me } },
                create: { storyId: id, userId: me },
                update: {},
            })
        }
        return res.send({ status: 'ok', payload: { id, seen: true } })
    }

    /** People who opened one of your own stories, newest first. */
    async getStoryViewers(req, res) {
        const id = toId(req.params.id)
        const story = id && (await prisma.story.findUnique({ where: { id } }))
        if (!story || story.userId !== req.user.id) {
            return res.send({ status: 'error', message: 'you can only see who viewed your own stories' })
        }

        const views = await prisma.storyView.findMany({
            where: { storyId: id },
            include: { viewer: { select: publicUser } },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        })
        return res.send({ status: 'ok', payload: views.map(view => ({ ...view.viewer, viewedAt: view.createdAt })) })
    }
}

export default new PostController()
