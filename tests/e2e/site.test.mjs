// The site in a real browser (headless Chrome): a new person signs up through
// the form and uses every feature. A second temporary account ("the friend")
// acts through the API so there is always someone to follow, read and answer.
//
//   pnpm test:e2e        (the site must be running: pnpm dev)
//
// Chrome is taken from CHROME_PATH or the usual install locations.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals'
import { APP, PNG, client, image, stamp, removeTestAccounts } from '../helpers.mjs'

// The CommonJS build: Jest's ES module loader cannot link puppeteer's circular imports
const puppeteer = createRequire(import.meta.url)('puppeteer-core')

const CHROME = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
].find(candidate => candidate && fs.existsSync(candidate))

const me = { name: 'Jest', surname: 'Visitor', login: `jest_ui_${stamp}`, password: 'secret12', birthDate: '1998-03-21' }
const friend = { name: 'Friendly', surname: `Tester${stamp}`, login: `jest_friend_${stamp}`, password: 'secret12', birthDate: '1997-11-02' }
const friendName = `${friend.name} ${friend.surname}`
const friendApi = client()
const photoFile = path.join(os.tmpdir(), `jest-photo-${stamp}.png`)

let browser
let page
let friendUser
let friendPost
let myId
/** Uncaught errors thrown by the page's own scripts */
const pageErrors = []

const open = async route => {
    await page.goto(APP + route, { waitUntil: 'domcontentloaded' })
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
/** Fills a date input (YYYY-MM-DD) the way a person picking a date would, whatever the browser locale. */
const setDate = (selector, value) =>
    page.$eval(selector, (input, date) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, date)
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
    }, value)
/** Waits until the function (run in the page) returns something truthy. */
const until = (fn, arg, timeout = 15000) => page.waitForFunction(fn, { timeout }, arg)
const untilText = (text, timeout) => until(t => document.body.innerText.includes(t), text, timeout)
const hasText = text => page.evaluate(t => document.body.innerText.includes(t), text)
/** Clicks the first button / link whose visible text or aria-label matches. */
const clickByText = async (text, selector = 'button, a') => {
    const clicked = await page.evaluate(
        (t, sel) => {
            const element = [...document.querySelectorAll(sel)].find(
                node => (node.innerText || '').trim() === t || node.getAttribute('aria-label') === t
            )
            element?.click()
            return Boolean(element)
        },
        text,
        selector
    )
    expect({ clicked: text, found: clicked }).toEqual({ clicked: text, found: true })
}
/** Calls the API from inside the page, with the browser's own session cookie. */
const api = (method, url) =>
    page.evaluate(
        async (m, u) => {
            const res = await fetch('http://localhost:4002' + u, { method: m, credentials: 'include' })
            return (await res.json()).payload
        },
        method,
        url
    )
/** The article of the friend's post in a list of post cards. */
const friendCard = `article:has(a[href="/profile/${'FRIEND'}"])`
const card = () => friendCard.replace('FRIEND', friendUser.id)
const cardNumber = label =>
    page.$eval(`${card()} button[aria-label="${label}"]`, button => Number(button.innerText.trim()))

const suite = CHROME ? describe : describe.skip

