// Extra demo data: a full, lived-in account for the project owner plus more
// content across the whole site.
//
//   pnpm db:seed:rich            (run after `pnpm db:seed`)
//
// Only adds data. Safe to run again: everything this script created earlier
// (recognised by the "sn-rich-" picture keys and its own message texts) is
// replaced, and existing follows / likes are never duplicated.

import '../lib/env.js'
import { PrismaClient } from '../generated/prisma/index.js'

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL })

const OWNER_LOGIN = process.env.SEED_OWNER_LOGIN || 'gurgenginosyan1@gmail.com'
const TAG = 'sn-rich-'
const STORY_DAYS = 30
// Old sign-ups stored the strings "null" / "undefined" instead of an empty picture
const missing = value => !value || value === 'null' || value === 'undefined'

const HOUR = 3600
const NOW = Math.floor(Date.now() / 1000)
const ago = hours => NOW - Math.round(hours * HOUR)
const photo = (key, width = 900, height = 900) => `https://picsum.photos/seed/${TAG}${key}/${width}/${height}`

let state = 77001
const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (min, max) => min + Math.floor(random() * (max - min + 1))
const pick = list => list[Math.floor(random() * list.length)]
const sample = (list, count) => {
    const pool = [...list]
    const result = []
    while (pool.length && result.length < count) result.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
    return result
}

// [text, hours ago]: every post gets a photo
const OWNER_POSTS = [
    ['Shipped the new version of the social network tonight. Dark and light themes, stories, messages. #webdev #react', 2],
    ['Morning run along the Hrazdan gorge. Best way to start a day of coding. #morning #yerevan', 9],
    ['Refactored the whole backend to Prisma. Fewer queries, far less code. #nodejs #prisma #webdev', 20],
    ['Sunset from the Cascade never gets old. #yerevan #sunset', 31],
    ['Weekend in Dilijan. No laptop, just forest. #travel #armenia #hiking', 52],
    ['Coffee, notebook, and a list of bugs to close. #coffee #productivity', 75],
    ['Design is how it works, not only how it looks. Spent the day on spacing and type. #design #ui', 98],
    ['Lake Sevan in early winter. Cold, quiet, perfect. #armenia #travel #photography', 126],
    ['First time presenting my coursework to the whole group. It went well! #university #webdev', 150],
    ['Late night debugging session finally paid off. The bug was one missing await. #javascript #coding', 175],
    ['Garni temple and the symphony of stones. #armenia #photography #travel', 220],
    ['New desk setup. Minimal, warm, and no cables in sight. #setup #productivity', 268],
    ['Reading about database indexing this week. Small change, huge speedup. #postgres #webdev', 320],
    ['Tatev monastery above the clouds. #armenia #travel #photography', 400],
]

// Three more photo posts for every demo member, written by topic
const MEMBER_POSTS = [
    'Golden hour on the way home. #photography #yerevan',
    'Small wins add up. Finished the thing I kept postponing. #productivity',
    'Sunday market finds. #weekend #yerevan',
    'A slow morning and a strong coffee. #coffee #morning',
    'New trail, same mountains. #hiking #armenia',
    'Sketches from this week. Still rough, but getting there. #design #ui',
    'Notes from a great talk about frontend performance. #webdev #react',
    'Rainy day, warm light, good book. #weekend',
    'Trying a new recipe tonight. Wish me luck. #food',
    'The view was worth every step. #travel #armenia #photography',
    'Rewrote it three times. The third one is finally simple. #coding #javascript',
    'City lights after the rain. #yerevan #photography',
]

const COMMENTS = [
    'This is great.', 'Love this!', 'Where was this taken?', 'Saving this for later.', 'So true.',
    'Congrats, well deserved.', 'Need to try this.', 'What a view.', 'Tell me more about this.',
    'Could not agree more.', 'Nice work!', 'Adding this to my list.', 'Looks amazing.',
    'How long did it take?', 'Great shot.', 'Inspiring, thanks for sharing.', 'Count me in next time.',
    'The light in this one is perfect.', 'You always find the best places.', 'Proud of you!',
    'This made my day.', 'Teach me how you did this.', 'Beautiful colors.', 'Take me with you next time.',
    'Exactly what I needed to read today.', 'Clean and simple. Well done.',
]

