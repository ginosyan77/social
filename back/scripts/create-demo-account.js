/**
 * Creates a demo account and populates all sections with sample data.
 * Usage: node scripts/create-demo-account.js
 */

import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import '../lib/helpers.js';
import db from '../models/init.js';
import userModel from '../models/user.js';
import followModel from '../models/follow.js';
import postModel from '../models/post.js';
import likesModel from '../models/likes.js';
import commentsModel from '../models/comments.js';
import repostModel from '../models/repost.js';
import storyModel from '../models/story.js';
import messageModel from '../models/message.js';
import notificationModel from '../models/notification.js';
import requestModel from '../models/request.js';
import sessionModel from '../models/session.js';
import { ensureDemoImages } from './demo-images.mjs';

export const DEMO_LOGIN = 'demo';
export const DEMO_PASSWORD = 'Demo2025!';

function insertWithNulls(table, obj) {
    const keys = Object.keys(obj);
    const values = Object.values(obj);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
    return db.prepare(sql).run(...values);
}

const DEMO_USER = {
    name: 'Դեմո',
    surname: 'Օգտատեր',
    login: DEMO_LOGIN,
    password: DEMO_PASSWORD,
    isPrivate: 1,
};

const SUPPORT_USERS = [
    { name: 'Աննա', surname: 'Պետրոսյան', login: 'anna_demo', password: 'test123456', isPrivate: 0 },
    { name: 'Դավիթ', surname: 'Հարությունյան', login: 'davit_demo', password: 'test123456', isPrivate: 0 },
    { name: 'Մարիա', surname: 'Գրիգորյան', login: 'maria_demo', password: 'test123456', isPrivate: 1 },
    { name: 'Արման', surname: 'Սարգսյան', login: 'arman_demo', password: 'test123456', isPrivate: 1 },
    { name: 'Լիլիթ', surname: 'Մկրտչյան', login: 'lilit_demo', password: 'test123456', isPrivate: 0 },
    { name: 'Տիգրան', surname: 'Վարդանյան', login: 'tigran_demo', password: 'test123456', isPrivate: 1 },
    { name: 'Նարե', surname: 'Խաչատրյան', login: 'nare_demo', password: 'test123456', isPrivate: 0 },
    { name: 'Հովհաննես', surname: 'Ավետիսյան', login: 'hovhannes_demo', password: 'test123456', isPrivate: 1 },
];

const DEMO_POSTS = [
    { title: 'Բարև բոլորին! Սա demo հաշիվն է #hello #demo #social', withImage: true },
    { title: 'Կիսվում եմ իմ օրվա մտքերով #thoughts #life #share', withImage: true },
    { title: 'Նոր նախագիծ սկսեցի #project #coding #work #demo', withImage: false },
    { title: 'Գեղեցիկ օր է այսօր #beautiful #day #weather #nature', withImage: true },
    { title: 'Կարդում եմ հետաքրքիր գիրք #books #reading #learning', withImage: false },
    { title: 'Զբոսանք այգում #walk #park #relax #demo', withImage: true },
    { title: 'Նոր երաժշտություն #music #discover #trending', withImage: true },
    { title: 'Կոդ գրելու օր #coding #programming #tech #demo', withImage: false },
];

const SUPPORT_POSTS = [
    { title: 'Բարև բոլորին! #hello #greetings', withImage: true },
    { title: 'Այսօր գեղեցիկ օր է #weather #beautiful', withImage: true },
    { title: 'Նոր նախագիծ #project #work #coding', withImage: false },
    { title: 'Կիսվում եմ մտքերով #thoughts #life', withImage: true },
    { title: 'Լուսանկարներ բնությունից #nature #photography', withImage: true },
    { title: 'Կարդում եմ գիրք #books #reading', withImage: false },
];

const COMMENTS = [
    'Շատ հետաքրքիր է!',
    'Համաձայն եմ',
    'Գեղեցիկ է',
    'Շնորհակալություն',
    'Հիանալի',
    'Լավ գաղափար',
];

const MESSAGES = [
    'Բարև, ինչպես ես?',
    'Հետաքրքիր է քո պրոֆիլը',
    'Կարո՞ղ ենք ընկերանալ',
    'Շնորհակալություն հետևելու համար',
    'Ինչ նորություններ ունես?',
];

async function ensureUser(data) {
    const existing = userModel.findOne({ login: data.login });
    if (existing) {
        return existing;
    }
    const hashedPassword = await bcrypt.hash(data.password, 10);
    userModel.insert({
        name: data.name,
        surname: data.surname,
        login: data.login,
        password: hashedPassword,
        isPrivate: data.isPrivate ?? 0,
        cover: null,
        picture: null,
    });
    return userModel.findOne({ login: data.login });
}

