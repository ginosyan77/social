import postModel from '../models/post.js'
import likesModel from '../models/likes.js'
import userModel from '../models/user.js'
import commentModel from '../models/comments.js'
import followModel from '../models/follow.js'
import blockModel from '../models/block.js'
import notificationModel from '../models/notification.js'
import repostModel from '../models/repost.js'
import storyModel from '../models/story.js'
class PostController {

    addHandler(req, res) {
        const { filename } = req.file
        let source = '/images/' + filename
        const user = req.user.id

        const post = {
            title: req.body.content,
            userId: user,
            picture: source
        }
        const row = postModel.insert(post)

        res.send({ status: 'ok', message: 'cover uploaded successfully', payload: { ...post, id: row.lastInsertRowid, likes:[] } })
    }

    getAll(req, res) {
        const user = req.user.id
        const posts = postModel
            .findWhere({ userId: user })

        return res.send({ status: 'ok', payload: posts })
    }

    handleDelete(req, res) {
        const id = req.params.id
        const user = req.user.id
        const post = postModel.findOne({ id })
        if (!post) {
            return res.send({ status: 'error', message: 'no such post' })
        }
        if (post.userId != user) {
            return res.send({ status: 'error', message: 'you do not have rights to delete this post' })
        }

        postModel.delete({ id })
        return res.send({ status: 'ok', payload: id })
    }

    handleUpdate(req, res) {
        const { id } = req.params
        const user = req.user.id
        const { title } = req.body
        
        const post = postModel.findOne({ id })
        if (!post) {
            return res.send({ status: 'error', message: 'no such post' })
        }
        if (post.userId != user) {
            return res.send({ status: 'error', message: 'you do not have rights to edit this post' })
        }

        postModel.update({ id }, { title })
        const updatedPost = postModel.findOne({ id })
        return res.send({ status: 'ok', payload: updatedPost })
    }

    reactPost(req, res) {
        const { id } = req.params
        const me = req.user.id

        const descriptor = { postId: id, userId: me }
        let found = likesModel.findOne(descriptor)
        const post = postModel.findOne({ id })
        
        if (!found) {
            likesModel.insert(descriptor)
            
            // Create notification if not own post
            if (post && post.userId != me) {
                notificationModel.insert({
                    userId: post.userId,
                    fromUserId: me,
                    type: 'like',
                    postId: id,
                    read: 0
                })
            }
            
            return res.send({ status: 'ok', payload: 'liked' })
        } else {
            likesModel.delete(descriptor)
            return res.send({ status: 'ok', payload: 'unliked' })
        }
    }
    addComment(req, res) {
        const { id } = req.params
        const me = req.user.id
        const { text } = req.body
        const comment = { content: text, userId: me, postId: id }
        const result = commentModel.insert(comment)
        comment.user = userModel.findOne({id:comment.userId})
        
        const post = postModel.findOne({ id })
        
        // Create notification if not own post
        if (post && post.userId != me) {
            notificationModel.insert({
                userId: post.userId,
                fromUserId: me,
                type: 'comment',
                postId: id,
                read: 0
            })
        }

        return res.send({ status: 'ok', payload: { ...comment, id: result.lastInsertRowid } })

    }

    handleDeleteComment(req, res) {
        const { id } = req.params
        const user = req.user.id
        const comment = commentModel.findOne({ id })
        if (comment && comment.user?.id == user) {
            commentModel.delete({ id })
            return res.send({ status: 'ok' })
        } else {
            res.send({ status: 'error', message: 'you do not have access' })
        }
    }
    getPost(req, res) {
        const { id } = req.params
        const post = postModel.findOne({ id })
        
        return res.send({ status: 'ok', payload: post })

    }

    getByHash(req, res){
        const {hash} = req.params
        const posts = postModel.findByHash(hash)
        return res.send({status:'ok', payload:posts})

    }

