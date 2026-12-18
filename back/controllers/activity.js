import prisma from '../lib/prisma.js'
import { publicUser, getBlockedIds, visiblePostsWhere } from '../lib/helpers.js'

const PER_TYPE = 50
const newestFirst = [{ createdAt: 'desc' }, { id: 'desc' }]
const postPreview = { select: { id: true, picture: true, title: true, userId: true } }

class ActivityController {
    /** What the people you follow have been doing: likes, comments, follows and reposts. */
    async getActivity(req, res) {
        const me = req.user.id
        const { type } = req.query // 'all', 'likes', 'comments', 'follows', 'reposts'
        const wants = kind => !type || type === 'all' || type === kind

        const blockedIds = await getBlockedIds(me)
        const actorIds = req.user.following.map(user => user.id).filter(id => !blockedIds.includes(id))
        if (!actorIds.length) {
            return res.send({ status: 'ok', payload: [] })
        }

        const byActors = { userId: { in: actorIds } }
        // Only posts the viewer may see: a private author's post stays hidden even when someone they follow reacted to it.
        const onVisiblePosts = { ...byActors, post: await visiblePostsWhere(req.user) }
        const [likes, comments, follows, reposts] = await Promise.all([
            wants('likes')
                ? prisma.like.findMany({ where: onVisiblePosts, include: { liker: { select: publicUser }, post: postPreview }, orderBy: newestFirst, take: PER_TYPE })
                : [],
            wants('comments')
                ? prisma.comment.findMany({ where: onVisiblePosts, include: { author: { select: publicUser }, post: postPreview }, orderBy: newestFirst, take: PER_TYPE })
                : [],
            wants('follows')
                ? prisma.follow.findMany({
                      where: { ...byActors, follows: { notIn: blockedIds } },
                      include: { follower: { select: publicUser }, target: { select: publicUser } },
                      orderBy: newestFirst,
                      take: PER_TYPE,
                  })
                : [],
            wants('reposts')
                ? prisma.repost.findMany({ where: onVisiblePosts, include: { reposter: { select: publicUser }, post: postPreview }, orderBy: newestFirst, take: PER_TYPE })
                : [],
        ])

        // Reactions to one's own posts are not interesting.
        const onOthersPost = row => row.post && row.post.userId !== row.userId
        const preview = post => ({ id: post.id, picture: post.picture, title: post.title })

        const activities = [
            ...likes.filter(onOthersPost).map(like => ({
                id: `like_${like.id}`,
                type: 'like',
                fromUser: like.liker,
                post: preview(like.post),
                createdAt: like.createdAt,
            })),
            ...comments.filter(onOthersPost).map(comment => ({
                id: `comment_${comment.id}`,
                type: 'comment',
                fromUser: comment.author,
                post: preview(comment.post),
                comment: { content: comment.content },
                createdAt: comment.createdAt,
            })),
            ...follows
                .filter(follow => follow.target && follow.follows !== follow.userId)
                .map(follow => ({
                    id: `follow_${follow.id}`,
                    type: 'follow',
                    fromUser: follow.follower,
                    targetUser: follow.target,
                    createdAt: follow.createdAt,
                })),
            ...reposts.filter(onOthersPost).map(repost => ({
                id: `repost_${repost.id}`,
                type: 'repost',
                fromUser: repost.reposter,
                post: preview(repost.post),
                createdAt: repost.createdAt,
            })),
        ]
            .filter(activity => activity.fromUser)
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, PER_TYPE)

        return res.send({ status: 'ok', payload: activities })
    }
}

export default new ActivityController()
