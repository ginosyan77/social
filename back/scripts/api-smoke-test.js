// End-to-end check of every API endpoint against a running server.
//
//   pnpm --filter social run test:api            (server must be running, default http://localhost:4002)
//   API_URL=http://localhost:4010 node scripts/api-smoke-test.js
//
// Creates two temporary accounts, exercises every feature with them and
// removes them (and their uploads) at the end.

import '../lib/env.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import prisma from '../lib/prisma.js'

const API = process.env.API_URL || `http://localhost:${process.env.PORT || 4002}`
const IMAGES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images')
const stamp = Date.now().toString(36)

// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

let passed = 0
const failures = []
const check = (name, condition, detail = '') => {
    if (condition) {
        passed++
    } else {
        failures.push(`${name}${detail ? ' -> ' + detail : ''}`)
        console.log(`  FAIL ${name} ${detail}`)
    }
}

/** A tiny HTTP client that keeps its own cookie, i.e. one logged-in browser. */
const client = () => {
    let cookie = ''
    const call = async (method, url, { json, form } = {}) => {
        const headers = cookie ? { cookie } : {}
        let body
        if (json) {
            headers['content-type'] = 'application/json'
            body = JSON.stringify(json)
        } else if (form) {
            body = new FormData()
            for (const [key, value] of Object.entries(form)) {
                if (value && value.buffer) body.append(key, new Blob([value.buffer], { type: value.type }), value.name)
                else body.append(key, value)
            }
        }
        const res = await fetch(API + url, { method, headers, body })
        const setCookie = res.headers.getSetCookie?.() || []
        setCookie.forEach(line => {
            if (line.startsWith('token=')) cookie = line.split(';')[0] === 'token=' ? '' : line.split(';')[0]
        })
        let data = null
        try {
            data = await res.json()
        } catch {
            /* not JSON */
        }
        return { status: res.status, data, payload: data?.payload }
    }
    return {
        get: url => call('GET', url),
        post: (url, options) => call('POST', url, options),
        patch: (url, options) => call('PATCH', url, options),
        del: url => call('DELETE', url),
    }
}

const image = (name = 'test.png') => ({ buffer: PNG, type: 'image/png', name })

