import prisma from './prisma.js'

/** Columns of a user that are safe to send to other people (no login, no password). */
export const publicUser = {
    id: true,
    name: true,
    surname: true,
    isPrivate: true,
    cover: true,
    picture: true,
}

/** Positive integer id from a route param / body value, or null when it is not one. */
export const toId = value => {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

export const nowSeconds = () => Math.floor(Date.now() / 1000)

export const extractHashtags = text => text?.match(/#[\p{L}\p{N}_]+/gu) || []

/**
 * Mentions are stored in the text as `@[Name Surname](id)`: the composer inserts them
 * from a people picker, and the frontend renders them as a link to the profile.
 */
export const MENTION_PATTERN = /@\[([^\]\n]{1,80})\]\((\d{1,10})\)/g

/** Ids of the people mentioned in a text, without duplicates. */
export const extractMentionIds = text =>
    [...new Set([...(text || '').matchAll(MENTION_PATTERN)].map(match => Number(match[2])))].filter(id => id > 0)

/**
 * Sends a "mention" notification to everyone newly mentioned in `text`
 * (not in `previousText`), skipping the author and people involved in a block with them.
 */
export const notifyMentions = async ({ text, previousText = '', fromUserId, postId }) => {
    const before = new Set(extractMentionIds(previousText))
    const ids = extractMentionIds(text).filter(id => id !== fromUserId && !before.has(id))
    if (!ids.length) return

    const blockedIds = await getBlockedIds(fromUserId)
    const people = await prisma.user.findMany({
        where: { id: { in: ids.filter(id => !blockedIds.includes(id)) } },
        select: { id: true },
    })
    if (!people.length) return
    await prisma.notification.createMany({
        data: people.map(person => ({ userId: person.id, fromUserId, type: 'mention', postId })),
    })
}

/** Lets async route handlers throw: the error goes to the Express error middleware. */
export const asyncHandler = handler => (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next)

/** Everything needed to render a post card. */
export const postInclude = {
    author: { select: publicUser },
    likes: { include: { liker: { select: publicUser } }, orderBy: { id: 'asc' } },
    comments: { include: { author: { select: publicUser } }, orderBy: { id: 'asc' } },
    reposts: { select: { userId: true } },
    images: { orderBy: [{ position: 'asc' }, { id: 'asc' }], select: { picture: true } },
    bookmarks: { select: { userId: true } },
}

export const shapeComment = comment => ({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    postId: comment.postId,
    user: comment.author ?? null,
})

/** Turns a post loaded with `postInclude` into the shape the frontend expects. */
export const shapePost = (post, viewerId) => {
    const likes = post.likes.map(like => like.liker).filter(Boolean)
    const comments = post.comments.map(shapeComment)

    return {
        id: post.id,
        title: post.title,
        picture: post.picture,
        // Every photo in order; older posts only have `picture`
        images: post.images?.length ? post.images.map(image => image.picture) : post.picture ? [post.picture] : [],
        userId: post.userId,
        createdAt: post.createdAt,
        author: post.author ?? null,
        likes,
        comments,
        likesCount: likes.length,
        commentsCount: comments.length,
        repostsCount: post.reposts.length,
        isLiked: likes.some(user => user.id === viewerId),
        isReposted: post.reposts.some(repost => repost.userId === viewerId),
        isBookmarked: !!post.bookmarks?.some(bookmark => bookmark.userId === viewerId),
        hashtags: extractHashtags(post.title),
    }
}

/** Ids of users hidden from the viewer because one of them blocked the other. */
export const getBlockedIds = async viewerId => {
    const blocks = await prisma.block.findMany({
        where: { OR: [{ user: viewerId }, { blocked: viewerId }] },
        select: { user: true, blocked: true },
    })
    return [...new Set(blocks.map(block => (block.user === viewerId ? block.blocked : block.user)))]
}

/**
 * Prisma `where` for posts the viewer is allowed to see in public listings
 * (search, hashtags, trending): own posts, posts of public accounts and of
 * followed accounts, minus anyone involved in a block.
 */
export const visiblePostsWhere = async viewer => {
    const blockedIds = await getBlockedIds(viewer.id)
    const followingIds = viewer.following.map(user => user.id)

    return {
        userId: { notIn: blockedIds },
        OR: [
            { userId: viewer.id },
            { userId: { in: followingIds } },
            { author: { isPrivate: 0 } },
        ],
    }
}
