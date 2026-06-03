import followModel from '../models/follow.js'
import likesModel from '../models/likes.js'
import commentModel from '../models/comments.js'
import repostModel from '../models/repost.js'
import userModel from '../models/user.js'
import postModel from '../models/post.js'
import blockModel from '../models/block.js'

class ActivityController {
    getActivity(req, res) {
        const userId = req.user.id
        const { type } = req.query // 'all', 'likes', 'comments', 'follows', 'reposts'
        
        // Get all users that current user follows
        const following = followModel.findWhere({ userId })
        const followingIds = following.map(f => f.follows)
        
        if (followingIds.length === 0) {
            return res.send({ status: 'ok', payload: [] })
        }
        
        // Get blocked users
        const blockedUsers = blockModel.findWhere({ user: userId })
        const blockedIds = blockedUsers.map(b => b.blocked)
        
        const activities = []
        
        // Get likes activity
        if (!type || type === 'all' || type === 'likes') {
            followingIds.forEach(followedUserId => {
                if (blockedIds.includes(followedUserId)) return
                
                const userLikes = likesModel.findWhere({ userId: followedUserId })
                userLikes.forEach(like => {
                    const post = postModel.findOne({ id: like.postId })
                    if (post && post.userId != followedUserId) {
                        const fromUser = userModel.findOne({ id: followedUserId })?.omit('login', 'password')
                        activities.push({
                            id: `like_${like.id}`,
                            type: 'like',
                            fromUser,
                            post: {
                                id: post.id,
                                picture: post.picture,
                                title: post.title
                            },
                            createdAt: like.id // Using ID as timestamp proxy
                        })
                    }
                })
            })
        }
        
        // Get comments activity
        if (!type || type === 'all' || type === 'comments') {
            followingIds.forEach(followedUserId => {
                if (blockedIds.includes(followedUserId)) return
                
                const userComments = commentModel.findWhere({ userId: followedUserId })
                userComments.forEach(comment => {
                    const post = postModel.findOne({ id: comment.postId })
                    if (post && post.userId != followedUserId) {
                        const fromUser = userModel.findOne({ id: followedUserId })?.omit('login', 'password')
                        activities.push({
                            id: `comment_${comment.id}`,
                            type: 'comment',
                            fromUser,
                            post: {
                                id: post.id,
                                picture: post.picture,
                                title: post.title
                            },
                            comment: {
                                content: comment.content
                            },
                            createdAt: comment.id
                        })
                    }
                })
            })
        }
        
        // Get follows activity
        if (!type || type === 'all' || type === 'follows') {
            followingIds.forEach(followedUserId => {
                if (blockedIds.includes(followedUserId)) return
                
                const userFollows = followModel.findWhere({ userId: followedUserId })
                userFollows.forEach(follow => {
                    const followedUser = userModel.findOne({ id: follow.follows })?.omit('login', 'password')
                    if (followedUser && follow.follows != followedUserId) {
                        const fromUser = userModel.findOne({ id: followedUserId })?.omit('login', 'password')
                        activities.push({
                            id: `follow_${follow.id}`,
                            type: 'follow',
                            fromUser,
                            targetUser: followedUser,
                            createdAt: follow.id
                        })
                    }
                })
            })
        }
        
        // Get reposts activity
        if (!type || type === 'all' || type === 'reposts') {
            followingIds.forEach(followedUserId => {
                if (blockedIds.includes(followedUserId)) return
                
                const userReposts = repostModel.findWhere({ userId: followedUserId })
                userReposts.forEach(repost => {
                    const post = postModel.findOne({ id: repost.postId })
                    if (post && post.userId != followedUserId) {
                        const fromUser = userModel.findOne({ id: followedUserId })?.omit('login', 'password')
                        activities.push({
                            id: `repost_${repost.id}`,
                            type: 'repost',
                            fromUser,
                            post: {
                                id: post.id,
                                picture: post.picture,
                                title: post.title
                            },
                            createdAt: repost.createdAt || repost.id
                        })
                    }
                })
            })
        }
        
        // Sort by createdAt (newest first)
        activities.sort((a, b) => b.createdAt - a.createdAt)
        
        // Limit to 50 most recent
        const limitedActivities = activities.slice(0, 50)
        
        return res.send({ status: 'ok', payload: limitedActivities })
    }
}

export default new ActivityController()

