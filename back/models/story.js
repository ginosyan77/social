import { Base } from "./base.js";
import userModel from "./user.js";

class Story extends Base {
    table = "stories"

    findWhere(conditionals) {
        return super
            .findWhere(conditionals)
            .map(story => {
                story.user = userModel.findOne({ id: story.userId })?.omit('login', 'password')
                // Check if story is expired
                const now = Math.floor(Date.now() / 1000)
                story.isExpired = story.expiresAt < now
                return story
            })
            .filter(story => !story.isExpired) // Filter out expired stories
    }
}

export default new Story()

