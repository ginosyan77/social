import prisma from '../lib/prisma.js'
import { publicUser, toId, getBlockedIds } from '../lib/helpers.js'

const withPeople = {
    sender: { select: publicUser },
    receiver: { select: publicUser },
}

class MessageController {
    async sendMessage(req, res) {
        const senderId = req.user.id
        const receiverId = toId(req.body?.receiverId)
        const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''

        if (!receiverId || !content) {
            return res.status(400).send({ status: 'error', message: 'receiverId and content are required' })
        }
        if (receiverId === senderId) {
            return res.status(400).send({ status: 'error', message: 'you cannot message yourself' })
        }

        const receiver = await prisma.user.findUnique({ where: { id: receiverId } })
        if (!receiver) {
            return res.status(404).send({ status: 'error', message: 'no such user' })
        }

        const block = await prisma.block.findFirst({
            where: {
                OR: [
                    { user: receiverId, blocked: senderId },
                    { user: senderId, blocked: receiverId },
                ],
            },
        })
        if (block) {
            const message = block.user === senderId ? 'unblock this user to send a message' : 'you are blocked by this user'
            return res.status(403).send({ status: 'error', message })
        }

        const created = await prisma.message.create({
            data: { senderId, receiverId, content, read: 0 },
            include: withPeople,
        })
        return res.send({ status: 'ok', payload: created })
    }

    async getConversation(req, res) {
        const me = req.user.id
        const other = toId(req.params.otherUserId)
        if (!other) {
            return res.send({ status: 'ok', payload: [] })
        }

        const messages = await prisma.message.findMany({
            where: {
                OR: [
                    { senderId: me, receiverId: other },
                    { senderId: other, receiverId: me },
                ],
            },
            include: withPeople,
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })
        return res.send({ status: 'ok', payload: messages })
    }

    async getConversations(req, res) {
        const me = req.user.id
        const messages = await prisma.message.findMany({
            where: { OR: [{ senderId: me }, { receiverId: me }] },
            include: withPeople,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        })

        // Messages are newest first, so the first one seen per person is the last message.
        const conversations = new Map()
        messages.forEach(({ sender, receiver, ...message }) => {
            const other = message.senderId === me ? receiver : sender
            if (!other) return

            if (!conversations.has(other.id)) {
                conversations.set(other.id, { user: other, lastMessage: message, unreadCount: 0 })
            }
            if (message.receiverId === me && message.read === 0) {
                conversations.get(other.id).unreadCount += 1
            }
        })

        return res.send({ status: 'ok', payload: [...conversations.values()] })
    }

    async markAsRead(req, res) {
        const other = toId(req.params.otherUserId)
        if (other) {
            await prisma.message.updateMany({
                where: { senderId: other, receiverId: req.user.id, read: 0 },
                data: { read: 1 },
            })
        }
        return res.send({ status: 'ok' })
    }

    /** Deletes one of your own messages for both people in the conversation. */
    async deleteMessage(req, res) {
        const id = toId(req.params.id)
        const message = id ? await prisma.message.findUnique({ where: { id } }) : null
        if (!message) {
            return res.status(404).send({ status: 'error', message: 'no such message' })
        }
        if (message.senderId !== req.user.id) {
            return res.status(403).send({ status: 'error', message: 'you can only delete your own messages' })
        }
        await prisma.message.delete({ where: { id } })
        return res.send({ status: 'ok' })
    }

    /** Deletes every message between the current user and another user. */
    async deleteConversation(req, res) {
        const me = req.user.id
        const other = toId(req.params.otherUserId)
        if (!other) {
            return res.status(400).send({ status: 'error', message: 'otherUserId is required' })
        }
        const { count } = await prisma.message.deleteMany({
            where: {
                OR: [
                    { senderId: me, receiverId: other },
                    { senderId: other, receiverId: me },
                ],
            },
        })
        return res.send({ status: 'ok', payload: count })
    }

    /** Unread messages sent to the current user (people they blocked or who blocked them are left out). */
    async getUnreadCount(req, res) {
        const blockedIds = await getBlockedIds(req.user.id)
        const count = await prisma.message.count({
            where: { receiverId: req.user.id, read: 0, senderId: { notIn: blockedIds } },
        })
        return res.send({ status: 'ok', payload: count })
    }
}

export default new MessageController()
