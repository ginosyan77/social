import prisma from '../lib/prisma.js'
import { publicUser, toId, getBlockedIds, nowSeconds } from '../lib/helpers.js'

/** Emoji a message can be reacted with. */
export const MESSAGE_REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🔥']

const MAX_MESSAGE_LENGTH = 2000

const messageInclude = {
    sender: { select: publicUser },
    receiver: { select: publicUser },
    replyTo: { select: { id: true, senderId: true, content: true, picture: true } },
    story: { select: { id: true, userId: true, picture: true, expiresAt: true } },
    reactions: { select: { emoji: true, userId: true }, orderBy: { id: 'asc' } },
}

/** Messages of one conversation that `me` has not deleted for themselves. */
const conversationWhere = (me, other) => ({
    OR: [
        { senderId: me, receiverId: other, deletedBySender: 0 },
        { senderId: other, receiverId: me, deletedByReceiver: 0 },
    ],
})

/** Every message `me` can still see. */
const visibleToWhere = me => ({
    OR: [
        { senderId: me, deletedBySender: 0 },
        { receiverId: me, deletedByReceiver: 0 },
    ],
})

/**
 * Read receipts are mutual: when either person turned them off, neither sees
 * whether their messages were read (the unread counters still work).
 */
const receiptsHidden = async (me, otherId) => {
    if (!me.readReceipts) return true
    const other = await prisma.user.findUnique({ where: { id: otherId }, select: { readReceipts: true } })
    return !other?.readReceipts
}

/** What the frontend gets for one message. */
const shapeMessage = (message, { hideRead = false } = {}) => {
    const { story, deletedBySender, deletedByReceiver, ...rest } = message
    return {
        ...rest,
        read: hideRead && rest.read ? 0 : rest.read,
        story: story ? { id: story.id, userId: story.userId, picture: story.picture, isExpired: story.expiresAt <= nowSeconds() } : null,
        reactions: message.reactions ?? [],
    }
}

/** A message that `me` sent or received and has not deleted for themselves, or null. */
const findVisibleMessage = async (id, me) =>
    id ? prisma.message.findFirst({ where: { id, ...visibleToWhere(me) } }) : null