async function ensureDemoUser() {
    let demo = userModel.findOne({ login: DEMO_LOGIN });
    if (demo) {
        const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);
        userModel.update({ id: demo.id }, { isPrivate: 1 });
        userModel.update({ id: demo.id }, { password: hashed });
        demo = userModel.findOne({ id: demo.id });
        console.log(`  ℹ️  Demo user exists (ID ${demo.id}), password reset`);
        return demo;
    }
    const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);
    userModel.insert({
        name: DEMO_USER.name,
        surname: DEMO_USER.surname,
        login: DEMO_USER.login,
        password: hashed,
        isPrivate: DEMO_USER.isPrivate,
        cover: null,
        picture: null,
    });
    demo = userModel.findOne({ login: DEMO_LOGIN });
    console.log(`  ✅ Created demo user (ID ${demo.id})`);
    return demo;
}

function ensureFollow(userId, followsId) {
    if (userId === followsId) return;
    if (followModel.findOne({ userId, follows: followsId })) return;
    followModel.insert({ userId, follows: followsId });
    insertWithNulls('notifications', {
        userId: followsId,
        fromUserId: userId,
        type: 'follow',
        postId: null,
        read: 0,
    });
}

function ensureRequest(userId, targetId) {
    if (requestModel.findOne({ userId, requests: targetId })) return;
    requestModel.insert({ userId, requests: targetId, accepted: 0 });
}

function createPostsForUser(userId, templates, minCount, media, postOffset = 0) {
    const existing = postModel.findWhere({ userId });
    const created = [...existing];
    const need = Math.max(0, minCount - existing.length);
    for (let i = 0; i < need; i++) {
        const tpl = templates[i % templates.length];
        const picture = tpl.withImage && media ? media.post(postOffset + i) : null;
        const result = insertWithNulls('posts', {
            title: tpl.title,
            userId,
            picture,
        });
        const post = postModel.findOne({ id: result.lastInsertRowid });
        if (post) created.push(post);
    }
    return created;
}

function applyUserAvatars(users, media) {
    users.forEach((user, i) => {
        userModel.update(
            { id: user.id },
            { picture: media.avatar(i), cover: media.cover(i) }
        );
    });
}

function applyPostImages(userIds, media) {
    const placeholders = userIds.map(() => '?').join(', ');
    const posts = db.prepare(
        `SELECT id, userId FROM posts WHERE userId IN (${placeholders}) ORDER BY id`
    ).all(...userIds);
    const update = db.prepare('UPDATE posts SET picture = ? WHERE id = ?');
    posts.forEach((post, i) => {
        update.run(media.post(i), post.id);
    });
    return posts.length;
}

function applyStoryImages(userIds, media) {
    const placeholders = userIds.map(() => '?').join(', ');
    const stories = db.prepare(
        `SELECT id FROM stories WHERE userId IN (${placeholders})`
    ).all(...userIds);
    const update = db.prepare('UPDATE stories SET picture = ? WHERE id = ?');
    stories.forEach((story, i) => {
        update.run(media.story(i), story.id);
    });
    return stories.length;
}

function addEngagementOnPosts(posts, actors, ownerId) {
    for (const post of posts) {
        const likers = actors.slice(0, Math.min(5, actors.length));
        for (const actor of likers) {
            if (actor.id === post.userId) continue;
            if (likesModel.findOne({ userId: actor.id, postId: post.id })) continue;
            likesModel.insert({ userId: actor.id, postId: post.id });
            if (ownerId && ownerId !== actor.id) {
                notificationModel.insert({
                    userId: ownerId,
                    fromUserId: actor.id,
                    type: 'like',
                    postId: post.id,
                    read: 0,
                });
            }
        }
        const commenters = actors.slice(0, Math.min(3, actors.length));
        for (const actor of commenters) {
            if (actor.id === post.userId) continue;
            const text = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];
            commentsModel.insert({
                content: text,
                userId: actor.id,
                postId: post.id,
            });
            if (ownerId) {
                notificationModel.insert({
                    userId: ownerId,
                    fromUserId: actor.id,
                    type: 'comment',
                    postId: post.id,
                    read: 0,
                });
            }
        }
        const reposter = actors[0];
        if (reposter && reposter.id !== post.userId && !repostModel.findOne({ userId: reposter.id, postId: post.id })) {
            repostModel.insert({ userId: reposter.id, postId: post.id });
            if (ownerId) {
                notificationModel.insert({
                    userId: ownerId,
                    fromUserId: reposter.id,
                    type: 'repost',
                    postId: post.id,
                    read: 0,
                });
            }
        }
    }
}

function ensureStories(users, media, fraction = 0.6) {
    const count = Math.max(1, Math.floor(users.length * fraction));
    users.slice(0, count).forEach((user, i) => {
        const existing = db.prepare('SELECT id FROM stories WHERE userId = ? LIMIT 1').get(user.id);
        if (existing) return;
        insertWithNulls('stories', {
            userId: user.id,
            picture: media ? media.story(i) : null,
            createdAt: Math.floor(Date.now() / 1000),
            expiresAt: Math.floor(Date.now() / 1000) + 86400,
        });
    });
}

