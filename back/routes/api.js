import { Router } from 'express';
import userController from '../controllers/user.js'
import postController from '../controllers/post.js'
import notificationController from '../controllers/notification.js'
import activityController from '../controllers/activity.js'
import messageController from '../controllers/message.js'
import { authMiddleware, privateProfile } from '../lib/middleware.js';
import multer from 'multer'
import { nanoid } from 'nanoid';
const router = Router();

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, 'public/images')
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + nanoid() + file.originalname
      cb(null, file.fieldname + '-' + uniqueSuffix)
    }
  })
  
  const upload = multer({ storage: storage })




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
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string}</code>
 *       
 */
router.post('/signup', userController.signupHandler)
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
router.post('/login', userController.loginHandler)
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
router.get('/verify',authMiddleware, userController.authHandler)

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
router.post('/logout', authMiddleware, userController.logoutHandler)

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

router.patch('/update/password', authMiddleware, userController.passwordUpdate)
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

router.patch('/update/login', authMiddleware, userController.loginUpdate)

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
router.patch('/profile/upload', authMiddleware, upload.single('picture'),  userController.profilePictureHandler)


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
router.patch('/cover/upload', authMiddleware, upload.single('cover'),  userController.coverPictureHandler)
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
 *               content:
 *                 type: string
 * 
 *     responses:
 *       200:
 *         description: <code>{status:string,message?:string, payload:IPost}</code>
 *       
 */
router.post('/posts', authMiddleware, upload.single('photo'),  postController.addHandler)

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
router.post('/posts/react/:id', authMiddleware, privateProfile,  postController.reactPost)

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
router.post('/posts/comment/:id', authMiddleware, privateProfile,  postController.addComment)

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
router.delete('/posts/comment/:id', authMiddleware,  postController.handleDeleteComment)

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
router.get('/posts',authMiddleware, postController.getAll)

/**
 * @swagger
 * /feed:
 *   get:
 *     summary: Retrieves news feed with posts from followed users
 *     description: Returns all posts from users that the authenticated user follows, sorted by date
 *     tags:
 *       - Resource
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IPost[]}</code>
 */
router.get('/feed', authMiddleware, postController.getFeed)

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
router.get('/hashtag/:hash',authMiddleware, postController.getByHash)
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
router.get('/posts/:id', authMiddleware, privateProfile, postController.getPost)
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
router.delete('/posts/:id', authMiddleware, postController.handleDelete)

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
router.patch('/posts/:id', authMiddleware, postController.handleUpdate)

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
router.post('/posts/repost/:id', authMiddleware, postController.repost)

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
router.get('/trending', authMiddleware, postController.getTrending)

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
router.post('/stories', authMiddleware, upload.single('photo'), postController.addStory)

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
router.get('/stories', authMiddleware, postController.getStories)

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
 *     responses:
 *       200:
 *         description: <code>{status:string, payload:IMessage}</code>
 */
router.post('/messages', authMiddleware, messageController.sendMessage)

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
router.get('/messages/conversations', authMiddleware, messageController.getConversations)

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
router.get('/messages/conversation/:otherUserId', authMiddleware, messageController.getConversation)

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
router.patch('/messages/read/:otherUserId', authMiddleware, messageController.markAsRead)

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
router.get('/activity', authMiddleware, activityController.getActivity)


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
router.get('/search/:text',authMiddleware, userController.searchUsers)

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
router.get('/search-all/:text', authMiddleware, userController.searchAll)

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
router.post('/block/:id',authMiddleware, userController.block)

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
router.post('/report/:id', authMiddleware, userController.report)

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
router.get('/blocked', authMiddleware, userController.getBlocked)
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
router.patch('/account/set', authMiddleware,  userController.changeStatus)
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
router.get('/account/:id',authMiddleware, userController.getAccount)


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
router.post('/account/follow/:id', authMiddleware,  userController.follow)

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
router.patch('/requests/accept/:id', authMiddleware,  userController.accept)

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
router.patch('/requests/decline/:id', authMiddleware, userController.decline)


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
router.get('/requests', authMiddleware, userController.getRequests)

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
router.get('/followers', authMiddleware, userController.getFollowers)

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
router.get('/following', authMiddleware, userController.getFollowings)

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
router.get('/notifications', authMiddleware, notificationController.getAll)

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
router.patch('/notifications/read/:id', authMiddleware, notificationController.markAsRead)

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
router.patch('/notifications/read-all', authMiddleware, notificationController.markAllAsRead)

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
router.get('/notifications/unread-count', authMiddleware, notificationController.getUnreadCount)









export default router;
