// Demo data for the whole application.
//
//   pnpm db:seed
//
// Creates a set of demo accounts with posts, likes, comments, reposts, follows,
// follow requests, stories, messages, notifications, a block and a report, so
// that no page of the site is empty. Accounts that already exist are kept and
// get connected to the demo accounts (followers, requests, messages, ...).
//
// Safe to run again: the demo accounts are removed (everything they own goes
// with them) and created from scratch. Real accounts are never deleted.
//
// Log in with:  alex / demo1234   (every other demo account: password123)

import '../lib/env.js'
import bcrypt from 'bcrypt'
import { PrismaClient } from '../generated/prisma/index.js'

// Bulk work goes through the direct (non-pooled) connection.
const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL })

const DEMO_LOGIN = 'alex'
const DEMO_PASSWORD = 'demo1234'
const SEED_PASSWORD = 'password123'
const STORY_DAYS = 30 // long-lived so the Stories page stays populated for demos

const HOUR = 3600
const NOW = Math.floor(Date.now() / 1000)
const ago = hours => NOW - Math.round(hours * HOUR)

const portrait = (group, n) => `https://randomuser.me/api/portraits/${group}/${n}.jpg`
const photo = (key, width = 900, height = 900) => `https://picsum.photos/seed/${key}/${width}/${height}`

// Deterministic pseudo-random numbers, so every run produces the same data.
let state = 20261209
const random = () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = list => list[Math.floor(random() * list.length)]
const sample = (list, count) => {
    const pool = [...list]
    const result = []
    while (pool.length && result.length < count) {
        result.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
    }
    return result
}

