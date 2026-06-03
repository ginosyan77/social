/**
 * Script for populating database with test data
 * This script creates test users, makes them follow a target user,
 * and generates various activities (posts, likes, comments, reposts, etc.)
 * 
 * Usage: node back/scripts/populate-test-data.js [targetUserId]
 * If targetUserId is not provided, uses the first user in the database
 */

import bcrypt from 'bcrypt';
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

/**
 * Helper function to insert with proper null handling
 */
function insertWithNulls(table, obj) {
    const keys = Object.keys(obj);
    const values = Object.values(obj);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
    return db.prepare(sql).run(...values);
}

// Test users data
const testUsers = [
    { name: 'Աննա', surname: 'Պետրոսյան', login: 'anna_test', password: 'test123456' },
    { name: 'Դավիթ', surname: 'Հարությունյան', login: 'davit_test', password: 'test123456' },
    { name: 'Մարիա', surname: 'Գրիգորյան', login: 'maria_test', password: 'test123456' },
    { name: 'Արման', surname: 'Սարգսյան', login: 'arman_test', password: 'test123456' },
    { name: 'Լիլիթ', surname: 'Մկրտչյան', login: 'lilit_test', password: 'test123456' },
    { name: 'Տիգրան', surname: 'Վարդանյան', login: 'tigran_test', password: 'test123456' },
    { name: 'Նարե', surname: 'Խաչատրյան', login: 'nare_test', password: 'test123456' },
    { name: 'Հովհաննես', surname: 'Ավետիսյան', login: 'hovhannes_test', password: 'test123456' }
];

// Sample posts with hashtags
const samplePosts = [
    { title: 'Բարև բոլորին! #hello #greetings #social', picture: null },
    { title: 'Այսօր գեղեցիկ օր է #weather #beautiful #day', picture: null },
    { title: 'Նոր նախագիծ սկսեցի #project #work #coding', picture: null },
    { title: 'Կիսվում եմ իմ մտքերով #thoughts #life #share', picture: null },
    { title: 'Լուսանկարներ բնությունից #nature #photography #beautiful', picture: null },
    { title: 'Կարդում եմ հետաքրքիր գիրք #books #reading #learning', picture: null },
    { title: 'Նոր երաժշտություն հայտնաբերեցի #music #discover #new', picture: null },
    { title: 'Զբոսանք այգում #walk #park #nature #relax', picture: null },
    { title: 'Գիշերը աստղերով #stars #night #sky #beautiful', picture: null },
    { title: 'Նոր բարեկամություն #friends #social #meet', picture: null },
    { title: 'Կոդ գրելու օր #coding #programming #tech', picture: null },
    { title: 'Կաթնասուններ #coffee #morning #start', picture: null },
    { title: 'Նոր գաղափարներ #ideas #creative #inspiration', picture: null },
    { title: 'Երեկոյան զբոսանք #evening #walk #peace', picture: null },
    { title: 'Կիսվում եմ իմ փորձով #experience #share #life', picture: null }
];

// Sample comments
const sampleComments = [
    'Շատ հետաքրքիր է!',
    'Համաձայն եմ քեզ հետ',
    'Գեղեցիկ է',
    'Շնորհակալություն կիսվելու համար',
    'Հիանալի է',
    'Լավ գաղափար է',
    'Շատ օգտակար',
    'Կիսվում եմ',
    'Հետաքրքիր մտքեր',
    'Գեղեցիկ լուսանկար'
];

/**
 * Get target user ID from command line arguments or use first user
 */
async function getTargetUserId() {
    const args = process.argv.slice(2);
    if (args.length > 0) {
        const userId = parseInt(args[0]);
        const user = userModel.findOne({ id: userId });
        if (user) {
            console.log(`✅ Using target user ID: ${userId} (${user.name} ${user.surname})`);
            return userId;
        } else {
            console.log(`⚠️  User ID ${userId} not found, using first user instead`);
        }
    }
    
    // Get first user
    const allUsers = userModel.findAll();
    if (allUsers.length === 0) {
        throw new Error('No users found in database. Please create at least one user first.');
    }
    
    const firstUser = allUsers[0];
    console.log(`✅ Using first user as target: ID ${firstUser.id} (${firstUser.name} ${firstUser.surname})`);
    return firstUser.id;
}

