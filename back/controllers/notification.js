import notificationModel from '../models/notification.js'

class NotificationController {
    getAll(req, res) {
        const userId = req.user.id
        let notifications = notificationModel.findWhere({ userId })
        
        // Sort by createdAt (newest first)
        notifications = notifications.sort((a, b) => {
            const dateA = a.createdAt || 0
            const dateB = b.createdAt || 0
            return dateB - dateA
        })
        
        return res.send({ status: 'ok', payload: notifications })
    }

    markAsRead(req, res) {
        const { id } = req.params
        const userId = req.user.id
        
        const notification = notificationModel.findOne({ id, userId })
        if (!notification) {
            return res.send({ status: 'error', message: 'notification not found' })
        }
        
        notificationModel.update({ id }, { read: 1 })
        return res.send({ status: 'ok' })
    }

    markAllAsRead(req, res) {
        const userId = req.user.id
        notificationModel.update({ userId, read: 0 }, { read: 1 })
        return res.send({ status: 'ok' })
    }

    getUnreadCount(req, res) {
        const userId = req.user.id
        const notifications = notificationModel.findWhere({ userId, read: 0 })
        return res.send({ status: 'ok', payload: notifications.length })
    }
}

export default new NotificationController()

