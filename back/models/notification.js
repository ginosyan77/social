import { Base } from "./base.js";
import userModel from "./user.js";
import postModel from "./post.js";

class Notification extends Base {
    table = "notifications"

    findWhere(conditionals) {
        return super
            .findWhere(conditionals)
            .map(notification => {
                notification.fromUser = userModel.findOne({ id: notification.fromUserId })?.omit('login', 'password')
                if (notification.postId) {
                    notification.post = postModel.findOne({ id: notification.postId })
                }
                return notification
            })
    }
}

export default new Notification()

