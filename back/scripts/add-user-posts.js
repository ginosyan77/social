/**
 * Script to add posts for the target user and generate activity on them
 */

import db from '../models/init.js';
import userModel from '../models/user.js';
import postModel from '../models/post.js';
import likesModel from '../models/likes.js';
import commentsModel from '../models/comments.js';
import repostModel from '../models/repost.js';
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

// Sample posts for target user
const userPosts = [
    { title: 'Բարև բոլորին! Սա իմ առաջին գրառումն է #hello #first #welcome', picture: null },
    { title: 'Կիսվում եմ իմ մտքերով #thoughts #share #life', picture: null },
    { title: 'Նոր նախագիծ սկսեցի #project #coding #work', picture: null },
    { title: 'Գեղեցիկ օր է այսօր #beautiful #day #weather', picture: null },
    { title: 'Կարդում եմ հետաքրքիր գիրք #books #reading #learning', picture: null }
];

async function main() {
    try {
        console.log('🚀 Adding posts for target user and generating activity...\n');
        
        // Get first user (target user)
        const allUsers = userModel.findAll();
        if (allUsers.length === 0) {
            throw new Error('No users found in database');
        }
        
        const targetUser = allUsers[0];
        console.log(`✅ Target user: ${targetUser.name} ${targetUser.surname} (ID: ${targetUser.id})\n`);
        
        // Get all other users (test users)
        const testUsers = allUsers.filter(u => u.id !== targetUser.id);
        console.log(`📊 Found ${testUsers.length} test users\n`);
        
        // Create posts for target user
        console.log('📄 Creating posts for target user...');
        const createdPosts = [];
        
        for (const postData of userPosts) {
            const result = insertWithNulls('posts', {
                title: postData.title,
                userId: targetUser.id,
                picture: postData.picture
            });
            
            const newPost = postModel.findOne({ id: result.lastInsertRowid });
            if (newPost) {
                createdPosts.push(newPost);
                console.log(`  ✅ Created post: "${postData.title.substring(0, 40)}..."`);
            }
        }
        
        console.log(`\n📊 Total posts created: ${createdPosts.length}\n`);
        
        // Create likes on target user's posts
        console.log('❤️  Creating likes on target user\'s posts...');
        let likeCount = 0;
        
        for (const post of createdPosts) {
            // Each post gets likes from 3-6 random test users
            const numLikers = Math.min(Math.floor(Math.random() * 4) + 3, testUsers.length);
            const shuffled = [...testUsers].sort(() => 0.5 - Math.random());
            const likers = shuffled.slice(0, numLikers);
            
            for (const liker of likers) {
                // Check if already liked
                const existing = likesModel.findOne({ userId: liker.id, postId: post.id });
                if (existing) continue;
                
                likesModel.insert({
                    userId: liker.id,
                    postId: post.id
                });
                
                // Create notification
                insertWithNulls('notifications', {
                    userId: targetUser.id,
                    fromUserId: liker.id,
                    type: 'like',
                    postId: post.id,
                    read: 0
                });
                
                likeCount++;
            }
        }
        
        console.log(`  📊 Total likes created: ${likeCount}\n`);
        
        // Create comments on target user's posts
        console.log('💬 Creating comments on target user\'s posts...');
        let commentCount = 0;
        
        const commentTexts = [
            'Շատ հետաքրքիր է!',
            'Համաձայն եմ քեզ հետ',
            'Գեղեցիկ է',
            'Շնորհակալություն կիսվելու համար',
            'Հիանալի է',
            'Լավ գաղափար է',
            'Շատ օգտակար',
            'Կիսվում եմ',
            'Հետաքրքիր մտքեր',
            'Գեղեցիկ լուսանկար',
            'Շատ լավ է',
            'Հետաքրքիր',
            'Կարդացի, շատ հետաքրքիր',
            'Շնորհակալություն'
        ];
        
        for (const post of createdPosts) {
            // Each post gets 2-4 comments from random test users
            const numComments = Math.min(Math.floor(Math.random() * 3) + 2, testUsers.length);
            const shuffled = [...testUsers].sort(() => 0.5 - Math.random());
            const commenters = shuffled.slice(0, numComments);
            
            for (const commenter of commenters) {
                const randomComment = commentTexts[Math.floor(Math.random() * commentTexts.length)];
                
                commentsModel.insert({
                    content: randomComment,
                    userId: commenter.id,
                    postId: post.id
                });
                
                // Create notification
                insertWithNulls('notifications', {
                    userId: targetUser.id,
                    fromUserId: commenter.id,
                    type: 'comment',
                    postId: post.id,
                    read: 0
                });
                
                commentCount++;
            }
        }
        
        console.log(`  📊 Total comments created: ${commentCount}\n`);
        
        // Create reposts
        console.log('🔄 Creating reposts of target user\'s posts...');
        let repostCount = 0;
        
        // Some test users repost 1-2 of target user's posts
        const usersToRepost = testUsers.slice(0, Math.floor(testUsers.length * 0.6)); // 60% of users
        
        for (const user of usersToRepost) {
            const numReposts = Math.min(Math.floor(Math.random() * 2) + 1, createdPosts.length);
            const shuffled = [...createdPosts].sort(() => 0.5 - Math.random());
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
                insertWithNulls('notifications', {
                    userId: targetUser.id,
                    fromUserId: user.id,
                    type: 'repost',
                    postId: post.id,
                    read: 0
                });
                
                repostCount++;
            }
        }
        
        console.log(`  📊 Total reposts created: ${repostCount}\n`);
        
        console.log('✅ Activity generation completed successfully!');
        console.log('\n📈 Summary:');
        console.log(`   - Posts created: ${createdPosts.length}`);
        console.log(`   - Likes created: ${likeCount}`);
        console.log(`   - Comments created: ${commentCount}`);
        console.log(`   - Reposts created: ${repostCount}`);
        console.log('\n🎉 Your posts now have activity!');
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
}

main();