/**
 * Create test users
 */
async function createTestUsers() {
    console.log('\n📝 Creating test users...');
    const createdUsers = [];
    
    for (const userData of testUsers) {
        // Check if user already exists
        const existing = userModel.findOne({ login: userData.login });
        if (existing) {
            console.log(`  ⚠️  User ${userData.login} already exists, skipping...`);
            createdUsers.push(existing);
            continue;
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        
        // Create user
        const result = userModel.insert({
            name: userData.name,
            surname: userData.surname,
            login: userData.login,
            password: hashedPassword,
            isPrivate: 0,
            cover: null,
            picture: null
        });
        
        const newUser = userModel.findOne({ login: userData.login });
        createdUsers.push(newUser);
        console.log(`  ✅ Created user: ${userData.name} ${userData.surname} (ID: ${newUser.id})`);
    }
    
    return createdUsers;
}

/**
 * Make test users follow the target user
 */
function createFollows(testUsers, targetUserId) {
    console.log(`\n👥 Creating follows (test users following target user ${targetUserId})...`);
    let followCount = 0;
    
    for (const user of testUsers) {
        // Check if already following
        const existing = followModel.findOne({ userId: user.id, follows: targetUserId });
        if (existing) {
            console.log(`  ⚠️  User ${user.name} already follows target user, skipping...`);
            continue;
        }
        
        followModel.insert({
            userId: user.id,
            follows: targetUserId
        });
        
        // Create notification
        insertWithNulls('notifications', {
            userId: targetUserId,
            fromUserId: user.id,
            type: 'follow',
            postId: null,
            read: 0
        });
        
        followCount++;
        console.log(`  ✅ ${user.name} ${user.surname} now follows you`);
    }
    
    console.log(`  📊 Total follows created: ${followCount}`);
}

/**
 * Create posts from test users
 */
function createPosts(testUsers, targetUserId) {
    console.log('\n📄 Creating posts from test users...');
    const createdPosts = [];
    let postCount = 0;
    
    // Each test user creates 2-3 posts
    for (const user of testUsers) {
        const numPosts = Math.floor(Math.random() * 2) + 2; // 2-3 posts per user
        
        for (let i = 0; i < numPosts; i++) {
            const randomPost = samplePosts[Math.floor(Math.random() * samplePosts.length)];
            
            const post = {
                title: randomPost.title,
                userId: user.id,
                picture: randomPost.picture
            };
            
            // Use direct insert for null handling
            const result = insertWithNulls('posts', post);
            const newPost = postModel.findOne({ id: result.lastInsertRowid });
            
            if (newPost) {
                createdPosts.push(newPost);
                postCount++;
            }
        }
        
        console.log(`  ✅ Created ${numPosts} posts for ${user.name} ${user.surname}`);
    }
    
    console.log(`  📊 Total posts created: ${postCount}`);
    return createdPosts;
}

/**
 * Create likes on target user's posts
 */
function createLikes(testUsers, targetUserId, targetUserPosts) {
    console.log('\n❤️  Creating likes on target user\'s posts...');
    let likeCount = 0;
    
    if (targetUserPosts.length === 0) {
        console.log('  ⚠️  No posts from target user to like');
        return;
    }
    
    // Each test user likes 2-4 of target user's posts
    for (const user of testUsers) {
        const numLikes = Math.min(Math.floor(Math.random() * 3) + 2, targetUserPosts.length);
        const shuffled = [...targetUserPosts].sort(() => 0.5 - Math.random());
        const postsToLike = shuffled.slice(0, numLikes);
        
        for (const post of postsToLike) {
            // Check if already liked
            const existing = likesModel.findOne({ userId: user.id, postId: post.id });
            if (existing) continue;
            
            likesModel.insert({
                userId: user.id,
                postId: post.id
            });
            
            // Create notification
            notificationModel.insert({
                userId: targetUserId,
                fromUserId: user.id,
                type: 'like',
                postId: post.id,
                read: 0
            });
            
            likeCount++;
        }
        
        console.log(`  ✅ ${user.name} liked ${numLikes} of your posts`);
    }
    
    console.log(`  📊 Total likes created: ${likeCount}`);
}

/**
 * Create comments on target user's posts
 */
function createComments(testUsers, targetUserId, targetUserPosts) {
    console.log('\n💬 Creating comments on target user\'s posts...');
    let commentCount = 0;
    
    if (targetUserPosts.length === 0) {
        console.log('  ⚠️  No posts from target user to comment on');
        return;
    }
    
    // Each test user comments on 1-2 of target user's posts
    for (const user of testUsers) {
        const numComments = Math.min(Math.floor(Math.random() * 2) + 1, targetUserPosts.length);
        const shuffled = [...targetUserPosts].sort(() => 0.5 - Math.random());
        const postsToComment = shuffled.slice(0, numComments);
        
        for (const post of postsToComment) {
            const randomComment = sampleComments[Math.floor(Math.random() * sampleComments.length)];
            
            commentsModel.insert({
                content: randomComment,
                userId: user.id,
                postId: post.id
            });
            
            // Create notification
            notificationModel.insert({
                userId: targetUserId,
                fromUserId: user.id,
                type: 'comment',
                postId: post.id,
                read: 0
            });
            
            commentCount++;
        }
        
        console.log(`  ✅ ${user.name} commented on ${numComments} of your posts`);
    }
    
    console.log(`  📊 Total comments created: ${commentCount}`);
}

/**
 * Create reposts of target user's posts
 */
function createReposts(testUsers, targetUserId, targetUserPosts) {
    console.log('\n🔄 Creating reposts of target user\'s posts...');
    let repostCount = 0;
    
    if (targetUserPosts.length === 0) {
        console.log('  ⚠️  No posts from target user to repost');
        return;
    }
    
    // Some test users repost 1-2 of target user's posts
    const usersToRepost = testUsers.slice(0, Math.floor(testUsers.length / 2)); // Half of users
    
    for (const user of usersToRepost) {
        const numReposts = Math.min(Math.floor(Math.random() * 2) + 1, targetUserPosts.length);
        const shuffled = [...targetUserPosts].sort(() => 0.5 - Math.random());
        const postsToRepost = shuffled.slice(0, numReposts);
        
        for (const post of postsToRepost) {
            // Check if already reposted
            const existing = repostModel.findOne({ userId: user.id, postId: post.id });
            if (existing) continue;
            
            repostModel.insert({
                userId: user.id,
                postId: post.id
            });
            
            // Create notification
            notificationModel.insert({
                userId: targetUserId,
                fromUserId: user.id,
                type: 'repost',
                postId: post.id,
                read: 0
            });
            
            repostCount++;
        }
        
        console.log(`  ✅ ${user.name} reposted ${numReposts} of your posts`);
    }
    
    console.log(`  📊 Total reposts created: ${repostCount}`);
}

/**
 * Create stories from test users
 */
function createStories(testUsers) {
    console.log('\n📸 Creating stories from test users...');
    let storyCount = 0;
    
    // Some users create stories
    const usersWithStories = testUsers.slice(0, Math.floor(testUsers.length * 0.6)); // 60% of users
    
    for (const user of usersWithStories) {
        insertWithNulls('stories', {
            userId: user.id,
            picture: null,
            createdAt: Math.floor(Date.now() / 1000),
            expiresAt: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
        });
        
        storyCount++;
        console.log(`  ✅ Created story for ${user.name} ${user.surname}`);
    }
    
    console.log(`  📊 Total stories created: ${storyCount}`);
}

/**
 * Create messages from test users to target user
 */
function createMessages(testUsers, targetUserId) {
    console.log('\n💌 Creating messages from test users to target user...');
    let messageCount = 0;
    
    const messageTemplates = [
        'Բարև, ինչպես ես?',
        'Ուզում եմ քեզ հետ ծանոթանալ',
        'Հետաքրքիր է քո պրոֆիլը',
        'Կարո՞ղ ենք ընկերանալ',
        'Շնորհակալություն հետևելու համար'
    ];
    
    // Some users send messages
    const usersToMessage = testUsers.slice(0, Math.floor(testUsers.length * 0.5)); // Half of users
    
    for (const user of usersToMessage) {
        const numMessages = Math.floor(Math.random() * 2) + 1; // 1-2 messages
        
        for (let i = 0; i < numMessages; i++) {
            const randomMessage = messageTemplates[Math.floor(Math.random() * messageTemplates.length)];
            
            insertWithNulls('messages', {
                senderId: user.id,
                receiverId: targetUserId,
                content: randomMessage,
                read: 0,
                createdAt: Math.floor(Date.now() / 1000) - (i * 3600) // Stagger messages
            });
            
            messageCount++;
        }
        
        console.log(`  ✅ ${user.name} sent ${numMessages} message(s)`);
    }
    
    console.log(`  📊 Total messages created: ${messageCount}`);
}

/**
 * Create likes on test users' posts (from other test users)
 */
function createLikesOnTestPosts(testUsers, testPosts) {
    console.log('\n❤️  Creating likes on test users\' posts...');
    let likeCount = 0;
    
    // Each post gets likes from random test users
    for (const post of testPosts) {
        const numLikers = Math.floor(Math.random() * 4) + 2; // 2-5 likers per post
        const shuffled = [...testUsers].sort(() => 0.5 - Math.random());
        const likers = shuffled.slice(0, numLikers);
        
        for (const liker of likers) {
            // Don't like own posts
            if (liker.id === post.userId) continue;
            
            // Check if already liked
            const existing = likesModel.findOne({ userId: liker.id, postId: post.id });
            if (existing) continue;
            
            likesModel.insert({
                userId: liker.id,
                postId: post.id
            });
            
            // Create notification
            notificationModel.insert({
                userId: post.userId,
                fromUserId: liker.id,
                type: 'like',
                postId: post.id,
                read: 0
            });
            
            likeCount++;
        }
    }
    
    console.log(`  📊 Total likes on test posts: ${likeCount}`);
}

/**
 * Main function
 */
async function main() {
    try {
        console.log('🚀 Starting database population with test data...\n');
        
        // Get target user ID
        const targetUserId = await getTargetUserId();
        
        // Get target user's existing posts
        const targetUserPosts = postModel.findWhere({ userId: targetUserId });
        console.log(`\n📊 Found ${targetUserPosts.length} existing posts from target user`);
        
        // Create test users
        const testUsers = await createTestUsers();
        
        // Create follows
        createFollows(testUsers, targetUserId);
        
        // Create posts from test users
        const testPosts = createPosts(testUsers, targetUserId);
        
        // Create likes on target user's posts
        createLikes(testUsers, targetUserId, targetUserPosts);
        
        // Create comments on target user's posts
        createComments(testUsers, targetUserId, targetUserPosts);
        
        // Create reposts
        createReposts(testUsers, targetUserId, targetUserPosts);
        
        // Create stories
        createStories(testUsers);
        
        // Create messages
        createMessages(testUsers, targetUserId);
        
        // Create likes on test users' posts
        createLikesOnTestPosts(testUsers, testPosts);
        
        console.log('\n✅ Database population completed successfully!');
        console.log('\n📈 Summary:');
        console.log(`   - Test users created: ${testUsers.length}`);
        console.log(`   - Follows created: ${testUsers.length}`);
        console.log(`   - Posts created: ${testPosts.length}`);
        console.log(`   - Your existing posts: ${targetUserPosts.length}`);
        console.log('\n🎉 You can now see all the activity on your site!');
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
}

// Run the script
main();

