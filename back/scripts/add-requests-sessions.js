/**
 * Script to add requests and sessions to the database
 */

import db from '../models/init.js';
import userModel from '../models/user.js';
import requestModel from '../models/request.js';
import sessionModel from '../models/session.js';
import { nanoid } from 'nanoid';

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

async function main() {
    try {
        console.log('🚀 Adding requests and sessions to database...\n');
        
        // Get all users
        const allUsers = userModel.findAll();
        if (allUsers.length === 0) {
            throw new Error('No users found in database');
        }
        
        const targetUser = allUsers[0];
        const testUsers = allUsers.filter(u => u.id !== targetUser.id);
        
        console.log(`✅ Target user: ${targetUser.name} ${targetUser.surname} (ID: ${targetUser.id})`);
        console.log(`📊 Found ${testUsers.length} test users\n`);
        
        // Make some test users private and create requests
        console.log('🔒 Making some users private and creating follow requests...');
        
        // Make 3-4 test users private
        const usersToMakePrivate = testUsers.slice(0, Math.min(4, testUsers.length));
        let privateCount = 0;
        
        for (const user of usersToMakePrivate) {
            userModel.update({ id: user.id }, { isPrivate: 1 });
            privateCount++;
            console.log(`  ✅ Made ${user.name} ${user.surname} private`);
        }
        
        console.log(`\n📊 Made ${privateCount} users private\n`);
        
        // Create follow requests from target user to private users
        console.log('📨 Creating follow requests...');
        let requestCount = 0;
        
        for (const privateUser of usersToMakePrivate) {
            // Check if already requested
            const existing = requestModel.findOne({ 
                userId: targetUser.id, 
                requests: privateUser.id 
            });
            
            if (existing) {
                console.log(`  ⚠️  Request already exists from ${targetUser.name} to ${privateUser.name}`);
                continue;
            }
            
            requestModel.insert({
                userId: targetUser.id,
                requests: privateUser.id,
                accepted: 0
            });
            
            requestCount++;
            console.log(`  ✅ Created request from ${targetUser.name} to ${privateUser.name}`);
        }
        
        // Create some requests from other test users to private users
        const otherTestUsers = testUsers.slice(privateCount);
        for (const requester of otherTestUsers.slice(0, 3)) {
            const randomPrivateUser = usersToMakePrivate[
                Math.floor(Math.random() * usersToMakePrivate.length)
            ];
            
            const existing = requestModel.findOne({ 
                userId: requester.id, 
                requests: randomPrivateUser.id 
            });
            
            if (!existing) {
                requestModel.insert({
                    userId: requester.id,
                    requests: randomPrivateUser.id,
                    accepted: 0
                });
                
                requestCount++;
                console.log(`  ✅ Created request from ${requester.name} to ${randomPrivateUser.name}`);
            }
        }
        
        console.log(`\n📊 Total requests created: ${requestCount}\n`);
        
        // Create sessions for users
        console.log('🔐 Creating sessions for users...');
        let sessionCount = 0;
        
        // Create sessions for all users (simulating active sessions)
        for (const user of allUsers) {
            // Check if session already exists
            const existingSession = sessionModel.findOne({ userId: user.id });
            if (existingSession) {
                console.log(`  ⚠️  Session already exists for ${user.name}`);
                continue;
            }
            
            const sessionId = nanoid();
            const expiresAt = Math.floor(Date.now() / 1000) + (24 * 60 * 60); // 24 hours
            
            insertWithNulls('SESSION', {
                id: sessionId,
                userId: user.id,
                expires: expiresAt
            });
            
            sessionCount++;
            console.log(`  ✅ Created session for ${user.name} ${user.surname}`);
        }
        
        console.log(`\n📊 Total sessions created: ${sessionCount}\n`);
        
        // Summary
        console.log('✅ Requests and sessions creation completed successfully!');
        console.log('\n📈 Summary:');
        console.log(`   - Private users created: ${privateCount}`);
        console.log(`   - Follow requests created: ${requestCount}`);
        console.log(`   - Sessions created: ${sessionCount}`);
        console.log('\n🎉 Database now has requests and sessions!');
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

main();



