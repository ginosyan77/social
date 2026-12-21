import { Router } from 'express';
import userController from '../controllers/user.js'
import postController, { MAX_POST_IMAGES } from '../controllers/post.js'
import notificationController from '../controllers/notification.js'
import activityController from '../controllers/activity.js'
import messageController from '../controllers/message.js'
import { authMiddleware, privateProfile } from '../lib/middleware.js';
import multer from 'multer'
import { nanoid } from 'nanoid';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { asyncHandler } from '../lib/helpers.js';

const IMAGES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images');
const router = Router();

// Wraps async controllers so a rejected promise reaches the error middleware.
const h = asyncHandler

const IMAGE_EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' }

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, IMAGES_DIR)
    },
    filename: function (req, file, cb) {
      // Never trust the original file name: generate one and keep only a known extension.
      cb(null, `${file.fieldname}-${Date.now()}${nanoid()}${IMAGE_EXTENSIONS[file.mimetype]}`)
    }
  })
const upload = multer({
    storage: storage,
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
      if (IMAGE_EXTENSIONS[file.mimetype]) return cb(null, true)
      const error = new Error('Only JPG, PNG, WEBP, GIF or AVIF images can be uploaded.')
      error.status = 400
      cb(error)
    }
  })




/**
 * @swagger
 * /signup:
 *   post:
 *     summary: Creates a new user
 *     description: This endpoint allows you to create a new user.
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               surname:
 *                 type: string
 *               login:
 *                 type: string
 *               password:
 *                 type: string
 *               birthDate:
 *                 type: string
 *                 format: date
 *                 example: "2001-05-14"
 *                 description: YYYY-MM-DD. People under 18 are refused with status 400.
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *
 */
router.post('/signup', h(userController.signupHandler))
/**
 * @swagger
 * /login:
 *   post:
 *     summary: User signin 
 *     description: This endpoint allows you to signin a new user.
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               login:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.post('/login', h(userController.loginHandler))
/**
 * @swagger
 * /verify:
 *   get:
 *     summary: Retrieves a current authenticated user
 *     description: If there's no authenticated user error message is sent
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, message?:string, payload:IUser}</code>
 */
router.get('/verify',authMiddleware, h(userController.authHandler))

/**
 * @swagger
 * /logout:
 *   post:
 *     summary: Sign outs a user
 *     description: This endpoint allows you to signout a current user.
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IUser|null}</code>
 *       
 */
router.post('/logout', authMiddleware, h(userController.logoutHandler))

/**
 * @swagger
 * /update/password:
 *   patch:
 *     summary: Update user password
 *     description: Allows an authenticated user to update their current password by providing the old and new passwords.
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - oldPassword
 *               - newPassword
 *             properties:
 *               oldPassword:
 *                 type: string
 *                 description: The current password of the user.
 *                 example: OldPass123!
 *               newPassword:
 *                 type: string
 *                 description: The new password to set.
 *                 example: NewPass456!
 *     responses:
 *       200:
 *         description: Password updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Password updated successfully.
 *       400:
 *         description: Bad request (e.g., missing fields or invalid input).
 *       401:
 *         description: Unauthorized (e.g., incorrect old password or invalid token).
 *       500:
 *         description: Internal server error.
 */

router.patch('/update/password', authMiddleware, h(userController.passwordUpdate))
/**
 * @swagger
 * /update/login:
 *   patch:
 *     summary: Update user login (username/email)
 *     description: Allows an authenticated user to change their current login by confirming their password.
 *     tags:
 *       - Resource
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *               - newLogin
 *             properties:
 *               password:
 *                 type: string
 *                 description: Current account password used to authorize the change.
 *                 example: StrongPass123!
 *               newLogin:
 *                 type: string
 *                 description: The new unique login (e.g., username or email) to set.
 *                 example: new.username or user.new@example.com
 *     responses:
 *       200:
 *         description: Login updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Login updated successfully.
 *       400:
 *         description: Bad request (missing/invalid fields).
 *       401:
 *         description: Unauthorized (invalid token or wrong password).
 *       409:
 *         description: Conflict (new login already in use).
 *       422:
 *         description: Unprocessable Entity (login fails format/length rules).
 *       500:
 *         description: Internal server error.
 */

router.patch('/update/login', authMiddleware, h(userController.loginUpdate))

