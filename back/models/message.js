import { Base } from "./base.js";
import userModel from "./user.js";

class Message extends Base {
    table = "messages"

    findWhere(conditionals) {
        return super
            .findWhere(conditionals)
            .map(message => {
                message.sender = userModel.findOne({ id: message.senderId })?.omit('login', 'password')
                message.receiver = userModel.findOne({ id: message.receiverId })?.omit('login', 'password')
                return message
            })
    }
}

export default new Message()