const OWNER_COMMENTS = [
    'Great shot, where is this?', 'Love the colors here.', 'Well said.', 'We should go together next time.',
    'This is really good work.', 'Congratulations!', 'Saving this one.', 'Looks delicious.',
    'Nice, how long did the hike take?', 'So calm. I need a day like this.',
]

// [from other?, text, hours ago]
const CONVERSATIONS = [
    ['alex', [
        [1, 'Gurgen, the new design looks really premium. Did you do it all yourself?', 30],
        [0, 'Thank you! Yes, dark and light themes both. Took a few evenings.', 29.5],
        [1, 'The story viewer is my favorite part.', 29],
        [0, 'Mine too. You can set how many seconds each story stays.', 28.5],
        [1, 'Nice touch. Are you presenting it on Friday?', 3],
        [1, 'If you want, I can test it before the demo.', 0.4],
    ]],
    ['mariam.sargsyan', [
        [1, 'Are you joining the photo walk on Saturday?', 50],
        [0, 'Yes! What time?', 49],
        [1, 'Ten at the Cascade. Bring your camera.', 48.5],
        [0, 'Perfect. I will bring the 35mm.', 48],
        [1, 'I just sent you the photos from Sevan, have a look.', 1.2],
    ]],
    ['davit.hakobyan', [
        [0, 'Davit, can you review my Prisma migration when you have time?', 26],
        [1, 'Sure, send me the link.', 25.5],
        [0, 'Sent. It adds story views and durations.', 25],
        [1, 'Looks clean. One small note about the index, otherwise approve.', 22],
        [0, 'Fixed it. Thanks a lot!', 21],
        [1, 'Anytime. Coffee next week?', 2],
    ]],
    ['ani.petrosyan', [
        [1, 'Found a new cafe on Abovyan street. Best flat white in town.', 72],
        [0, 'Send me the address!', 71],
        [1, 'Next to the bookshop. Let us go on Sunday.', 70],
        [0, 'Sunday works. Around noon?', 69],
        [1, 'Noon it is.', 68],
    ]],
    ['narek.grigoryan', [
        [1, 'Dilijan route is ready. Three days, two huts. You in?', 96],
        [0, 'Very tempting. Which dates?', 95],
        [1, 'Last weekend of the month.', 94],
        [0, 'I am in. I will bring the stove.', 90],
        [1, 'Great. I will share the packing list tonight.', 5],
    ]],
    ['lilit.avetisyan', [
        [0, 'Lilit, could you look at my color palette? Gold on black.', 120],
        [1, 'Send it over. I love that combination.', 119],
        [0, 'Sent a screenshot.', 118],
        [1, 'The contrast is great. Maybe soften the gold a little in light mode.', 117],
        [0, 'Good idea, I made it bronze there. Thank you!', 116],
    ]],
    ['tigran.manukyan', [
        [1, 'Football on Thursday evening, we need one more player.', 14],
        [0, 'Count me in. Same field?', 13.5],
        [1, 'Same field, 19:30.', 13],
    ]],
    ['sona.karapetyan', [
        [1, 'Your Tatev photo is stunning. Which lens?', 200],
        [0, 'Thank you! Just the phone, honestly.', 199],
        [1, 'No way. Then you have a good eye.', 198],
    ]],
    ['elen.vardanyan', [
        [0, 'Elen, do you still have the notes from the database lecture?', 44],
        [1, 'Yes, sending them now.', 43],
        [0, 'You saved me. Thanks!', 42.5],
        [1, 'Good luck with the exam!', 6],
    ]],
    ['gor.martirosyan', [
        [1, 'Hey, saw your project in the group chat. Really impressive.', 8],
        [0, 'Thanks, Gor! Still polishing a few things.', 7.5],
        [1, 'Let me know if you need a tester.', 0.8],
    ]],
]
const MESSAGE_TEXTS = CONVERSATIONS.flatMap(([, lines]) => lines.map(line => line[1]))