/**
 * @swagger
 * /profile/upload:
 *   patch:
 *     summary: uploads the profile picture
 *     description: This endpoint allows you to upload a new profile picture.
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               picture:
 *                 type: File
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:string}</code>
 *       
 */
router.patch('/profile/upload', authMiddleware, upload.single('picture'),  h(userController.profilePictureHandler))


/**
 * @swagger
 * /cover/upload:
 *   patch:
 *     summary: uploads a cover photos  
 *     description: This endpoint allows you to upload a new cover photo.
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               cover:
 *                 type: File
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:string}</code>
 *       
 */
router.patch('/cover/upload', authMiddleware, upload.single('cover'),  h(userController.coverPictureHandler))
/**
 * @swagger
 * /posts:
 *   post:
 *     summary: creates a new post
 *     description: 
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               photo:
 *                 type: File
 *               photos:
 *                 type: array
 *                 description: Up to 10 photos, shown as a carousel (the first one is the cover)
 *               content:
 *                 type: string
 * 
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IPost}</code>
 *       
 */
router.post(
  '/posts',
  authMiddleware,
  upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'photos', maxCount: MAX_POST_IMAGES }]),
  h(postController.addHandler),
)

/**
 * @swagger
 * /posts/bookmark/:id:
 *   post:
 *     summary: Saves a post for later, or removes it from the saved posts (toggle)
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:"saved"|"unsaved"}</code>
 */
router.post('/posts/bookmark/:id', authMiddleware, privateProfile, h(postController.toggleBookmark))

/**
 * @swagger
 * /bookmarks:
 *   get:
 *     summary: Posts the user saved, most recently saved first
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost[]}</code>
 */
router.get('/bookmarks', authMiddleware, h(postController.getBookmarks))

/**
 * @swagger
 * /posts/react/:id:
 *   post:
 *     summary: like/unlike a post
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.post('/posts/react/:id', authMiddleware, privateProfile,  h(postController.reactPost))

/**
 * @swagger
 * /posts/comment/:id:
 *   post:
 *     summary: add comment to the post 
 *     description: 
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *        application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IComment}</code>
 *       
 */
router.post('/posts/comment/:id', authMiddleware, privateProfile,  h(postController.addComment))

/**
 * @swagger
 * /posts/comment/:id:
 *   delete:
 *     summary: deletes a comment from the spost
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.delete('/posts/comment/:id', authMiddleware,  h(postController.handleDeleteComment))

/**
 * @swagger
 * /posts:
 *   get:
 *     summary: Retrieves all the posts of the current authenticated user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost[]}</code>
 */
router.get('/posts',authMiddleware, h(postController.getAll))

/**
 * @swagger
 * /feed:
 *   get:
 *     summary: Retrieves news feed with posts from followed users
 *     description: Newest posts of the user and the people they follow, one page at a time. Pass <code>?cursor=</code> the <code>nextCursor</code> of the previous page (and optionally <code>limit</code>, 1-50, default 10) for the next one.
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost[], nextCursor:number|null}</code>
 */
router.get('/feed', authMiddleware, h(postController.getFeed))

/**
 * @swagger
 * /hashtag/:hash:
 *   get:
 *     summary: Retrieves all the posts including a given hashtag
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:{IPost[], tags:string[]}</code>
 */
router.get('/hashtag/:hash',authMiddleware, h(postController.getByHash))
/**
 * @swagger
 * /posts/:id:
 *   get:
 *     summary: Retrieves a post by its id
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost}</code>
 */
router.get('/posts/:id', authMiddleware, privateProfile, h(postController.getPost))
/**
 * @swagger
 * /posts/:id:
 *   delete:
 *     summary: removes the post
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string}</code>
 */
router.delete('/posts/:id', authMiddleware, h(postController.handleDelete))

/**
 * @swagger
 * /posts/:id:
 *   patch:
 *     summary: Updates a post
 *     description: Allows the post owner to update the post content
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost}</code>
 */
router.patch('/posts/:id', authMiddleware, h(postController.handleUpdate))

/**
 * @swagger
 * /posts/repost/:id:
 *   post:
 *     summary: Reposts or unreposts a post
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:string}</code>
 */
router.post('/posts/repost/:id', authMiddleware, h(postController.repost))

/**
 * @swagger
 * /trending:
 *   get:
 *     summary: Gets trending posts and hashtags
 *     description: Returns top 10 trending posts and hashtags based on engagement
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:{posts:[], hashtags:[]}}</code>
 */