class MessageController {
    async sendMessage(req, res) {
        const senderId = req.user.id
        const receiverId = toId(req.body?.receiverId)
        const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
        const picture = req.file ? '/images/' + req.file.filename : null
        const replyToId = toId(req.body?.replyToId)
        const storyId = toId(req.body?.storyId)

        if (!receiverId || (!content && !picture)) {
            return res.status(400).send({ status: 'error', message: 'receiverId and a text or a photo are required' })
        }
        if (content.length > MAX_MESSAGE_LENGTH) {
            return res.status(400).send({ status: 'error', message: `a message can be at most ${MAX_MESSAGE_LENGTH} characters` })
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

        // A reply must point at a message of this same conversation
        if (replyToId) {
            const original = await prisma.message.findFirst({ where: { id: replyToId, ...conversationWhere(senderId, receiverId) } })
            if (!original) {
                return res.status(400).send({ status: 'error', message: 'the message you reply to is not in this conversation' })
            }
        }

        // A story reply goes to the author of a live story the sender is allowed to see
        if (storyId) {
            const story = await prisma.story.findUnique({ where: { id: storyId } })
            const canSee = story && req.user.following.some(user => user.id === story.userId)
            if (!story || story.userId !== receiverId || story.expiresAt <= nowSeconds() || !canSee) {
                return res.status(400).send({ status: 'error', message: 'this story is no longer available' })
            }
        }

        const created = await prisma.message.create({
            data: { senderId, receiverId, content, picture, read: 0, replyToId, storyId },
            include: messageInclude,
        })
        return res.send({ status: 'ok', payload: shapeMessage(created) })
    }

    async getConversation(req, res) {
        const me = req.user.id
        const other = toId(req.params.otherUserId)
        if (!other) {
            return res.send({ status: 'ok', payload: [] })
        }

        const hideRead = await receiptsHidden(req.user, other)
        const messages = await prisma.message.findMany({
            where: conversationWhere(me, other),
            include: messageInclude,
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })
        return res.send({ status: 'ok', payload: messages.map(message => shapeMessage(message, { hideRead })) })
    }

    async getConversations(req, res) {
        const me = req.user.id
        const messages = await prisma.message.findMany({
            where: visibleToWhere(me),
            include: { sender: { select: { ...publicUser, readReceipts: true } }, receiver: { select: { ...publicUser, readReceipts: true } } },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        })

        // Messages are newest first, so the first one seen per person is the last message.
        const conversations = new Map()
        messages.forEach(({ sender, receiver, deletedBySender, deletedByReceiver, ...message }) => {
            const person = message.senderId === me ? receiver : sender
            if (!person) return
            const { readReceipts, ...other } = person

            if (!conversations.has(other.id)) {
                const hideRead = !req.user.readReceipts || !readReceipts
                const lastMessage = { ...message, read: hideRead && message.read ? 0 : message.read }
                conversations.set(other.id, { user: other, lastMessage, unreadCount: 0 })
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

    /**
     * Reacts to a message with one emoji. Sending the same emoji again removes it,
     * another emoji replaces it. Answers with the message's reactions.
     */
    async reactToMessage(req, res) {
        const me = req.user.id
        const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji : ''
        if (!MESSAGE_REACTIONS.includes(emoji)) {
            return res.status(400).send({ status: 'error', message: 'unsupported reaction' })
        }
        const message = await findVisibleMessage(toId(req.params.id), me)
        if (!message) {
            return res.status(404).send({ status: 'error', message: 'no such message' })
        }

        const where = { messageId_userId: { messageId: message.id, userId: me } }
        const existing = await prisma.messageReaction.findUnique({ where })
        if (existing?.emoji === emoji) {
            await prisma.messageReaction.delete({ where })
        } else {
            await prisma.messageReaction.upsert({
                where,
                create: { messageId: message.id, userId: me, emoji },
                update: { emoji },
            })
        }

        const reactions = await prisma.messageReaction.findMany({
            where: { messageId: message.id },
            select: { emoji: true, userId: true },
            orderBy: { id: 'asc' },
        })
        return res.send({ status: 'ok', payload: reactions })
    }

    /**
     * Deletes a message. `?scope=me` (default) hides it only for you; `?scope=everyone`
     * removes it for both people and is only allowed for your own messages.
     */
    async deleteMessage(req, res) {
        const me = req.user.id
        const scope = req.query.scope === 'everyone' ? 'everyone' : 'me'
        const message = await findVisibleMessage(toId(req.params.id), me)
        if (!message) {
            return res.status(404).send({ status: 'error', message: 'no such message' })
        }

        if (scope === 'everyone') {
            if (message.senderId !== me) {
                return res.status(403).send({ status: 'error', message: 'you can only delete your own messages for everyone' })
            }
            await prisma.message.delete({ where: { id: message.id } })
            return res.send({ status: 'ok', payload: { id: message.id, scope } })
        }

        const field = message.senderId === me ? 'deletedBySender' : 'deletedByReceiver'
        const updated = await prisma.message.update({ where: { id: message.id }, data: { [field]: 1 } })
        // Nobody can see it any more
        if (updated.deletedBySender && updated.deletedByReceiver) {
            await prisma.message.delete({ where: { id: message.id } })
        }
        return res.send({ status: 'ok', payload: { id: message.id, scope } })
    }

    /**
     * Deletes the whole conversation with a user and every message in it.
     * `?scope=me` (default) clears it only for you; `?scope=everyone` for both people.
     */
    async deleteConversation(req, res) {
        const me = req.user.id
        const other = toId(req.params.otherUserId)
        if (!other) {
            return res.status(400).send({ status: 'error', message: 'otherUserId is required' })
        }
        const between = {
            OR: [
                { senderId: me, receiverId: other },
                { senderId: other, receiverId: me },
            ],
        }

        if (req.query.scope === 'everyone') {
            const { count } = await prisma.message.deleteMany({ where: between })
            return res.send({ status: 'ok', payload: count })
        }

        const [sent, received] = await prisma.$transaction([
            prisma.message.updateMany({ where: { senderId: me, receiverId: other, deletedBySender: 0 }, data: { deletedBySender: 1 } }),
            prisma.message.updateMany({ where: { senderId: other, receiverId: me, deletedByReceiver: 0 }, data: { deletedByReceiver: 1 } }),
            // Rows neither person can see any more are removed for good
            prisma.message.deleteMany({ where: { ...between, deletedBySender: 1, deletedByReceiver: 1 } }),
        ])
        return res.send({ status: 'ok', payload: sent.count + received.count })
    }

    /** Unread messages sent to the current user (people they blocked or who blocked them are left out). */
    async getUnreadCount(req, res) {
        const blockedIds = await getBlockedIds(req.user.id)
        const count = await prisma.message.count({
            where: { receiverId: req.user.id, read: 0, deletedByReceiver: 0, senderId: { notIn: blockedIds } },
        })
        return res.send({ status: 'ok', payload: count })
    }
}

export default new MessageController()