/** login, name, surname, portrait, private?, posts: [text, hasPhoto, hoursAgo] */
const PEOPLE = [
    {
        login: DEMO_LOGIN, name: 'Alex', surname: 'Morgan', picture: portrait('men', 32), password: DEMO_PASSWORD,
        posts: [
            ['First week of the new project is done. Shipping small, learning fast. #buildinpublic #webdev', true, 2],
            ['Morning run along the river before the city wakes up. #running #morning', true, 20],
            ['What is the one tool you could not work without? Mine is still a plain notebook. #productivity', false, 46],
            ['Weekend in the mountains. No signal, no problem. #travel #nature', true, 96],
            ['Finally fixed the bug that had been hiding for three days. It was a missing await. #webdev #javascript', false, 170],
        ],
    },
    {
        login: 'mariam.sargsyan', name: 'Mariam', surname: 'Sargsyan', picture: portrait('women', 44),
        posts: [
            ['Golden hour over Yerevan never gets old. #yerevan #photography', true, 1],
            ['New lens, first test shots from the old town. #photography #streetphoto', true, 30],
            ['Printing photos again instead of leaving them on a drive. Highly recommend. #photography', false, 75],
            ['Lake Sevan at sunrise. Worth the 5am alarm. #travel #armenia #nature', true, 150],
        ],
    },
    {
        login: 'davit.hakobyan', name: 'Davit', surname: 'Hakobyan', picture: portrait('men', 45),
        posts: [
            ['Refactored 600 lines into 120 today. Deleting code is the best feature. #webdev #javascript', false, 4],
            ['Desk setup, winter edition. #setup #productivity', true, 52],
            ['Reading about database indexes on a Friday night. Living the dream. #postgres #webdev', false, 110],
            ['Team hackathon, 24 hours, one working prototype. #buildinpublic #hackathon', true, 200],
        ],
    },
    {
        login: 'ani.petrosyan', name: 'Ani', surname: 'Petrosyan', picture: portrait('women', 65),
        posts: [
            ['Tried a new pour-over recipe this morning. 15g coffee, 250g water, patience. #coffee #morning', true, 3],
            ['Sunday market haul. Everything on this table cost less than a takeaway. #food #cooking', true, 28],
            ['Homemade lavash, attempt number four. Getting closer. #cooking #armenia', true, 90],
            ['Which cafe in the city has the best flat white? Asking for research purposes. #coffee', false, 180],
        ],
    },
    {
        login: 'narek.grigoryan', name: 'Narek', surname: 'Grigoryan', picture: portrait('men', 22),
        posts: [
            ['Summit of Aragats this weekend. Legs are gone, view was worth it. #hiking #armenia #nature', true, 8],
            ['Trail shoes after 400 km. They have earned their retirement. #running #hiking', true, 60],
            ['Planning a three-day route through Dilijan. Any tips? #hiking #travel', false, 130],
        ],
    },
    {
        login: 'lilit.avetisyan', name: 'Lilit', surname: 'Avetisyan', picture: portrait('women', 12),
        posts: [
            ['Finished the brand refresh I have been working on since autumn. #design #branding', true, 6],
            ['Colour study from this week. Limiting the palette makes everything easier. #design #illustration', true, 40],
            ['Good design is mostly removing things. #design', false, 100],
            ['Sketchbook pages from the train. #illustration #travel', true, 220],
        ],
    },
    {
        login: 'tigran.manukyan', name: 'Tigran', surname: 'Manukyan', picture: portrait('men', 67),
        posts: [
            ['Band rehearsal ran three hours over. Nobody complained. #music #guitar', true, 12],
            ['Found this record in a box at the flea market. #music #vinyl', true, 70],
            ['Learning a new piece every month this year. January is done. #music', false, 160],
        ],
    },
    {
        login: 'sona.karapetyan', name: 'Sona', surname: 'Karapetyan', picture: portrait('women', 28),
        posts: [
            ['Book club pick for this month is 400 pages. Wish me luck. #books #reading', true, 5],
            ['Rainy afternoon, tea, and nowhere to be. #reading #morning', true, 55],
            ['Three books that changed how I think about work. Thread below. #books #productivity', false, 125],
            ['The library reopened after the renovation and it is beautiful. #books #yerevan', true, 240],
        ],
    },
    {
        login: 'arman.hovhannisyan', name: 'Arman', surname: 'Hovhannisyan', picture: portrait('men', 81),
        posts: [
            ['Match day. First game of the season under the lights. #football #sport', true, 10],
            ['5 km in under 22 minutes. New personal best. #running #sport', false, 65],
            ['Coaching the kids team on Saturdays is the best part of my week. #football', true, 140],
        ],
    },
    {
        login: 'elen.vardanyan', name: 'Elen', surname: 'Vardanyan', picture: portrait('women', 90),
        posts: [
            ['Lisbon in three days: trams, tiles, and too many pastries. #travel #photography', true, 7],
            ['Packing list for a week with only a backpack. #travel', false, 85],
            ['The view from the hostel roof this morning. #travel #morning', true, 190],
        ],
    },
    {
        login: 'hayk.simonyan', name: 'Hayk', surname: 'Simonyan', picture: portrait('men', 11), isPrivate: 1,
        posts: [
            ['Quiet weekend at the cabin. #nature', true, 15],
            ['Woodworking project, week three. The table finally has legs. #diy', true, 120],
        ],
    },
    {
        login: 'nare.danielyan', name: 'Nare', surname: 'Danielyan', picture: portrait('women', 50), isPrivate: 1,
        posts: [
            ['Family dinner, everyone at one table for the first time this year. #family', true, 18],
            ['New chapter starts on Monday. #life', false, 105],
        ],
    },
    {
        login: 'gor.martirosyan', name: 'Gor', surname: 'Martirosyan', picture: portrait('men', 36),
        posts: [
            ['Built my first mechanical keyboard. Loud, heavy, perfect. #setup #diy', true, 9],
            ['Game night with the old university group. #games #friends', true, 80],
            ['Side project idea number 47. This one might actually ship. #buildinpublic', false, 210],
        ],
    },
    {
        login: 'promo.deals', name: 'Promo', surname: 'Deals', picture: portrait('lego', 3),
        posts: [['Limited offer!!! Follow for daily discounts. #deals', false, 300]],
    },
]

const SEED_LOGINS = PEOPLE.map(person => person.login)
const SPAM_LOGIN = 'promo.deals'

const COMMENTS = [
    'This is great.', 'Love this!', 'Where was this taken?', 'Saving this for later.', 'So true.',
    'Congrats, well deserved.', 'Need to try this.', 'What a view.', 'Tell me more about this.',
    'Could not agree more.', 'Nice work!', 'Adding this to my list.', 'Looks amazing.',
    'How long did it take?', 'Great shot.', 'Inspiring, thanks for sharing.', 'Count me in next time.',
]