router.get('/trending', authMiddleware, h(postController.getTrending))

/**
 * @swagger
 * /stories:
 *   post:
 *     summary: Creates a new story
 *     description: Story expires after 24 hours
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               photo:
 *                 type: File
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IStory}</code>
 */
router.post('/stories', authMiddleware, upload.single('photo'), h(postController.addStory))

/**
 * @swagger
 * /stories:
 *   get:
 *     summary: Gets all stories from followed users
 *     description: Returns stories from users you follow, excluding expired ones
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IStory[]}</code>
 */
router.get('/stories', authMiddleware, h(postController.getStories))

// Marks a story as seen by the logged-in user
router.post('/stories/:id/view', authMiddleware, h(postController.viewStory))

// Who has seen one of your own stories
router.get('/stories/:id/viewers', authMiddleware, h(postController.getStoryViewers))

/**
 * @swagger
 * /messages:
 *   post:
 *     summary: Sends a direct message
 *     description: 
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               receiverId:
 *                 type: number
 *               content:
 *                 type: string
 *               photo:
 *                 type: File
 *                 description: Optional; send multipart/form-data to attach it
 *               replyToId:
 *                 type: number
 *                 description: The message this one answers
 *               storyId:
 *                 type: number
 *                 description: The story this message answers
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IMessage}</code>
 */
router.post('/messages', authMiddleware, upload.single('photo'), h(messageController.sendMessage))

/**
 * @swagger
 * /messages/conversations:
 *   get:
 *     summary: Gets all conversations for the authenticated user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IConversation[]}</code>
 */
router.get('/messages/conversations', authMiddleware, h(messageController.getConversations))

/**
 * @swagger
 * /messages/conversation/:otherUserId:
 *   get:
 *     summary: Gets conversation with a specific user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IMessage[]}</code>
 */
router.get('/messages/conversation/:otherUserId', authMiddleware, h(messageController.getConversation))

/**
 * @swagger
 * /messages/read/:otherUserId:
 *   patch:
 *     summary: Marks messages from a user as read
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string}</code>
 */
router.patch('/messages/read/:otherUserId', authMiddleware, h(messageController.markAsRead))

/**
 * @swagger
 * /messages/unread-count:
 *   get:
 *     summary: Number of unread messages for the current user
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:number}</code>
 */
router.get('/messages/unread-count', authMiddleware, h(messageController.getUnreadCount))

/**
 * @swagger
 * /messages/conversation/:otherUserId:
 *   delete:
 *     summary: Deletes the conversation with a user and all its messages
 *     description: <code>?scope=me</code> (default) only for you, <code>?scope=everyone</code> for both people
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:number}</code> (number of deleted messages)
 */
router.delete('/messages/conversation/:otherUserId', authMiddleware, h(messageController.deleteConversation))

/**
 * @swagger
 * /messages/:id:
 *   delete:
 *     summary: Deletes a message
 *     description: <code>?scope=me</code> (default) hides it only for you; <code>?scope=everyone</code> removes it for both people (own messages only)
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string}</code>
 *       403:
 *         description: The message was sent by someone else
 *       404:
 *         description: No such message
 */
router.delete('/messages/:id', authMiddleware, h(messageController.deleteMessage))

/**
 * @swagger
 * /messages/:id/react:
 *   post:
 *     summary: Reacts to a message with an emoji (same emoji again removes it)
 *     tags:
 *       - Resource
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               emoji:
 *                 type: string
 *                 description: One of ❤️ 😂 😮 😢 👍 🔥
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:{emoji:string, userId:number}[]}</code>
 */
router.post('/messages/:id/react', authMiddleware, h(messageController.reactToMessage))

/**
 * @swagger
 * /activity:
 *   get:
 *     summary: Gets activity feed from followed users
 *     description: Returns activity (likes, comments, follows, reposts) from users you follow
 *     tags:
 *       - Resource
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [all, likes, comments, follows, reposts]
 *         description: Filter activity by type
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IActivity[]}</code>
 */
router.get('/activity', authMiddleware, h(activityController.getActivity))


/**
 * @swagger
 * /search/:text:
 *   get:
 *     summary: Retrieves all the users with the text as a start of their names
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IUser[]}</code>
 */
router.get('/search/:text',authMiddleware, h(userController.searchUsers))

