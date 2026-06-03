import messageModel from '../models/message.js'
import userModel from '../models/user.js'
import blockModel from '../models/block.js'

class MessageController {
    sendMessage(req, res) {
        const senderId = req.user.id
        const { receiverId, content } = req.body

        if (!receiverId || !content) {
            return res.status(400).send({ status: 'error', message: 'receiverId and content are required' })
        }

        // Check if blocked
        const isBlocked = blockModel.findOne({ user: receiverId, blocked: senderId })
        if (isBlocked) {
            return res.status(403).send({ status: 'error', message: 'you are blocked by this user' })
        }

        const message = {
            senderId,
            receiverId,
            content,
            read: 0
        }

        const row = messageModel.insert(message)
        const createdMessage = messageModel.findOne({ id: row.lastInsertRowid })

        return res.send({ status: 'ok', payload: createdMessage })
    }

    getConversation(req, res) {
        const userId = req.user.id
        const { otherUserId } = req.params

        const messages = messageModel.findWhere({
            senderId: userId,
            receiverId: otherUserId
        }).concat(
            messageModel.findWhere({
                senderId: otherUserId,
                receiverId: userId
            })
        )

        // Sort by createdAt
        messages.sort((a, b) => a.createdAt - b.createdAt)

        return res.send({ status: 'ok', payload: messages })
    }

    getConversations(req, res) {
        const userId = req.user.id

        // Get all unique users that have conversations with current user
        const sentMessages = messageModel.findWhere({ senderId: userId })
        const receivedMessages = messageModel.findWhere({ receiverId: userId })

        const userIds = new Set()
        sentMessages.forEach(msg => userIds.add(msg.receiverId))
        receivedMessages.forEach(msg => userIds.add(msg.senderId))

        const conversations = []
        userIds.forEach(otherUserId => {
            const lastMessage = [...sentMessages, ...receivedMessages]
                .filter(msg => 
                    (msg.senderId === userId && msg.receiverId === otherUserId) ||
                    (msg.senderId === otherUserId && msg.receiverId === userId)
                )
                .sort((a, b) => b.createdAt - a.createdAt)[0]

            const unreadCount = receivedMessages.filter(msg => 
                msg.senderId === otherUserId && msg.read === 0
            ).length

            conversations.push({
                user: userModel.findOne({ id: otherUserId })?.omit('login', 'password'),
                lastMessage,
                unreadCount
            })
        })

        // Sort by last message time
        conversations.sort((a, b) => {
            const timeA = a.lastMessage?.createdAt || 0
            const timeB = b.lastMessage?.createdAt || 0
            return timeB - timeA
        })

        return res.send({ status: 'ok', payload: conversations })
    }

    markAsRead(req, res) {
        const userId = req.user.id
        const { otherUserId } = req.params

        const messages = messageModel.findWhere({
            senderId: otherUserId,
            receiverId: userId,
            read: 0
        })

        messages.forEach(msg => {
            messageModel.update({ id: msg.id }, { read: 1 })
        })

        return res.send({ status: 'ok' })
    }
}

export default new MessageController()

