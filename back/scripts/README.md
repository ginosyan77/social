# Database Population Scripts

Այս script-ները օգնում են database-ը լցնել թեստային տվյալներով:

## Script-ներ

### 1. `populate-test-data.js`
Ստեղծում է թեստային օգտատերեր և նրանց գործողությունները:
- Ստեղծում է 8 թեստային օգտատեր
- Նրանք հետևում են ձեզ
- Նրանք ստեղծում են գրառումներ
- Նրանք ստեղծում են stories
- Նրանք ուղարկում են հաղորդագրություններ

**Օգտագործում:**
```bash
npm run populate
# կամ
node scripts/populate-test-data.js [user-id]
```

### 2. `add-user-posts.js`
Ավելացնում է գրառումներ ձեր համար և ստեղծում է գործողություններ:
- Ստեղծում է 5 գրառում ձեր համար
- Ավելացնում է likes, comments, reposts

**Օգտագործում:**
```bash
npm run add-posts
# կամ
node scripts/add-user-posts.js
```

### 3. `add-requests-sessions.js`
Ավելացնում է follow requests և sessions:
- Ստեղծում է private օգտատերեր
- Ստեղծում է follow requests
- Ստեղծում է sessions բոլոր օգտատերերի համար

**Օգտագործում:**
```bash
npm run add-requests
# կամ
node scripts/add-requests-sessions.js
```

### 4. `add-user-follows.js`
Ավելացնում է follow-ներ, որտեղ հիմնական օգտատերը հետևում է թեստային օգտատերերին:
- Հիմնական օգտատերը հետևում է public օգտատերերին
- Private օգտատերերին ուղարկվում են follow requests

**Օգտագործում:**
```bash
npm run add-follows
# կամ
node scripts/add-user-follows.js
```

### 5. `show-database-summary.js`
Ցույց է տալիս database-ի summary:
- Ցույց է տալիս բոլոր աղյուսակների տվյալների քանակը

**Օգտագործում:**
```bash
npm run summary
# կամ
node scripts/show-database-summary.js
```

## Ամբողջական Setup

Բոլոր script-ները աշխատեցնելու համար:

```bash
cd back
npm run populate      # Ստեղծում է օգտատերեր և նրանց գործողությունները
npm run add-posts      # Ավելացնում է ձեր գրառումները
npm run add-requests   # Ավելացնում է requests և sessions
npm run add-follows    # Ավելացնում է follow-ներ (դուք հետևում եք մյուսներին)
npm run summary        # Ցույց է տալիս summary
```

## Database Tables

Script-ները լցնում են հետևյալ աղյուսակները:

- ✅ **users** - օգտատերեր
- ✅ **SESSION** - sessions
- ✅ **posts** - գրառումներ
- ✅ **comments** - մեկնաբանություններ
- ✅ **likes** - likes
- ✅ **follows** - հետևումներ
- ✅ **requests** - follow requests
- ✅ **notifications** - notifications
- ✅ **reposts** - reposts
- ✅ **stories** - stories
- ✅ **messages** - հաղորդագրություններ

## Նշումներ

- Script-ները կարող են աշխատեցնել մի քանի անգամ - նրանք ստուգում են, արդյոք տվյալներն արդեն կան
- Եթե script-ը աշխատեցնում եք կրկին, այն կավելացնի նոր տվյալներ, բայց չի կրկնօրինակի արդեն գոյություն ունեցողները
- Test օգտատերերի password-ը `test123456` է