/**
 * @swagger
 * /search-all/:text:
 *   get:
 *     summary: Advanced search for users, posts, and hashtags
 *     description: Search across users, posts, and hashtags with optional type filter
 *     tags:
 *       - Resource
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [users, posts, hashtags, all]
 *         description: Filter search results by type
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:{users:[], posts:[], hashtags:[]}}</code>
 */
router.get('/search-all/:text', authMiddleware, h(userController.searchAll))

/**
 * @swagger
 * /discover:
 *   get:
 *     summary: Suggestions for the search page (people to follow, popular hashtags, photos)
 *     tags: [Search]
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:{people:[], posts:[], hashtags:[{tag, count}]}}</code>
 */
router.get('/discover', authMiddleware, h(userController.discover))

/**
 * @swagger
 * /block/:id:
 *   post:
 *     summary: blocks the user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IUser[]}</code>
 */
router.post('/block/:id',authMiddleware, h(userController.block))

/**
 * @swagger
 * /report/:id:
 *   post:
 *     summary: Reports a user
 *     description: 
 *     tags:
 *       - Resource
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: <code>{status:string, message:string}</code>
 */
router.post('/report/:id', authMiddleware, h(userController.report))

/**
 * @swagger
 * /blocked:
 *   get:
 *     summary: Gets list of blocked users
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IUser[]}</code>
 */
router.get('/blocked', authMiddleware, h(userController.getBlocked))
/**
 * @swagger
 * /account/set:
 *   patch:
 *     summary:  changes status of the current account from public to private and contrary
 *     description: This endpoint allows you to upload a new cover photo.
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:string}</code>
 *       
 */
router.patch('/account/set', authMiddleware,  h(userController.changeStatus))

/**
 * @swagger
 * /account/read-receipts:
 *   patch:
 *     summary: Turns read receipts in messages on or off (toggle)
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:1|0}</code>
 */
router.patch('/account/read-receipts', authMiddleware, h(userController.toggleReadReceipts))
/**
 * @swagger
 * /account/:id:
 *   get:
 *     summary: Retrieves account details for the given user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IUser|null}</code>
 */
router.get('/account/:id',authMiddleware, h(userController.getAccount))


/**
 * @swagger
 * /account/follow/:id:
 *   post:
 *     summary: start following, unfollowing to the given user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IUser}</code>
 *       
 */
router.post('/account/follow/:id', authMiddleware,  h(userController.follow))

/**
 * @swagger
 * /account/unfollow/:id:
 *   post:
 *     summary: start unfollowing to the given user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IUser}</code>
 *       
 */


/**
 * @swagger
 * /requests/accept/:id:
 *   patch:
 *     summary: accepts the follow requests of a given user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.patch('/requests/accept/:id', authMiddleware,  h(userController.accept))

/**
 * @swagger
 * /requests/decline/:id:
 *   patch:
 *     summary: declines the follow requests of a given user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.patch('/requests/decline/:id', authMiddleware, h(userController.decline))


/**
 * @swagger
 * /requests:
 *   get:
 *     summary: gets all the requests
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,payload:IUser[]}</code>
 *       
 */
router.get('/requests', authMiddleware, h(userController.getRequests))

/**
 * @swagger
 * /followers:
 *   get:
 *     summary: gets all the followers
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,payload:IUser[]}</code>
 *       
 */
router.get('/followers', authMiddleware, h(userController.getFollowers))

/**
 * @swagger
 * /following:
 *   get:
 *     summary: gets the list of the users whom the authenticated one follows
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string,payload:IUser[]}</code>
 *       
 */
router.get('/following', authMiddleware, h(userController.getFollowings))

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: Gets all notifications for the authenticated user
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:INotification[]}</code>
 */
router.get('/notifications', authMiddleware, h(notificationController.getAll))

/**
 * @swagger
 * /notifications/read/:id:
 *   patch:
 *     summary: Marks a notification as read
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string}</code>
 */
router.patch('/notifications/read/:id', authMiddleware, h(notificationController.markAsRead))

/**
 * @swagger
 * /notifications/read-all:
 *   patch:
 *     summary: Marks all notifications as read
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string}</code>
 */
router.patch('/notifications/read-all', authMiddleware, h(notificationController.markAllAsRead))

/**
 * @swagger
 * /notifications/unread-count:
 *   get:
 *     summary: Gets count of unread notifications
 *     description: 
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:number}</code>
 */
router.get('/notifications/unread-count', authMiddleware, h(notificationController.getUnreadCount))









export default router;