async function main() {
    const owner = await prisma.user.findFirst({ where: { login: OWNER_LOGIN } })
    if (!owner) throw new Error(`No account with the login "${OWNER_LOGIN}". Nothing was changed.`)

    const alex = await prisma.user.findFirst({ where: { login: 'alex' } })
    if (!alex) throw new Error('The demo accounts are missing. Run `pnpm db:seed` first.')
    // Demo members are the accounts created by the main seed (ids from "alex" upwards, without the spam one)
    const members = await prisma.user.findMany({ where: { id: { gte: alex.id }, login: { not: 'promo.deals' } }, orderBy: { id: 'asc' } })
    const byLogin = Object.fromEntries(members.map(user => [user.login, user]))
    const publicMembers = members.filter(user => !user.isPrivate)
    const everyone = await prisma.user.findMany({ where: { login: { not: 'promo.deals' } }, orderBy: { id: 'asc' } })
    const locals = everyone.filter(user => user.id < alex.id && user.id !== owner.id)

    // ── Remove what an earlier run created ──────────────────────
    await prisma.post.deleteMany({ where: { picture: { contains: TAG } } })
    await prisma.story.deleteMany({ where: { picture: { contains: TAG } } })
    await prisma.message.deleteMany({
        where: { content: { in: MESSAGE_TEXTS }, OR: [{ senderId: owner.id }, { receiverId: owner.id }] },
    })
    await prisma.comment.deleteMany({ where: { userId: owner.id, content: { in: OWNER_COMMENTS } } })

    // ── Profile pictures and covers where they are missing ──────
    if (missing(owner.cover)) await prisma.user.update({ where: { id: owner.id }, data: { cover: photo('owner-cover', 1200, 400) } })
    if (missing(owner.picture)) await prisma.user.update({ where: { id: owner.id }, data: { picture: photo('owner-avatar', 400, 400) } })
    for (const user of locals) {
        const data = {}
        if (missing(user.picture)) data.picture = photo(`avatar-${user.id}`, 400, 400)
        if (missing(user.cover)) data.cover = photo(`cover-${user.id}`, 1200, 400)
        if (Object.keys(data).length) await prisma.user.update({ where: { id: user.id }, data })
    }

    // ── Follows ─────────────────────────────────────────────────
    const existingFollows = await prisma.follow.findMany({ select: { userId: true, follows: true } })
    const followSet = new Set(existingFollows.map(row => `${row.userId}:${row.follows}`))
    const newFollows = []
    const follow = (from, to, hoursAgo) => {
        const key = `${from}:${to}`
        if (from === to || followSet.has(key)) return
        followSet.add(key)
        newFollows.push({ userId: from, follows: to, createdAt: ago(hoursAgo) })
    }
    const isFollowing = (from, to) => followSet.has(`${from}:${to}`)

    // The owner follows every demo member (private ones too) and everybody follows back.
    members.forEach((user, index) => follow(owner.id, user.id, 400 - index * 20))
    members.forEach((user, index) => follow(user.id, owner.id, index < 4 ? 1 + index * 2.5 : 380 - index * 18))
    locals.forEach((user, index) => {
        follow(user.id, owner.id, 30 + index * 9)
        if (!user.isPrivate) follow(owner.id, user.id, 200 + index * 7)
    })
    // A denser network between everybody else.
    everyone.filter(user => user.id !== owner.id).forEach(user => {
        sample(publicMembers.filter(m => m.id !== user.id), 4).forEach(target => follow(user.id, target.id, int(40, 600)))
    })

    // ── Posts ───────────────────────────────────────────────────
    const ownerPosts = await prisma.post.createManyAndReturn({
        data: OWNER_POSTS.map(([title, hoursAgo], index) => ({
            title, picture: photo(`owner-post-${index}`), userId: owner.id, createdAt: ago(hoursAgo),
        })),
    })
    let memberPostIndex = 0
    const memberPosts = await prisma.post.createManyAndReturn({
        data: members.flatMap(user =>
            sample(MEMBER_POSTS, 3).map(title => ({
                title, picture: photo(`member-post-${memberPostIndex++}`), userId: user.id, createdAt: ago(int(1, 240) + random()),
            }))
        ),
    })

    // ── Likes, comments, reposts ────────────────────────────────
    const userById = Object.fromEntries(everyone.map(user => [user.id, user]))
    const audience = post => {
        const author = userById[post.userId]
        return everyone.filter(user => user.id !== author.id && (!author.isPrivate || isFollowing(user.id, author.id)))
    }
    const after = post => Math.min(NOW - 60, post.createdAt + 300 + Math.floor(random() * Math.max(600, (NOW - post.createdAt) * 0.8)))

    const likes = []
    const comments = []
    const reposts = []
    for (const post of ownerPosts) {
        const people = audience(post)
        sample(people, int(9, 22)).forEach(user => likes.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
        sample(people, int(3, 7)).forEach(user => comments.push({ postId: post.id, userId: user.id, content: pick(COMMENTS), createdAt: after(post) }))
        sample(people, int(0, 3)).forEach(user => reposts.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
    }
    for (const post of memberPosts) {
        const people = audience(post).filter(user => user.id !== owner.id)
        sample(people, int(3, 14)).forEach(user => likes.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
        sample(people, int(1, 4)).forEach(user => comments.push({ postId: post.id, userId: user.id, content: pick(COMMENTS), createdAt: after(post) }))
        if (!userById[post.userId].isPrivate) {
            sample(people, random() < 0.4 ? 1 : 0).forEach(user => reposts.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
        }
    }

    // The owner is active too: likes, comments and reposts on other people's posts.
    const othersPosts = await prisma.post.findMany({
        where: { userId: { in: members.map(m => m.id) } }, select: { id: true, userId: true, createdAt: true },
    })
    const ownerLiked = new Set((await prisma.like.findMany({ where: { userId: owner.id }, select: { postId: true } })).map(l => l.postId))
    const ownerReposted = new Set((await prisma.repost.findMany({ where: { userId: owner.id }, select: { postId: true } })).map(r => r.postId))
    const withTime = post => ({ ...post, createdAt: post.createdAt ?? ago(48) })
    sample(othersPosts, 30).forEach(post => {
        if (!ownerLiked.has(post.id)) likes.push({ postId: post.id, userId: owner.id, createdAt: after(withTime(post)) })
    })
    sample(othersPosts, 10).forEach((post, index) => {
        comments.push({ postId: post.id, userId: owner.id, content: OWNER_COMMENTS[index % OWNER_COMMENTS.length], createdAt: after(withTime(post)) })
    })
    sample(othersPosts.filter(post => !userById[post.userId].isPrivate), 5).forEach(post => {
        if (!ownerReposted.has(post.id)) reposts.push({ postId: post.id, userId: owner.id, createdAt: after(withTime(post)) })
    })
    comments.sort((a, b) => a.createdAt - b.createdAt)

    // ── Stories ─────────────────────────────────────────────────
    const expiresAt = NOW + STORY_DAYS * 24 * HOUR
    const storyRows = [
        { userId: owner.id, picture: photo('owner-story-0', 720, 1280), createdAt: ago(1), expiresAt, duration: 10 },
        { userId: owner.id, picture: photo('owner-story-1', 720, 1280), createdAt: ago(4), expiresAt, duration: 7 },
        { userId: owner.id, picture: photo('owner-story-2', 720, 1280), createdAt: ago(9), expiresAt, duration: 15 },
    ]
    members.forEach((user, index) => {
        for (let i = 0; i < 1 + (index % 2); i++) {
            storyRows.push({
                userId: user.id, picture: photo(`story-${user.id}-${i}`, 720, 1280),
                createdAt: ago(0.5 + index * 0.8 + i * 0.4), expiresAt, duration: pick([5, 6, 8, 10, 12]),
            })
        }
    })
    locals.filter(user => !user.isPrivate).forEach((user, index) => {
        storyRows.push({ userId: user.id, picture: photo(`story-${user.id}-0`, 720, 1280), createdAt: ago(2 + index), expiresAt, duration: 6 })
    })
    const stories = await prisma.story.createManyAndReturn({ data: storyRows })

    // Followers have watched the owner's stories; the owner has watched about a third of the others.
    const views = []
    const ownerFollowers = everyone.filter(user => isFollowing(user.id, owner.id))
    for (const story of stories) {
        if (story.userId === owner.id) {
            sample(ownerFollowers, int(8, 16)).forEach(user => views.push({ storyId: story.id, userId: user.id, createdAt: Math.min(NOW - 30, story.createdAt + int(60, 3000)) }))
        } else {
            const fans = everyone.filter(user => user.id !== owner.id && isFollowing(user.id, story.userId))
            sample(fans, int(1, 6)).forEach(user => views.push({ storyId: story.id, userId: user.id, createdAt: Math.min(NOW - 30, story.createdAt + int(60, 3000)) }))
            if (isFollowing(owner.id, story.userId) && random() < 0.35) views.push({ storyId: story.id, userId: owner.id, createdAt: NOW - int(60, 1800) })
        }
    }

    // ── Messages ────────────────────────────────────────────────
    const messages = []
    CONVERSATIONS.forEach(([login, lines]) => {
        const other = byLogin[login]
        if (!other) return
        // Trailing incoming messages from the last six hours are still unread
        let unreadFrom = lines.length
        while (unreadFrom > 0 && lines[unreadFrom - 1][0] && lines[unreadFrom - 1][2] < 6) unreadFrom--
        lines.forEach(([fromOther, content, hoursAgo], index) => {
            messages.push({
                senderId: fromOther ? other.id : owner.id,
                receiverId: fromOther ? owner.id : other.id,
                content,
                createdAt: ago(hoursAgo),
                read: index >= unreadFrom ? 0 : 1,
            })
        })
    })

    // ── Write ───────────────────────────────────────────────────
    await prisma.follow.createMany({ data: newFollows })
    await prisma.like.createMany({ data: likes })
    await prisma.comment.createMany({ data: comments })
    await prisma.repost.createMany({ data: reposts })
    await prisma.storyView.createMany({ data: views, skipDuplicates: true })
    await prisma.message.createMany({ data: messages })

    // ── Notifications mirror what happened ──────────────────────
    const allPosts = await prisma.post.findMany({ select: { id: true, userId: true } })
    const postOwner = Object.fromEntries(allPosts.map(post => [post.id, post.userId]))
    const notifications = []
    const notify = (type, row, postId) => {
        const userId = postId ? postOwner[postId] : row.follows
        if (!userId || userId === row.userId) return
        notifications.push({ userId, fromUserId: row.userId, type, postId: postId ?? null, createdAt: row.createdAt, read: NOW - row.createdAt < 10 * HOUR ? 0 : 1 })
    }
    likes.forEach(like => notify('like', like, like.postId))
    comments.forEach(comment => notify('comment', comment, comment.postId))
    reposts.forEach(repost => notify('repost', repost, repost.postId))
    newFollows.forEach(row => notify('follow', row))
    await prisma.notification.createMany({ data: notifications })

    const count = where => notifications.filter(where).length
    console.log(`Extra data added for ${owner.name} ${owner.surname} (${owner.login}).`)
    console.table({
        'owner posts': ownerPosts.length,
        'member posts': memberPosts.length,
        'new follows': newFollows.length,
        likes: likes.length,
        comments: comments.length,
        reposts: reposts.length,
        stories: stories.length,
        'story views': views.length,
        messages: messages.length,
        notifications: notifications.length,
        'owner notifications': count(n => n.userId === owner.id),
        'owner unread': count(n => n.userId === owner.id && !n.read),
    })
}

main()
    .catch(err => {
        console.error(err.message)
        process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
