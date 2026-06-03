import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const IMAGES_DIR = path.join(SCRIPT_DIR, '..', 'public', 'images');

const AVATAR_COUNT = 9;
const COVER_COUNT = 4;
const POST_COUNT = 20;
const STORY_COUNT = 10;

const DOWNLOADS = [
    ...Array.from({ length: AVATAR_COUNT }, (_, i) => ({
        file: `demo-avatar-${String(i).padStart(2, '0')}.jpg`,
        url: `https://picsum.photos/seed/social-avatar-${i}/400/400`,
    })),
    ...Array.from({ length: COVER_COUNT }, (_, i) => ({
        file: `demo-cover-${String(i).padStart(2, '0')}.jpg`,
        url: `https://picsum.photos/seed/social-cover-${i}/1200/400`,
    })),
    ...Array.from({ length: POST_COUNT }, (_, i) => ({
        file: `demo-post-${String(i).padStart(2, '0')}.jpg`,
        url: `https://picsum.photos/seed/social-post-${i}/900/600`,
    })),
    ...Array.from({ length: STORY_COUNT }, (_, i) => ({
        file: `demo-story-${String(i).padStart(2, '0')}.jpg`,
        url: `https://picsum.photos/seed/social-story-${i}/720/1280`,
    })),
];

async function downloadFile(url, dest) {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
        throw new Error(`Failed ${url}: ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf);
}

export async function ensureDemoImages() {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
    let downloaded = 0;
    let skipped = 0;

    for (const { file, url } of DOWNLOADS) {
        const dest = path.join(IMAGES_DIR, file);
        if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
            skipped++;
            continue;
        }
        await downloadFile(url, dest);
        downloaded++;
    }

    return {
        downloaded,
        skipped,
        total: DOWNLOADS.length,
        avatar: (i) => `/images/demo-avatar-${String(i % AVATAR_COUNT).padStart(2, '0')}.jpg`,
        cover: (i) => `/images/demo-cover-${String(i % COVER_COUNT).padStart(2, '0')}.jpg`,
        post: (i) => `/images/demo-post-${String(i % POST_COUNT).padStart(2, '0')}.jpg`,
        story: (i) => `/images/demo-story-${String(i % STORY_COUNT).padStart(2, '0')}.jpg`,
    };
}