suite('The site in a browser', () => {
    beforeAll(async () => {
        fs.writeFileSync(photoFile, PNG)

        // The friend: an account with a photo post and a 3 second story
        await friendApi.post('/signup', { json: friend })
        friendUser = (await friendApi.get('/verify')).payload
        friendPost = (await friendApi.post('/posts', { form: { content: `Hello from the friend #jest${stamp}`, photo: image() } })).payload
        await friendApi.post('/stories', { form: { photo: image('story.png'), duration: '3' } })

        browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars'] })
        page = await browser.newPage()
        await page.setViewport({ width: 1366, height: 850 })
        page.on('pageerror', error => pageErrors.push(error.message))
        page.on('dialog', dialog => dialog.accept())
    })

    afterAll(async () => {
        await browser?.close()
        fs.rmSync(photoFile, { force: true })
        await removeTestAccounts()
    })

    test('the first page is the log in page, and a wrong password is refused', async () => {
        await open('/')
        await untilText('Welcome back')
        expect(await page.$('input[placeholder="Your login"]')).not.toBeNull()

        await page.type('#login', 'alex')
        await page.type('#password', 'definitely-wrong')
        await clickByText('Log in')
        await page.waitForSelector('[role="alert"]')
        expect(page.url()).not.toContain('/profile')
    })

    test('signing up through the form opens the feed', async () => {
        await open('/')
        await clickByText('Sign up')
        await untilText('Join the circle')
        expect(page.url()).toContain('/signup')

        // Someone under 18 and too short a password are both stopped by the form
        const fifteenYearsAgo = new Date()
        fifteenYearsAgo.setFullYear(fifteenYearsAgo.getFullYear() - 15)
        await page.type('#name', me.name)
        await page.type('#surname', me.surname)
        await setDate('#birthDate', fifteenYearsAgo.toISOString().slice(0, 10))
        await page.type('#login', me.login)
        await page.type('#password', '123')
        await clickByText('Create account')
        await untilText('at least 18 years old')
        expect(page.url()).toContain('/signup')

        await setDate('#birthDate', me.birthDate)
        await page.$eval('#password', input => (input.value = ''))
        await page.type('#password', me.password)
        await clickByText('Create account')
        await until(() => location.pathname === '/profile/feed')
        myId = (await api('GET', '/verify')).id
        expect(myId).toBeGreaterThan(0)
    })

    test('every page opens without errors', async () => {
        const pages = [
            ['/profile/feed', 'Feed'],
            ['/profile/trending', 'Trending'],
            ['/profile/search', 'Search'],
            ['/profile/stories', 'Stories'],
            ['/profile/messages', 'Messages'],
            ['/profile/notifications', 'Notifications'],
            ['/profile/activity', 'Activity'],
            ['/profile/requests', null],
            ['/profile', me.name],
            ['/profile/posts', null],
            ['/profile/followers', null],
            ['/profile/followings', null],
            ['/profile/settings', 'Settings'],
            ['/profile/settings/changePassword', null],
            ['/profile/settings/image-pickker', null],
            ['/profile/settings/accountPrivacy', null],
            [`/profile/${'FRIEND'}`, friend.name],
            [`/profile/comment/${'POST'}`, 'Hello from the friend'],
            [`/profile/hashtag/jest${stamp}`, null],
        ]
        const problems = []
        for (const [route, text] of pages) {
            const url = route.replace('FRIEND', friendUser.id).replace('POST', friendPost.id)
            pageErrors.length = 0
            await open(url)
            try {
                await page.waitForSelector('main h1, main h2', { timeout: 15000 })
                if (text) await untilText(text, 15000)
            } catch {
                problems.push(`${url}: expected content did not appear`)
            }
            await sleep(300)
            if (pageErrors.length) problems.push(`${url}: ${pageErrors.join(' | ')}`)
            if (!page.url().includes('/profile')) problems.push(`${url}: was redirected to ${page.url()}`)
        }
        expect(problems).toEqual([])
    }, 240000)

    test('search suggests people before typing, finds the friend and follows them', async () => {
        await open('/profile/search')
        await untilText('People you may know')
        expect(await hasText('Explore')).toBe(true)

        await page.type('input[type="search"]', friend.surname)
        await untilText(friendName)
        await clickByText('Follow')
        await untilText('Following')
        const following = await api('GET', '/following')
        expect(following.some(user => user.id === friendUser.id)).toBe(true)
    })

    test("the feed shows the friend's post, and a like is counted", async () => {
        await open('/profile/feed')
        await page.waitForSelector(card())
        expect(await cardNumber('Like')).toBe(0)
        await page.click(`${card()} button[aria-label="Like"]`)
        await page.waitForSelector(`${card()} button[aria-label="Unlike"]`)
        expect(await cardNumber('Unlike')).toBe(1)
        expect((await friendApi.get(`/posts/${friendPost.id}`)).payload.likesCount).toBe(1)
    })

    test('comments open in a dialog on the feed, without leaving the page', async () => {
        await page.click(`${card()} button[aria-label="Comments"]`)
        await page.waitForSelector('[role="dialog"]')
        expect(new URL(page.url()).pathname).toBe('/profile/feed')

        const text = `What a photo ${stamp}`
        await page.type('[role="dialog"] input[type="text"]', text)
        await page.keyboard.press('Enter')
        await until(t => document.querySelector('[role="dialog"]')?.innerText.includes(t), text)
        expect((await friendApi.get(`/posts/${friendPost.id}`)).payload.comments.map(c => c.content)).toContain(text)

        // The card behind the dialog counts the comment too
        expect(await cardNumber('Comments')).toBe(1)

        await page.click('[role="dialog"] button[aria-label="Delete comment"]')
        await until(t => !document.querySelector('[role="dialog"]')?.innerText.includes(t), text)
        expect(await cardNumber('Comments')).toBe(0)

        await page.keyboard.press('Escape')
        await until(() => !document.querySelector('[role="dialog"]'))
        expect(new URL(page.url()).pathname).toBe('/profile/feed')
    })

    test('a story opens from the feed, is marked as seen and closes after its own duration', async () => {
        const ring = `button[aria-label^="View ${friendName}'s story"]`
        await page.waitForSelector(ring)
        expect(await page.$eval(ring, button => button.getAttribute('aria-label'))).not.toContain('(seen)')

        await page.click(ring)
        await page.waitForSelector('[role="dialog"][aria-label^="Story by"]')
        const opened = Date.now()
        await untilText('Seen')

        // The friend chose 3 seconds and it is the only story: the viewer closes by itself
        await until(() => !document.querySelector('[role="dialog"][aria-label^="Story by"]'), undefined, 12000)
        const seconds = (Date.now() - opened) / 1000
        expect(seconds).toBeGreaterThan(2)
        expect(seconds).toBeLessThan(9)

        await until(sel => document.querySelector(sel)?.getAttribute('aria-label').includes('(seen)'), ring)
        const viewers = (await friendApi.get(`/stories/${(await friendApi.get('/stories')).payload[0].stories[0].id}/viewers`)).payload
        expect(viewers.map(viewer => viewer.id)).toContain(myId)
    })

    test('a new story can be shared with a chosen duration', async () => {
        await open('/profile/stories')
        // The file input is hidden; the "Add story" buttons open it
        const input = await page.waitForSelector('input[type="file"]')
        await input.uploadFile(photoFile)
        await untilText('New story')
        await clickByText('5s')
        await untilText('5 seconds')
        await clickByText('Share story')
        await page.waitForSelector('button[aria-label^="View your story"]')

        const mine = (await api('GET', '/stories')).find(group => group.user.id === myId)
        expect(mine.stories).toHaveLength(1)
        expect(mine.stories[0].duration).toBe(5)
    })

    test('a post can be created, edited and deleted', async () => {
        await open('/profile/posts')
        const text = `My first post ${stamp} #jest`
        await page.waitForSelector('#post-text')
        await page.type('#post-text', text)
        await (await page.$('input[type="file"]')).uploadFile(photoFile)
        // The preview shows once the photo is attached
        await page.waitForSelector('button[aria-label^="Remove photo"]')
        await clickByText('Post')
        await until(t => [...document.querySelectorAll('article')].some(a => a.innerText.includes(t)), text)
        await page.waitForSelector('article img[alt^="Photo"]')
        expect((await api('GET', '/posts'))[0].picture).toMatch(/^\/images\//)

        await page.click('article button[aria-label="Edit post"]')
        await page.waitForSelector('#edit-post-text')
        await page.$eval('#edit-post-text', area => area.select())
        await page.keyboard.type(`Edited post ${stamp}`)
        await clickByText('Save changes')
        await until(t => [...document.querySelectorAll('article')].some(a => a.innerText.includes(t)), `Edited post ${stamp}`)
        expect((await api('GET', '/posts'))[0].title).toBe(`Edited post ${stamp}`)

        await page.click('article button[aria-label="Delete post"]')
        await until(() => document.querySelectorAll('article').length === 0)
        expect(await api('GET', '/posts')).toHaveLength(0)
    })

    test('messages: the sidebar counts unread ones, a conversation can be read and answered', async () => {
        await friendApi.post(`/account/follow/${myId}`)
        await friendApi.post('/messages', { json: { receiverId: myId, content: `Hi from the friend ${stamp}` } })
        await friendApi.post('/messages', { json: { receiverId: myId, content: 'Are you there?' } })

        await open('/profile/feed')
        const badge = 'nav a[href="/profile/messages"] .badge'
        await page.waitForSelector(badge)
        expect(await page.$eval(badge, node => node.innerText.trim())).toBe('2')

        await open('/profile/messages')
        await untilText(friendName)
        await page.evaluate(name => {
            ;[...document.querySelectorAll('button.list-row')].find(row => row.innerText.includes(name)).click()
        }, friendName)
        await untilText(`Hi from the friend ${stamp}`)
        // Opening the conversation reads it: the counter goes away
        await until(sel => !document.querySelector(sel), badge)

        const reply = `Yes, hello! ${stamp}`
        await page.type('input[aria-label="Message"], textarea[aria-label="Message"]', reply)
        await page.click('button[aria-label="Send message"]')
        await untilText(reply)
        const thread = (await friendApi.get(`/messages/conversation/${myId}`)).payload
        expect(thread[thread.length - 1].content).toBe(reply)
    })

    test('notifications are listed and can all be marked as read', async () => {
        // The friend followed me in the previous test
        await open('/profile/notifications')
        await untilText(friendName)
        expect(await api('GET', '/notifications/unread-count')).toBeGreaterThan(0)
        await clickByText('Mark all as read')
        await until(() => !document.querySelector('nav a[href="/profile/notifications"] .badge'))
        expect(await api('GET', '/notifications/unread-count')).toBe(0)
    })

    test('followers and following lists show the friend', async () => {
        await open('/profile/followers')
        await untilText(friendName)
        await open('/profile/followings')
        await untilText(friendName)
    })

    test('the theme switch changes to light, and the choice survives a reload', async () => {
        await open('/profile/feed')
        await page.waitForSelector('button[role="switch"]')
        const theme = () => page.evaluate(() => document.documentElement.dataset.theme || 'dark')
        const before = await theme()
        await page.click('button[role="switch"]')
        const after = await theme()
        expect(after).not.toBe(before)

        await page.reload({ waitUntil: 'domcontentloaded' })
        await page.waitForSelector('button[role="switch"]')
        expect(await theme()).toBe(after)

        await page.click('button[role="switch"]')
        expect(await theme()).toBe(before)
    })

    test('the account can be made private and public again in settings', async () => {
        await open('/profile/settings/accountPrivacy')
        const toggle = 'main button[role="switch"][aria-labelledby="privacy-label"]'
        await page.waitForSelector(toggle)
        await page.click(toggle)
        await until(sel => document.querySelector(sel)?.getAttribute('aria-checked') === 'true', toggle)
        expect((await api('GET', '/verify')).isPrivate).toBe(1)
        await until(sel => !document.querySelector(sel)?.disabled, toggle)
        await page.click(toggle)
        await until(sel => document.querySelector(sel)?.getAttribute('aria-checked') === 'false', toggle)
        expect((await api('GET', '/verify')).isPrivate).toBe(0)
    })

    test('on a phone the feed fits the screen and the menu opens', async () => {
        await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true })
        await open('/profile/feed')
        await page.waitForSelector(card())
        await sleep(500)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow).toBeLessThanOrEqual(1)

        await page.click('button[aria-label="Open menu"]')
        await page.waitForSelector('button[aria-label="Close menu"]')
        expect(await hasText('Notifications')).toBe(true)
        await page.setViewport({ width: 1366, height: 850 })
    })

    test('logging out ends the session', async () => {
        await open('/profile/feed')
        await page.waitForSelector('button[aria-label="Log out"]')
        await page.click('button[aria-label="Log out"]')
        await until(() => location.pathname === '/login')

        await open('/profile/feed')
        await until(() => location.pathname === '/login')

        // And the same account can log in again through the form
        await page.type('#login', me.login)
        await page.type('#password', me.password)
        await clickByText('Log in')
        await until(() => location.pathname === '/profile/feed')
    })
})