function ensureMessages(demo, supporters) {
    let n = 0;
    for (let i = 0; i < supporters.length; i++) {
        const other = supporters[i];
        const exists = db.prepare(
            'SELECT id FROM messages WHERE (senderId = ? AND receiverId = ?) OR (senderId = ? AND receiverId = ?) LIMIT 1'
        ).get(demo.id, other.id, other.id, demo.id);
        if (exists) continue;

        insertWithNulls('messages', {
            senderId: other.id,
            receiverId: demo.id,
            content: MESSAGES[i % MESSAGES.length],
            read: i % 2,
            createdAt: Math.floor(Date.now() / 1000) - i * 3600,
        });
        insertWithNulls('messages', {
            senderId: demo.id,
            receiverId: other.id,
            content: 'Բարև! Շնորհակալություն հաղորդագրության համար',
            read: 1,
            createdAt: Math.floor(Date.now() / 1000) - i * 1800,
        });
        n += 2;
    }
    return n;
}

function ensureSessions(users) {
    let n = 0;
    for (const user of users) {
        if (sessionModel.findOne({ userId: user.id })) continue;
        insertWithNulls('SESSION', {
            id: nanoid(),
            userId: user.id,
            expires: Math.floor(Date.now() / 1000) + 86400,
        });
        n++;
    }
    return n;
}

function seedSocialGraph(demo, supporters) {
    const publicUsers = supporters.filter((u) => !u.isPrivate);
    const privateUsers = supporters.filter((u) => u.isPrivate);

    for (const u of publicUsers) {
        ensureFollow(u.id, demo.id);
    }
    for (const u of privateUsers.slice(0, 5)) {
        ensureRequest(u.id, demo.id);
    }

    for (const u of publicUsers.slice(0, 6)) {
        ensureFollow(demo.id, u.id);
    }
    for (const u of privateUsers) {
        ensureRequest(demo.id, u.id);
    }

    for (let i = 0; i < supporters.length - 1; i++) {
        const a = supporters[i];
        const b = supporters[(i + 1) % supporters.length];
        if (!a.isPrivate) ensureFollow(a.id, b.id);
    }
}

async function main() {
    console.log('🚀 Creating demo account and sample data...\n');

    console.log('🖼️  Downloading demo images...');
    const media = await ensureDemoImages();
    console.log(`  ✅ Images ready (${media.downloaded} new, ${media.skipped} cached)\n`);

    const demo = await ensureDemoUser();
    const supporters = [];
    for (const data of SUPPORT_USERS) {
        const u = await ensureUser(data);
        supporters.push(u);
        console.log(`  ✅ Support user: ${u.login}`);
    }

    seedSocialGraph(demo, supporters);

    const allUsers = [demo, ...supporters];
    applyUserAvatars(allUsers, media);

    const demoPosts = createPostsForUser(demo.id, DEMO_POSTS, 8, media, 0);
    console.log(`\n📄 Demo posts: ${demoPosts.length}`);

    const supportPosts = [];
    supporters.forEach((u, idx) => {
        const posts = createPostsForUser(u.id, SUPPORT_POSTS, 3, media, idx * 3);
        supportPosts.push(...posts);
    });
    console.log(`📄 Support posts: ${supportPosts.length}`);

    const userIds = allUsers.map((u) => u.id);
    const postsWithImages = applyPostImages(userIds, media);
    const storiesWithImages = applyStoryImages(userIds, media);
    console.log(`🖼️  Posts with images: ${postsWithImages}`);
    console.log(`🖼️  Stories with images: ${storiesWithImages}`);

    addEngagementOnPosts(demoPosts, supporters, demo.id);
    addEngagementOnPosts(supportPosts, [demo, ...supporters], null);

    for (const u of supporters.slice(0, 4)) {
        const others = supporters.filter((x) => x.id !== u.id);
        const posts = postModel.findWhere({ userId: u.id });
        if (posts.length) addEngagementOnPosts(posts.slice(0, 1), others, u.id);
    }

    ensureStories([demo, ...supporters], media);
    const msgCount = ensureMessages(demo, supporters.slice(0, 6));
    const sessionCount = ensureSessions([demo, ...supporters]);

    const incomingReq = requestModel.findWhere({ requests: demo.id }).length;
    const outgoingReq = requestModel.findWhere({ userId: demo.id }).length;
    const followers = followModel.findWhere({ follows: demo.id }).length;
    const following = followModel.findWhere({ userId: demo.id }).length;
    const notifs = db.prepare('SELECT COUNT(*) as c FROM notifications WHERE userId = ?').get(demo.id).c;

    console.log('\n✅ Demo account ready!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Login:    demo');
    console.log('  Password: Demo2025!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('📈 Data summary:');
    console.log(`   Followers:              ${followers}`);
    console.log(`   Following:              ${following}`);
    console.log(`   Your posts:             ${demoPosts.length}`);
    console.log(`   Incoming requests:      ${incomingReq}`);
    console.log(`   Outgoing requests:      ${outgoingReq}`);
    console.log(`   Notifications:          ${notifs}`);
    console.log(`   Messages (threads):     ${msgCount / 2 | 0}+`);
    console.log(`   Support users:          ${supporters.length}`);
    console.log(`   Sessions:               ${sessionCount}`);
    console.log('\n🎉 Log in at /login with the credentials above.');
}

main().catch((err) => {
    console.error('❌', err.message);
    process.exit(1);
});