async function run() {
    const a = client()
    const b = client()
    const anon = client()
    const loginA = `smoke_a_${stamp}`
    const loginB = `smoke_b_${stamp}`
    let r

    console.log(`Testing ${API}\n`)

    // ── Auth ────────────────────────────────────────────────────
    r = await anon.get('/verify')
    check('verify without login is rejected', r.status === 403)
    r = await anon.post('/signup', { json: { name: 'A', surname: '', login: loginA, password: 'secret12' } })
    check('signup validates empty fields', r.status === 400 && r.data?.message)
    r = await anon.post('/signup', { json: { name: 'A', surname: 'B', login: loginA, password: '123' } })
    check('signup validates short password', r.status === 400)
    r = await a.post('/signup', { json: { name: 'Smoke', surname: "O'Brien", login: loginA, password: 'secret12' } })
    check('signup A', r.status === 200 && r.data?.status === 'ok', JSON.stringify(r.data))
    r = await a.get('/verify')
    const userA = r.payload
    check('signup logs the user in', r.status === 200 && userA?.name === 'Smoke' && Array.isArray(userA.followers) && Array.isArray(userA.following))
    check('verify never exposes the password', userA && !('password' in userA))
    r = await anon.post('/signup', { json: { name: 'X', surname: 'Y', login: loginA, password: 'secret12' } })
    check('signup rejects a taken login', r.status === 400)
    r = await b.post('/signup', { json: { name: 'Second', surname: 'Tester', login: loginB, password: 'secret12' } })
    check('signup B', r.data?.status === 'ok')
    const userB = (await b.get('/verify')).payload

    r = await anon.post('/login', { json: { login: loginA, password: 'wrong-password' } })
    check('login rejects a wrong password', r.status === 404 && r.data?.message)
    r = await anon.post('/login', { json: { login: 'nobody_' + stamp, password: 'secret12' } })
    check('login rejects an unknown login', r.status === 404)
    r = await a.post('/logout')
    check('logout', r.data?.status === 'ok')
    check('logout ends the session', (await a.get('/verify')).status === 403)
    r = await a.post('/login', { json: { login: loginA, password: 'secret12' } })
    check('login', r.status === 200 && r.data?.status === 'ok')
    check('login starts a session', (await a.get('/verify')).status === 200)

    // ── Posts ───────────────────────────────────────────────────
    r = await a.post('/posts', { form: { content: '' } })
    check('empty post is rejected', r.status === 400)
    r = await a.post('/posts', { form: { content: `It's a text-only post #smoke${stamp}` } })
    const textPost = r.payload
    check('create text-only post', r.status === 200 && textPost?.id && textPost.picture === null && textPost.title.startsWith("It's"), JSON.stringify(r.data))
    r = await a.post('/posts', { form: { content: `Photo post #smoke${stamp} #photo`, photo: image() } })
    const photoPost = r.payload
    check('create post with photo', r.status === 200 && photoPost?.picture?.startsWith('/images/'), JSON.stringify(r.data))
    check('new post has createdAt, likes, comments', photoPost && photoPost.createdAt > 0 && Array.isArray(photoPost.likes) && Array.isArray(photoPost.comments))
    if (photoPost?.picture) {
        const file = await fetch(API + photoPost.picture)
        check('uploaded photo is served', file.status === 200 && file.headers.get('content-type')?.includes('image'))
    }
    r = await a.post('/posts', { form: { content: 'not an image', photo: { buffer: Buffer.from('hello'), type: 'text/plain', name: 'note.txt' } } })
    check('non-image upload is rejected', r.status === 400 && r.data?.message)

    r = await a.get('/posts')
    check('list own posts (newest first)', r.payload?.length === 2 && r.payload[0].id === photoPost.id)
    r = await a.patch(`/posts/${textPost.id}`, { json: { title: `Edited text #smoke${stamp}` } })
    check('edit post', r.payload?.title?.startsWith('Edited'), JSON.stringify(r.data))
    r = await b.patch(`/posts/${textPost.id}`, { json: { title: 'hacked' } })
    check("cannot edit someone else's post", r.data?.status === 'error')
    r = await b.del(`/posts/${textPost.id}`)
    check("cannot delete someone else's post", r.data?.status === 'error')
    r = await a.get(`/posts/${photoPost.id}`)
    check('get single post', r.payload?.id === photoPost.id && r.payload.author?.id === userA.id)
    r = await a.get('/posts/99999999')
    check('missing post is reported', r.data?.status === 'error')

    // ── Reactions (B on A's post) ───────────────────────────────
    r = await b.post(`/posts/react/${photoPost.id}`)
    check('like', r.payload === 'liked')
    r = await b.get(`/posts/${photoPost.id}`)
    check('like is visible on the post', r.payload?.isLiked === true && r.payload.likes.some(u => u.id === userB.id) && r.payload.likesCount === 1)
    r = await b.post(`/posts/react/${photoPost.id}`)
    check('unlike', r.payload === 'unliked')
    await b.post(`/posts/react/${photoPost.id}`)

    r = await b.post(`/posts/comment/${photoPost.id}`, { json: { text: '   ' } })
    check('empty comment is rejected', r.status === 400)
    r = await b.post(`/posts/comment/${photoPost.id}`, { json: { text: "Nice one, isn't it?" } })
    const comment = r.payload
    check('add comment', comment?.id && comment.content === "Nice one, isn't it?" && comment.user?.id === userB.id, JSON.stringify(r.data))
    r = await b.post(`/posts/comment/${photoPost.id}`, { json: { text: 'Second comment' } })
    const comment2 = r.payload
    r = await a.get(`/posts/${photoPost.id}`)
    check('comments are listed with their authors', r.payload?.comments?.length === 2 && r.payload.comments[0].user?.name === 'Second')
    r = await b.del(`/posts/comment/${comment.id}`)
    check('author deletes own comment', r.data?.status === 'ok')
    r = await a.del(`/posts/comment/${comment2.id}`)
    check('post owner deletes a comment', r.data?.status === 'ok')
    r = await b.post(`/posts/comment/${photoPost.id}`, { json: { text: 'Staying comment' } })

    r = await b.post(`/posts/repost/${photoPost.id}`)
    check('repost', r.payload === 'reposted')
    r = await b.get(`/posts/${photoPost.id}`)
    check('repost is visible on the post', r.payload?.isReposted === true && r.payload.repostsCount === 1)
    r = await b.post(`/posts/repost/${photoPost.id}`)
    check('undo repost', r.payload === 'unreposted')
    await b.post(`/posts/repost/${photoPost.id}`)

    // ── Follow (public) ─────────────────────────────────────────
    r = await a.post(`/account/follow/${userA.id}`)
    check('cannot follow yourself', r.status === 400)
    r = await b.post(`/account/follow/${userA.id}`)
    check('follow a public account', r.data?.message === 'following')
    r = await b.get('/following')
    check('following list', r.payload?.some(u => u.id === userA.id && u.isYouFollowing === true))
    r = await a.get('/followers')
    check('followers list', r.payload?.some(u => u.id === userB.id && u.isYouFollowing === false && u.isFollowingYou === true))
    r = await b.get('/feed')
    const inFeed = r.payload?.find(p => p.id === photoPost.id)
    check("feed shows followed user's posts", Boolean(inFeed) && inFeed.author?.id === userA.id && inFeed.isLiked === true && inFeed.hashtags.includes('#photo'))
    r = await b.get(`/account/${userA.id}`)
    check('account page of a followed user', r.payload?.connection?.following === true && r.payload.posts?.length === 2 && r.payload.followers?.length === 1 && r.payload.available === true)
    r = await b.get(`/account/${userB.id}`)
    check('own id on the account endpoint is an error', r.data?.status === 'error')
    r = await b.get('/account/99999999')
    check('unknown account returns null', r.status === 200 && r.payload === null)

    // ── Notifications (A received like, comment, repost, follow) ─
    r = await a.get('/notifications/unread-count')
    check('unread notification count', r.payload === 4, `got ${r.payload}`)
    r = await a.get('/notifications')
    const notifications = r.payload || []
    check('notifications list', notifications.length === 4 && ['like', 'comment', 'repost', 'follow'].every(type => notifications.some(n => n.type === type)))
    check('notifications carry sender and post', notifications.every(n => n.fromUser?.id === userB.id) && notifications.find(n => n.type === 'like')?.post?.id === photoPost.id)
    r = await a.patch(`/notifications/read/${notifications[0]?.id}`)
    check('mark one notification read', r.data?.status === 'ok' && (await a.get('/notifications/unread-count')).payload === 3)
    r = await b.patch(`/notifications/read/${notifications[1]?.id}`)
    check("cannot mark someone else's notification", r.data?.status === 'error')
    r = await a.patch('/notifications/read-all')
    check('mark all notifications read', r.data?.status === 'ok' && (await a.get('/notifications/unread-count')).payload === 0)

    // ── Discover ────────────────────────────────────────────────
    r = await b.get(`/hashtag/smoke${stamp}`)
    check('hashtag page', r.payload?.length === 2 && r.payload.every(p => p.author?.id === userA.id))
    r = await b.get(`/hashtag/smoke${stamp.slice(0, -1)}`)
    check('hashtag matches whole tags only', r.payload?.length === 0)
    r = await a.get('/trending')
    check('trending', Array.isArray(r.payload?.posts) && r.payload.posts.length > 0 && Array.isArray(r.payload.hashtags) && r.payload.posts[0].author && typeof r.payload.posts[0].score === 'number', JSON.stringify(r.data).slice(0, 200))
    r = await a.get(`/search/${loginB}`)
    check('search users by login', r.payload?.length === 1 && r.payload[0].id === userB.id && r.payload[0].isFollowingYou === true && !('login' in r.payload[0]))
    r = await a.get('/search/SECOND')
    check('search users is case-insensitive', r.payload?.some(u => u.id === userB.id))
    r = await b.get(`/search-all/smoke${stamp}?type=all`)
    check('search everything', r.payload?.posts?.length === 2 && r.payload.hashtags?.includes(`#smoke${stamp}`) && Array.isArray(r.payload.users), JSON.stringify(r.data).slice(0, 200))
    r = await b.get(`/search-all/smoke${stamp}?type=hashtags`)
    check('search by type', r.payload?.posts?.length === 0 && r.payload.hashtags?.length === 1)
    r = await a.get("/search/o'br")
    check('search copes with quotes', r.status === 200)

    // ── Activity (A follows B to see B's activity) ──────────────
    await a.post(`/account/follow/${userB.id}`)
    r = await a.get('/activity?type=all')
    check('activity feed', r.payload?.some(x => x.type === 'like') && r.payload.some(x => x.type === 'comment' && x.comment?.content) && r.payload.some(x => x.type === 'repost'), JSON.stringify(r.data).slice(0, 300))
    r = await a.get('/activity?type=likes')
    check('activity filter', r.payload?.length > 0 && r.payload.every(x => x.type === 'like'))

    // ── Private accounts and requests ───────────────────────────
    r = await b.post(`/account/follow/${userA.id}`)
    check('unfollow', r.data?.message === 'unfollowed')
    r = await a.patch('/account/set')
    check('switch to private', r.payload === 1)
    check('privacy is stored', (await a.get('/verify')).payload?.isPrivate === 1)
    r = await b.get(`/account/${userA.id}`)
    check('private account hides posts', r.payload?.posts?.length === 0 && r.payload.connection.following === false)
    r = await b.post(`/posts/react/${photoPost.id}`)
    check('cannot react to a private post', r.data?.status === 'error')
    r = await b.get(`/hashtag/smoke${stamp}`)
    check('private posts are hidden from hashtag pages', r.payload?.length === 0)
    r = await b.post(`/account/follow/${userA.id}`)
    check('follow request to a private account', r.data?.message === 'requested')
    r = await b.get(`/account/${userA.id}`)
    check('account shows the pending request', r.payload?.connection?.requested === true)
    r = await b.post(`/account/follow/${userA.id}`)
    check('cancel follow request', r.data?.message === 'cancelled')
    await b.post(`/account/follow/${userA.id}`)
    r = await a.get('/requests')
    let request = r.payload?.find(x => x.user?.id === userB.id)
    check('incoming requests list', Boolean(request))
    r = await b.patch(`/requests/accept/${request?.id}`)
    check("cannot accept someone else's request", r.data?.status === 'error')
    r = await a.patch(`/requests/decline/${request?.id}`)
    check('decline request', r.data?.message === 'declined' && (await a.get('/requests')).payload.every(x => x.user?.id !== userB.id))
    await b.post(`/account/follow/${userA.id}`)
    request = (await a.get('/requests')).payload?.find(x => x.user?.id === userB.id)
    r = await a.patch(`/requests/accept/${request?.id}`)
    check('accept request', r.data?.message === 'accepted')
    r = await b.get(`/account/${userA.id}`)
    check('accepted follower sees the private account', r.payload?.connection?.following === true && r.payload.posts?.length === 2)
    r = await a.patch('/account/set')
    check('switch back to public', r.payload === 0)

    // ── Messages ────────────────────────────────────────────────
    r = await a.post('/messages', { json: { receiverId: userB.id, content: '' } })
    check('empty message is rejected', r.status === 400)
    r = await a.post('/messages', { json: { receiverId: userB.id, content: "Hi, it's me" } })
    check('send message', r.payload?.id && r.payload.sender?.id === userA.id && r.payload.receiver?.id === userB.id && r.payload.read === 0, JSON.stringify(r.data))
    await b.post('/messages', { json: { receiverId: userA.id, content: 'Hello back' } })
    await b.post('/messages', { json: { receiverId: userA.id, content: 'Second line' } })
    r = await a.get('/messages/conversations')
    const conversation = r.payload?.find(c => c.user?.id === userB.id)
    check('conversation list', conversation?.unreadCount === 2 && conversation.lastMessage?.content === 'Second line', JSON.stringify(conversation))
    r = await a.get(`/messages/conversation/${userB.id}`)
    check('conversation thread, oldest first', r.payload?.length === 3 && r.payload[0].content === "Hi, it's me" && r.payload[2].content === 'Second line')
    r = await a.get('/messages/unread-count')
    check('unread message count', r.payload === 2, JSON.stringify(r.data))
    check('unread count needs a login', (await anon.get('/messages/unread-count')).status === 403)
    r = await a.patch(`/messages/read/${userB.id}`)
    check('mark conversation read', r.data?.status === 'ok' && (await a.get('/messages/conversations')).payload.find(c => c.user.id === userB.id).unreadCount === 0)

    // ── Stories ─────────────────────────────────────────────────
    r = await a.post('/stories', { form: {} })
    check('story without a picture is rejected', r.status === 400)
    r = await a.post('/stories', { form: { photo: image('story.png') } })
    const story = r.payload
    check('create story', story?.id && story.picture?.startsWith('/images/') && story.expiresAt > story.createdAt && story.user?.id === userA.id, JSON.stringify(r.data))
    r = await b.get('/stories')
    check('stories of followed users', r.payload?.some(group => group.user?.id === userA.id && group.stories.length === 1))
    r = await a.get('/stories')
    check('own stories come first', r.payload?.[0]?.user?.id === userA.id)
    check('unread count is 0 after reading', (await a.get('/messages/unread-count')).payload === 0)

    // Story duration, seen state and viewers
    check('story has the default duration', story?.duration === 6, String(story?.duration))
    r = await a.post('/stories', { form: { photo: image('story2.png'), duration: '12' } })
    const timed = r.payload
    check('story keeps the chosen duration', timed?.duration === 12, JSON.stringify(r.data))
    r = await a.post('/stories', { form: { photo: image('story3.png'), duration: '999' } })
    check('story duration is limited to 30 seconds', r.payload?.duration === 30, String(r.payload?.duration))
    r = await a.post('/stories', { form: { photo: image('story4.png'), duration: 'abc' } })
    check('invalid story duration falls back to the default', r.payload?.duration === 6, String(r.payload?.duration))
    const groupOfA = async () => (await b.get('/stories')).payload?.find(group => group.user?.id === userA.id)
    check('new stories are unseen', (await groupOfA())?.stories.every(item => item.seen === false))
    r = await b.post(`/stories/${timed.id}/view`)
    check('mark story as seen', r.data?.status === 'ok' && r.payload?.seen === true, JSON.stringify(r.data))
    await b.post(`/stories/${timed.id}/view`)
    check('seen state is returned', (await groupOfA())?.stories.find(item => item.id === timed.id)?.seen === true)
    r = await a.get(`/stories/${timed.id}/viewers`)
    check('author sees who viewed (once per viewer)', r.payload?.length === 1 && r.payload[0].id === userB.id, JSON.stringify(r.data))
    r = await a.get('/stories')
    check('own story has a view count', r.payload?.[0]?.stories.find(item => item.id === timed.id)?.viewsCount === 1)
    r = await b.get(`/stories/${timed.id}/viewers`)
    check('others cannot see the viewers', r.data?.status === 'error')
    r = await b.post('/stories/99999999/view')
    check('viewing a missing story fails', r.data?.status === 'error' || r.status >= 400)

    // Discover (the search page before a query)
    r = await a.get('/discover')
    check('discover returns people, posts and hashtags', Array.isArray(r.payload?.people) && Array.isArray(r.payload?.posts) && Array.isArray(r.payload?.hashtags), JSON.stringify(r.data).slice(0, 200))
    check('discover never suggests yourself or people you follow', r.payload?.people.every(p => p.id !== userA.id && !p.isYouFollowing))
    check('discover people have no password', r.payload?.people.every(p => !('password' in p)))
    check('discover photos all have a picture', r.payload?.posts.every(p => p.picture && typeof p.likesCount === 'number'))
    check('discover needs a login', (await anon.get('/discover')).status === 403)

    // ── Profile settings ────────────────────────────────────────
    r = await a.patch('/profile/upload', { form: { picture: image('avatar.png') } })
    check('upload profile picture', r.payload?.startsWith('/images/') && (await a.get('/verify')).payload.picture === r.payload, JSON.stringify(r.data))
    r = await a.patch('/cover/upload', { form: { cover: image('cover.png') } })
    check('upload cover', r.payload?.startsWith('/images/') && (await a.get('/verify')).payload.cover === r.payload)
    r = await a.patch('/profile/upload', { form: {} })
    check('profile upload without a file is rejected', r.status === 400)
    r = await a.patch('/update/password', { json: { oldPassword: 'nope', newPassword: 'newsecret12' } })
    check('change password needs the old one', r.status === 401)
    r = await a.patch('/update/password', { json: { oldPassword: 'secret12', newPassword: 'short' } })
    check('change password validates length', r.status === 400)
    r = await a.patch('/update/password', { json: { oldPassword: 'secret12', newPassword: 'newsecret12' } })
    check('change password', r.status === 200 && r.data?.status === 'success')
    r = await a.patch('/update/login', { json: { newLogin: loginB, password: 'newsecret12' } })
    check('change login rejects a taken login', r.status === 409)
    r = await a.patch('/update/login', { json: { newLogin: loginA + '_new', password: 'newsecret12' } })
    check('change login', r.status === 200 && r.data?.status === 'success')
    r = await anon.post('/login', { json: { login: loginA + '_new', password: 'newsecret12' } })
    check('login with the new login and password', r.status === 200)

    // ── Report and block ────────────────────────────────────────
    r = await b.post(`/report/${userA.id}`, { json: { reason: 'Test report' } })
    check('report user', r.data?.status === 'ok')
    r = await b.post(`/report/${userA.id}`, { json: { reason: 'Again' } })
    check('duplicate report is refused', r.data?.status === 'error')
    r = await a.post(`/block/${userB.id}`)
    check('block user', r.data?.message === 'blocked')
    r = await a.get('/blocked')
    check('blocked list', r.payload?.some(u => u.id === userB.id))
    r = await b.get(`/account/${userA.id}`)
    check('blocked user cannot see the account', r.payload?.available === false && r.payload.connection.blockedMe === true && r.payload.posts.length === 0)
    r = await b.post('/messages', { json: { receiverId: userA.id, content: 'Are you there?' } })
    check('blocked user cannot send messages', r.status === 403)
    r = await b.post(`/account/follow/${userA.id}`)
    check('blocked user cannot follow', r.status === 403)
    check('block removes the follow connection', (await a.get('/followers')).payload.every(u => u.id !== userB.id))
    check('blocked user is hidden from search', (await a.get(`/search/${loginB}`)).payload.length === 0)
    r = await a.post(`/block/${userB.id}`)
    check('unblock user', r.data?.message === 'unblocked' && r.payload?.id === userB.id && r.payload.available === true)

    // ── Delete ──────────────────────────────────────────────────
    r = await a.del(`/posts/${textPost.id}`)
    check('delete post', r.data?.status === 'ok' && (await a.get('/posts')).payload.length === 1)

    r = await anon.get('/no-such-route')
    check('unknown route answers 404 JSON', r.status === 404 && r.data?.status === 'error')

    return [userA?.id, userB?.id].filter(Boolean)
}

async function cleanup(ids) {
    if (!ids.length) return
    const pictures = [
        ...(await prisma.post.findMany({ where: { userId: { in: ids } }, select: { picture: true } })).map(x => x.picture),
        ...(await prisma.story.findMany({ where: { userId: { in: ids } }, select: { picture: true } })).map(x => x.picture),
        ...(await prisma.user.findMany({ where: { id: { in: ids } }, select: { picture: true, cover: true } })).flatMap(x => [x.picture, x.cover]),
    ]
    await prisma.user.deleteMany({ where: { id: { in: ids } } })
    pictures.filter(p => p?.startsWith('/images/')).forEach(p => fs.rmSync(path.join(IMAGES_DIR, path.basename(p)), { force: true }))
}

let ids = []
try {
    ids = await run()
} catch (err) {
    failures.push('test run crashed: ' + err.message)
    console.error(err)
    ids = (await prisma.user.findMany({ where: { login: { contains: stamp } }, select: { id: true } })).map(u => u.id)
} finally {
    await cleanup(ids)
    await prisma.$disconnect()
}

console.log(`\n${passed} passed, ${failures.length} failed`)
if (failures.length) {
    failures.forEach(f => console.log(' - ' + f))
    process.exitCode = 1
}