const CONVERSATIONS = [
    ['mariam.sargsyan', [
        [1, 'Hey! Are you coming to the photo walk on Saturday?', 30],
        [0, 'Yes, planning to. What time does it start?', 29],
        [1, 'Ten at the Cascade. Bring the wide lens.', 28.5],
        [0, 'Perfect, see you there.', 28],
        [1, 'Also, I sent you the edits from last week. Have a look when you can.', 1.5],
    ]],
    ['davit.hakobyan', [
        [0, 'Did you get a chance to look at the pull request?', 50],
        [1, 'Reviewing it now. Two small comments, otherwise good.', 49],
        [0, 'Thanks, fixing them tonight.', 48],
        [1, 'Merged. Nice work on the tests.', 5],
        [1, 'Coffee tomorrow to plan the next sprint?', 0.5],
    ]],
    ['ani.petrosyan', [
        [1, 'I found the cafe I was telling you about. Flat white of the year.', 80],
        [0, 'Send me the address!', 79],
        [1, 'Abovyan street, next to the bookshop.', 78],
        [0, 'Going there this weekend. Thanks!', 77],
    ]],
    ['narek.grigoryan', [
        [1, 'Dilijan route is set. Three days, two huts. You in?', 26],
        [0, 'Tempting. Which dates?', 25],
        [1, 'Last weekend of the month.', 3],
    ]],
    ['lilit.avetisyan', [
        [0, 'The new logo looks fantastic. Congratulations!', 6],
        [1, 'Thank you! It took forty versions to get there.', 5.5],
    ]],
]

async function removeSeedAccounts() {
    const candidates = await prisma.user.findMany({ where: { login: { in: SEED_LOGINS } } })
    const seedIds = []
    for (const user of candidates) {
        const person = PEOPLE.find(p => p.login === user.login)
        // Only delete accounts created by this script: the password must still be the seed one.
        if (await bcrypt.compare(person.password || SEED_PASSWORD, user.password || '')) {
            seedIds.push(user.id)
        } else {
            throw new Error(`An account with the login "${user.login}" already exists and was not created by the seed. Nothing was changed.`)
        }
    }
    if (seedIds.length) {
        await prisma.session.deleteMany({ where: { userId: { in: seedIds } } })
        await prisma.user.deleteMany({ where: { id: { in: seedIds } } })
    }
    return seedIds.length
}