    getFeed(req, res) {
        const user = req.user.id
        
        // Get all users that current user follows
        const following = followModel.findWhere({ userId: user })
        const followingIds = following.map(f => f.follows)
        
        // Also include current user's posts
        followingIds.push(user)
        
        // Get all posts from followed users
        let feedPosts = []
        followingIds.forEach(userId => {
            const userPosts = postModel.findWhere({ userId })
            feedPosts = feedPosts.concat(userPosts)
        })
        
        // Filter out posts from blocked users
        const blockedUsers = blockModel.findWhere({ user })
        const blockedIds = blockedUsers.map(b => b.blocked)
        feedPosts = feedPosts.filter(post => !blockedIds.includes(post.userId))
        
        // Sort by creation date (newest first)
        feedPosts.sort((a, b) => {
            const dateA = new Date(a.createdAt || 0)
            const dateB = new Date(b.createdAt || 0)
            return dateB - dateA
        })
        
        // Add author info, like status, and repost status
        feedPosts = feedPosts.map(post => {
            const author = userModel.findOne({ id: post.userId })
            post.author = author ? author.omit('login', 'password') : null
            post.isLiked = Boolean(likesModel.findOne({ userId: user, postId: post.id }))
            post.isReposted = Boolean(repostModel.findOne({ userId: user, postId: post.id }))
            post.repostsCount = repostModel.findWhere({ postId: post.id }).length
            
            // Extract hashtags
            const hashtags = post.title ? post.title.match(/#[\w]+/g) || [] : []
            post.hashtags = hashtags
            
            return post
        })
        
        return res.send({ status: 'ok', payload: feedPosts })
    }

    repost(req, res) {
        const { id } = req.params
        const user = req.user.id
        const post = postModel.findOne({ id })
        
        if (!post) {
            return res.send({ status: 'error', message: 'post not found' })
        }

        const existingRepost = repostModel.findOne({ userId: user, postId: id })
        
        if (existingRepost) {
            // Unrepost
            repostModel.delete({ userId: user, postId: id })
            return res.send({ status: 'ok', payload: 'unreposted' })
        } else {
            // Repost
            repostModel.insert({ userId: user, postId: id })
            
            // Create notification if not own post
            if (post.userId != user) {
                notificationModel.insert({
                    userId: post.userId,
                    fromUserId: user,
                    type: 'repost',
                    postId: id,
                    read: 0
                })
            }
            
            return res.send({ status: 'ok', payload: 'reposted' })
        }
    }

    getTrending(req, res) {
        const postModel = require('../models/post.js').default
        const likesModel = require('../models/likes.js').default
        const repostModel = require('../models/repost.js').default
        
        // Get all posts with their engagement metrics
        const allPosts = postModel.findAll()
        
        // Calculate trending score (likes + comments + reposts)
        const postsWithScore = allPosts.map(post => {
            const likesCount = likesModel.findWhere({ postId: post.id }).length
            const commentsCount = commentModel.findWhere({ postId: post.id }).length
            const repostsCount = repostModel.findWhere({ postId: post.id }).length
            const score = likesCount * 2 + commentsCount * 3 + repostsCount * 4
            
            return {
                ...post,
                likesCount,
                commentsCount,
                repostsCount,
                score
            }
        })
        
        // Sort by score and get top 10
        const trendingPosts = postsWithScore
            .sort((a, b) => b.score - a.score)
            .slice(0, 10)
        
        // Extract popular hashtags
        const hashtagCounts = {}
        allPosts.forEach(post => {
            if (post.title) {
                const hashtags = post.title.match(/#[\w]+/g) || []
                hashtags.forEach(tag => {
                    hashtagCounts[tag] = (hashtagCounts[tag] || 0) + 1
                })
            }
        })
        
        const trendingHashtags = Object.entries(hashtagCounts)
            .sort(([, a], [, b]) => Number(b) - Number(a))  
            .slice(0, 10)
            .map(([tag]) => tag)
        
        return res.send({
            status: 'ok',
            payload: {
                posts: trendingPosts,
                hashtags: trendingHashtags
            }
        })
    }

    addStory(req, res) {
        const { filename } = req.file
        if (!filename) {
            return res.status(400).send({ status: 'error', message: 'no file provided' })
        }
        
        let source = '/images/' + filename
        const user = req.user.id
        const expiresAt = Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours from now

        const story = {
            userId: user,
            picture: source,
            expiresAt: expiresAt
        }
        
        const row = storyModel.insert(story)
        const createdStory = storyModel.findOne({ id: row.lastInsertRowid })
        
        return res.send({ status: 'ok', payload: createdStory })
    }

    getStories(req, res) {
        const userId = req.user.id
        
        // Get all users that current user follows
        const following = followModel.findWhere({ userId })
        const followingIds = following.map(f => f.follows)
        followingIds.push(userId) // Include own stories
        
        // Get blocked users
        const blockedUsers = blockModel.findWhere({ user: userId })
        const blockedIds = blockedUsers.map(b => b.blocked)
        
        // Get stories from followed users
        const allStories = []
        followingIds.forEach(followedUserId => {
            if (blockedIds.includes(followedUserId)) return
            
            const userStories = storyModel.findWhere({ userId: followedUserId })
            if (userStories.length > 0) {
                allStories.push({
                    user: userModel.findOne({ id: followedUserId })?.omit('login', 'password'),
                    stories: userStories
                })
            }
        })
        
        return res.send({ status: 'ok', payload: allStories })
    }

    deleteExpiredStories() {
        // This can be called periodically to clean up expired stories
        const now = Math.floor(Date.now() / 1000)
        const allStories = storyModel.findAll()
        
        allStories.forEach(story => {
            if (story.expiresAt < now) {
                storyModel.delete({ id: story.id })
            }
        })
    }
}

export default new PostController()