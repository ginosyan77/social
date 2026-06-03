/**
 * Script to show summary of all database tables
 */

import db from '../models/init.js';

function main() {
    console.log('📊 Database Summary\n');
    console.log('='.repeat(50));
    
    const tables = [
        'users',
        'SESSION',
        'posts',
        'comments',
        'likes',
        'follows',
        'requests',
        'blocks',
        'notifications',
        'reposts',
        'stories',
        'messages',
        'reports'
    ];
    
    for (const table of tables) {
        try {
            const count = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get();
            const countValue = count ? count.count : 0;
            
            // Get sample data for some tables
            let sampleInfo = '';
            if (countValue > 0 && countValue <= 5) {
                const sample = db.prepare(`SELECT * FROM ${table} LIMIT 3`).all();
                if (sample.length > 0) {
                    const keys = Object.keys(sample[0]);
                    sampleInfo = `\n     Sample: ${keys.slice(0, 3).join(', ')}`;
                }
            }
            
            console.log(`\n📋 ${table.toUpperCase()}`);
            console.log(`   Count: ${countValue}${sampleInfo}`);
            
        } catch (error) {
            console.log(`\n❌ ${table}: Error - ${error.message}`);
        }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('\n✅ Summary completed!');
}

main();