async function main() {
    const removed = await removeSeedAccounts()
    const existingUsers = await prisma.user.findMany({ orderBy: { id: 'asc' } })

    // ── Accounts ────────────────────────────────────────────────
    const seedHash = await bcrypt.hash(SEED_PASSWORD, 10)
    const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10)
    const users = {}
    for (const [index, person] of PEOPLE.entries()) {
        users[person.login] = await prisma.user.create({
            data: {
                name: person.name,
                surname: person.surname,
                login: person.login,
                password: person.password ? demoHash : seedHash,
                isPrivate: person.isPrivate || 0,
                picture: person.picture,
                cover: person.login === SPAM_LOGIN ? null : photo(`sn-cover-${index}`, 1200, 400),
            },
        })
    }
    const demo = users[DEMO_LOGIN]
    const spam = users[SPAM_LOGIN]
    const members = PEOPLE.filter(p => p.login !== SPAM_LOGIN).map(p => users[p.login])
    const publicMembers = members.filter(user => !user.isPrivate)
    const others = members.filter(user => user.id !== demo.id)

    // ── Follows ─────────────────────────────────────────────────
    const followPairs = new Set()
    const follow = (from, to) => {
        if (from !== to) followPairs.add(`${from}:${to}`)
    }
    const isFollowing = (from, to) => followPairs.has(`${from}:${to}`)

    // Demo follows most people (including one private account) and most follow back.
    const demoFollows = ['mariam.sargsyan', 'davit.hakobyan', 'ani.petrosyan', 'narek.grigoryan', 'lilit.avetisyan', 'tigran.manukyan', 'sona.karapetyan', 'elen.vardanyan', 'hayk.simonyan']
    demoFollows.forEach(login => follow(demo.id, users[login].id))
    ;['mariam.sargsyan', 'davit.hakobyan', 'ani.petrosyan', 'narek.grigoryan', 'lilit.avetisyan', 'sona.karapetyan', 'arman.hovhannisyan', 'hayk.simonyan', 'nare.danielyan']
        .forEach(login => follow(users[login].id, demo.id))
    // Everyone else follows four or five other members.
    others.forEach(user => sample(others.filter(o => o.id !== user.id), 4 + Math.floor(random() * 2)).forEach(target => follow(user.id, target.id)))

    // ── Posts ───────────────────────────────────────────────────
    let photoIndex = 0
    const posts = await prisma.post.createManyAndReturn({
        data: PEOPLE.flatMap(person =>
            person.posts.map(([title, hasPhoto, hoursAgo]) => ({
                title,
                picture: hasPhoto ? photo(`sn-post-${photoIndex++}`) : null,
                userId: users[person.login].id,
                createdAt: ago(hoursAgo),
            }))
        ),
    })
    const memberPosts = posts.filter(post => post.userId !== spam.id)

    // Who may react to a post: anyone for public authors, followers only for private ones.
    const authorOf = Object.fromEntries(members.map(user => [user.id, user]))
    const audience = post => {
        const author = authorOf[post.userId]
        return members.filter(user => user.id !== author.id && (!author.isPrivate || isFollowing(user.id, author.id)))
    }
    // A reaction happens some time after the post, never in the future.
    const after = post => Math.min(NOW - 60, post.createdAt + 300 + Math.floor(random() * Math.max(600, (NOW - post.createdAt) * 0.8)))

    // ── Likes, comments, reposts ────────────────────────────────
    const likes = []
    const comments = []
    const reposts = []
    for (const post of memberPosts) {
        const people = audience(post)
        sample(people, 2 + Math.floor(random() * 7)).forEach(user => likes.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
        sample(people, Math.floor(random() * 4)).forEach(user => comments.push({ postId: post.id, userId: user.id, content: pick(COMMENTS), createdAt: after(post) }))
        if (!authorOf[post.userId].isPrivate) {
            sample(people, random() < 0.45 ? 1 + Math.floor(random() * 2) : 0).forEach(user => reposts.push({ postId: post.id, userId: user.id, createdAt: after(post) }))
        }
    }
    // The demo account has reacted to things too, so its own buttons show both states.
    const feedPosts = memberPosts.filter(post => post.userId !== demo.id && isFollowing(demo.id, post.userId))
    sample(feedPosts, 10).forEach(post => {
        if (!likes.some(like => like.postId === post.id && like.userId === demo.id)) likes.push({ postId: post.id, userId: demo.id, createdAt: after(post) })
    })
    sample(feedPosts.filter(post => !authorOf[post.userId].isPrivate), 3).forEach(post => {
        if (!reposts.some(repost => repost.postId === post.id && repost.userId === demo.id)) reposts.push({ postId: post.id, userId: demo.id, createdAt: after(post) })
    })
    comments.sort((a, b) => a.createdAt - b.createdAt)

    // ── Requests, blocks, reports ───────────────────────────────
    const requests = []
    const request = (from, to) => {
        if (from !== to && !isFollowing(from, to) && !requests.some(r => r.userId === from && r.requests === to)) requests.push({ userId: from, requests: to })
    }
    ;['tigran.manukyan', 'elen.vardanyan', 'gor.martirosyan'].forEach(login => request(users[login].id, demo.id))
    request(demo.id, users['nare.danielyan'].id)
    ;['hayk.simonyan', 'nare.danielyan'].forEach(login => sample(publicMembers.filter(u => u.id !== demo.id), 3).forEach(user => request(user.id, users[login].id)))

    const blocks = [{ user: demo.id, blocked: spam.id }]
    const reports = [{ reporterId: demo.id, reportedUserId: spam.id, reason: 'Spam', createdAt: ago(40) }]

    // ── Stories ─────────────────────────────────────────────────
    const stories = []
    const storyAuthors = [DEMO_LOGIN, 'mariam.sargsyan', 'davit.hakobyan', 'ani.petrosyan', 'narek.grigoryan', 'lilit.avetisyan', 'tigran.manukyan', 'sona.karapetyan', 'elen.vardanyan', 'arman.hovhannisyan', 'gor.martirosyan']
    storyAuthors.forEach((login, index) => {
        const count = 1 + (index % 3)
        for (let i = 0; i < count; i++) {
            stories.push({
                userId: users[login].id,
                picture: photo(`sn-story-${index}-${i}`, 720, 1280),
                createdAt: ago(1 + index * 1.5 + i * 0.5),
                expiresAt: NOW + STORY_DAYS * 24 * HOUR,
            })
        }
    })

    // ── Messages ────────────────────────────────────────────────
    const messages = []
    CONVERSATIONS.forEach(([login, lines]) => {
        const other = users[login]
        lines.forEach(([fromOther, content, hoursAgo], index) => {
            const isLast = index === lines.length - 1
            messages.push({
                senderId: fromOther ? other.id : demo.id,
                receiverId: fromOther ? demo.id : other.id,
                content,
                createdAt: ago(hoursAgo),
                // Recent incoming messages are still unread.
                read: fromOther && hoursAgo < 4 && isLast ? 0 : 1,
            })
        })
    })

    // ── Existing (real) accounts get connected to the demo network ─
    const legacyPosts = []
    for (const user of existingUsers) {
        const friends = sample(publicMembers, 6)
        friends.slice(0, 5).forEach(friend => follow(user.id, friend.id))
        friends.slice(1, 5).forEach(friend => follow(friend.id, user.id))
        sample(members.filter(m => !isFollowing(m.id, user.id)), 2).forEach(m => request(m.id, user.id))
        blocks.push({ user: user.id, blocked: spam.id })

        const [first, second] = friends
        messages.push(
            { senderId: first.id, receiverId: user.id, content: 'Hey! Good to see you here. How is it going?', createdAt: ago(20), read: 1 },
            { senderId: user.id, receiverId: first.id, content: 'All good, thanks! Just getting set up.', createdAt: ago(19), read: 1 },
            { senderId: first.id, receiverId: user.id, content: 'Let me know if you want to catch up this week.', createdAt: ago(2), read: 0 },
            { senderId: second.id, receiverId: user.id, content: 'Loved your last post!', createdAt: ago(6), read: 0 },
        )

        const count = await prisma.post.count({ where: { userId: user.id } })
        if (!count) {
            legacyPosts.push(
                { title: 'Hello everyone! Happy to be here. #hello', picture: null, userId: user.id, createdAt: ago(36) },
                { title: 'A good day for a walk in the city. #morning #yerevan', picture: photo(`sn-legacy-${user.id}`), userId: user.id, createdAt: ago(12) },
            )
        }
    }
    if (legacyPosts.length) await prisma.post.createMany({ data: legacyPosts })

    // Demo accounts react to a few posts of every existing account.
    for (const user of existingUsers) {
        const own = await prisma.post.findMany({ where: { userId: user.id }, orderBy: { id: 'desc' }, take: 3 })
        const fans = members.filter(m => isFollowing(m.id, user.id))
        own.forEach(post => {
            const base = { ...post, createdAt: post.createdAt ?? ago(24) }
            sample(fans, 3).forEach(fan => likes.push({ postId: post.id, userId: fan.id, createdAt: after(base) }))
            sample(fans, 1).forEach(fan => comments.push({ postId: post.id, userId: fan.id, content: pick(COMMENTS), createdAt: after(base) }))
        })
    }

    // ── Write everything ────────────────────────────────────────
    // Spread over the last 20 days, oldest first, the newest about an hour ago (never in the future)
    const followSpanHours = 24 * 20
    const follows = [...followPairs].map((pair, index, all) => {
        const [userId, target] = pair.split(':').map(Number)
        return { userId, follows: target, createdAt: ago(1 + (followSpanHours - 1) * (1 - index / all.length)) }
    })
    await prisma.follow.createMany({ data: follows })
    await prisma.like.createMany({ data: likes })
    await prisma.comment.createMany({ data: comments })
    await prisma.repost.createMany({ data: reposts })
    await prisma.request.createMany({ data: requests })
    await prisma.block.createMany({ data: blocks })
    await prisma.report.createMany({ data: reports })
    await prisma.story.createMany({ data: stories })
    await prisma.message.createMany({ data: messages })

    // ── Notifications mirror what actually happened ─────────────
    const allPosts = await prisma.post.findMany({ select: { id: true, userId: true } })
    const postOwner = Object.fromEntries(allPosts.map(post => [post.id, post.userId]))
    const recipients = new Set([...members.map(m => m.id), ...existingUsers.map(u => u.id)])
    const notifications = []
    const notify = (type, row, postId) => {
        const userId = postId ? postOwner[postId] : row.follows
        if (!recipients.has(userId) || userId === row.userId) return
        // The newest ones (last 12 hours) are still unread.
        notifications.push({ userId, fromUserId: row.userId, type, postId: postId ?? null, createdAt: row.createdAt, read: NOW - row.createdAt < 12 * HOUR ? 0 : 1 })
    }
    likes.forEach(like => notify('like', like, like.postId))
    comments.forEach(comment => notify('comment', comment, comment.postId))
    reposts.forEach(repost => notify('repost', repost, repost.postId))
    follows.forEach(row => notify('follow', row))

    // Every account should have at least a couple of unread notifications.
    for (const userId of recipients) {
        const mine = notifications.filter(n => n.userId === userId).sort((a, b) => b.createdAt - a.createdAt)
        mine.slice(0, 3).forEach(n => {
            n.read = 0
        })
    }
    await prisma.notification.createMany({ data: notifications })

    console.log(`Seed finished${removed ? ' (previous demo data replaced)' : ''}.`)
    console.table({
        'demo accounts': PEOPLE.length,
        'existing accounts connected': existingUsers.length,
        posts: posts.length + legacyPosts.length,
        follows: follows.length,
        likes: likes.length,
        comments: comments.length,
        reposts: reposts.length,
        requests: requests.length,
        stories: stories.length,
        messages: messages.length,
        notifications: notifications.length,
    })
    console.log(`\nLog in with  ${DEMO_LOGIN} / ${DEMO_PASSWORD}   (other demo accounts: <login> / ${SEED_PASSWORD})`)
}

main()
    .catch(err => {
        console.error(err.message)
        process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
