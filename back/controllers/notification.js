import prisma from '../lib/prisma.js'
import { publicUser, toId } from '../lib/helpers.js'

class NotificationController {
    async getAll(req, res) {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.user.id },
            include: {
                fromUser: { select: publicUser },
                post: { select: { id: true, picture: true, title: true, userId: true } },
            },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: 100,
        })

        const payload = notifications.map(({ post, ...notification }) => ({
            ...notification,
            ...(post ? { post } : {}),
        }))
        return res.send({ status: 'ok', payload })
    }

    async markAsRead(req, res) {
        const id = toId(req.params.id)
        const result = id
            ? await prisma.notification.updateMany({ where: { id, userId: req.user.id }, data: { read: 1 } })
            : { count: 0 }

        if (!result.count) {
            return res.send({ status: 'error', message: 'notification not found' })
        }
        return res.send({ status: 'ok' })
    }

    async markAllAsRead(req, res) {
        await prisma.notification.updateMany({ where: { userId: req.user.id, read: 0 }, data: { read: 1 } })
        return res.send({ status: 'ok' })
    }

    async getUnreadCount(req, res) {
        const count = await prisma.notification.count({ where: { userId: req.user.id, read: 0 } })
        return res.send({ status: 'ok', payload: count })
    }
}

export default new NotificationController()
