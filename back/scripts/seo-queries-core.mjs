/**
 * Shared SEO query generation for MD export and Excel export.
 */

export const clusters = [
  {
    id: "brand-platform",
    nameHy: "Բրենդ, հարթակ, ընդհանուր",
    nameEn: "Brand & platform",
    seeds: [
      "Ginosyan social network",
      "Ginosyan's platform",
      "սոցիալական ցանց Ginosyan",
      "Ginosyan կայք",
      "սոցիալական ցանց հայերեն",
      "օնլայն սոցիալական ցանց",
      "նոր սոցիալական ցանց",
      "Instagram-like social network Armenia",
      "mini social network React",
      "student social network project",
      "օնլայն համայնք",
      "միկրոբլոգինգ հարթակ",
    ],
  },
  {
    id: "auth",
    nameHy: "Գրանցում և մուտք",
    nameEn: "Signup & login",
    seeds: [
      "գրանցում սոցիալական ցանց",
      "մուտք օնլայն հարթակ",
      "login social network",
      "signup new account",
      "մոռացել եմ գաղտնաբառը",
      "JWT մուտք",
      "անվտանգ գրանցում",
      "email հաստատում",
      "logout բոլոր սարքերից",
      "սեսիայի կառավարում",
      "OAuth սոցիալ մուտք",
    ],
  },
  {
    id: "profile-account",
    nameHy: "Պրոֆիլ և հաշիվ",
    nameEn: "Profile & account",
    seeds: [
      "խմբագրել պրոֆիլ",
      "պրոֆիլ նկար փոխել",
      "անձնական էջ",
      "username փոխել",
      "bio սոցիալական ցանց",
      "ակնթարթային պատկերասրահ",
      "հաշվի կարգավորումներ",
      "կրկնօրինակ հաշիվ",
      "պրոֆիլի հղում կիսվել",
      "cover photo",
    ],
  },
  {
    id: "posts-feed",
    nameHy: "Գրառումներ, ֆիդ, մեկնաբանություններ",
    nameEn: "Posts, feed, comments",
    seeds: [
      "նորությունների ժապավեն",
      "ֆիդ անձնալակրգավորում",
      "գրառում ստեղծել",
      "լայք պոստ",
      "մեկնաբանություն ավելացնել",
      "ռեպոստ",
      "հեռացնել գրառում",
      "քրոնոլոգիական ֆիդ",
      "մեդիա ավելացնել գրառմանը",
      "թագեր գրառմանը",
      "քոմենթի ծանուցում",
    ],
  },
  {
    id: "social-graph",
    nameHy: "Հետևում, հետևորդներ, հարցումներ",
    nameEn: "Follow, followers, requests",
    seeds: [
      "follow unfollow",
      "հետևորդների ցանկ",
      "հետևած օգտատերեր",
      "ընկերության հարցում",
      "follower count",
      "բլոկել օգտատիրոջ",
      "փոխադարձ հետևում",
      "suggested users",
      "close friends list",
      "մյուտ օգտատեր",
    ],
  },
  {
    id: "messages",
    nameHy: "Ուղիղ հաղորդագրություններ",
    nameEn: "Direct messages",
    seeds: [
      "ուղիղ հաղորդագրություն",
      "DM սոցիալական ցանց",
      "չատ օնլայն",
      "նամակ ուղարկել",
      "խոսակցության պատմություն",
      "նոր հաղորդագրություն",
      "նկար ուղարկել DM",
      "խմբային չատ",
      "մեսենջեր ծանուցում",
      "տեքստի ձևաչափ",
    ],
  },
  {
    id: "stories",
    nameHy: "Սթորիներ",
    nameEn: "Stories",
    seeds: [
      "սթորի 24 ժամ",
      "ժամանակավոր գրառում",
      "սթորիներ դիտել",
      "սթորի ավելացնել",
      "story viewer",
      "սթորի պատասխան",
      "highlight սթորիներ",
      "սթորի վիդեո",
      "սթորի անկյունային նշան",
    ],
  },
  {
    id: "notifications-activity",
    nameHy: "Ծանուցումներ և ակտիվություն",
    nameEn: "Notifications & activity",
    seeds: [
      "push ծանուցում",
      "չկարդացած ծանուցումներ",
      "ակտիվության ժապավեն",
      "ինչ է տեղի ունեցել",
      "ծանուցումների կարգավորում",
      "email digest",
      "լայքի ծանուցում",
      "follow ծանուցում",
      "մեկնաբանության ալերտ",
    ],
  },
  {
    id: "search-discovery",
    nameHy: "Որոնում, հեշթեգներ, թրենդինգ",
    nameEn: "Search, hashtags, trending",
    seeds: [
      "որոնում օգտատերեր",
      "հեշթեգ էջ",
      "թրենդինգ թեմաներ",
      "hashtag feed",
      "բանալի բառով որոնում",
      "ֆիլտր արդյունքներ",
      "explore էջ",
      "տեսականի որոնում",
      "autocomplete որոնում",
    ],
  },
  {
    id: "privacy-settings",
    nameHy: "Գաղտնիություն և կարգավորումներ",
    nameEn: "Privacy & settings",
    seeds: [
      "փակ պրոֆիլ",
      "գաղտնիության քաղաքականություն",
      "թաքցնել գրառումը",
      "փոխել գաղտնաբառ",
      "հաշվի ջնջում",
      "տվյալների արտահանում",
      "երկու գործոն",
      "ակտիվ սեսիաներ",
      "լոկացիա կիսվել",
    ],
  },
  {
    id: "tech-stack",
    nameHy: "Տեխնոլոգիա և API",
    nameEn: "Tech & API",
    seeds: [
      "React TypeScript social app",
      "Express REST API",
      "SQLite social network",
      "JWT authentication",
      "Tailwind CSS UI",
      "Vite React project",
      "Axios API client",
      "multer file upload",
      "bcrypt password hash",
      "React Router nested routes",
    ],
  },
  {
    id: "seo-local",
    nameHy: "Տեղային և համեմատական",
    nameEn: "Local & comparison",
    seeds: [
      "սոցիալական ցանց Հայաստան",
      "օնլայն համայնք Երևան",
      "Instagram այլընտրանք",
      "Facebook vs նոր հարթակ",
      "օնլայն շփում հայերեն",
      "Telegram vs սոց ցանց",
      "Twitter X համեմատություն",
      "LinkedIn տարբերություն",
      "TikTok short video",
      "Discord համայնք",
    ],
  },
];

export const prefixes = [
  "",
  "ինչպես ",
  "որտեղ ",
  "ինչու ",
  "արդյոք ",
  "լավագույն ",
  "արագ ",
  "անվճար ",
  "հայերեն ",
  "2026 ",
  "նոր ",
  "օնլայն ",
  "հեշտ ",
  "how to ",
  "what is ",
  "best ",
  "free ",
  "where to ",
  "why ",
];

export const suffixes = [
  "",
  " Հայաստանում",
  " հայերեն",
  " օնլայն",
  " 2026",
  " Ginosyan",
  " tutorial",
  " guide",
  " tips",
  " for beginners",
  " step by step",
  " explained",
  " review",
];

export const TARGET_TOTAL = 5000;

function expandCluster(cluster) {
  const list = [];
  for (const seed of cluster.seeds) {
    for (const pre of prefixes) {
      for (const suf of suffixes) {
        const q = `${pre}${seed}${suf}`.replace(/\s+/g, " ").trim();
        list.push(q);
      }
    }
  }
  return list;
}

function hash32(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleDeterministic(arr, seedStr) {
  const a = [...arr];
  let seed = hash32(seedStr);
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @returns {{ cluster: typeof clusters[0], queries: string[] }[]}
 */
export function buildAllSections() {
  const perCluster = Math.floor(TARGET_TOTAL / clusters.length);
  const remainder = TARGET_TOTAL % clusters.length;
  const allSections = [];

  for (let ci = 0; ci < clusters.length; ci++) {
    const c = clusters[ci];
    const need = perCluster + (ci < remainder ? 1 : 0);
    const expanded = expandCluster(c);
    const seen = new Set();
    const out = [];
    const shuffled = shuffleDeterministic(expanded, c.id);

    for (const q of shuffled) {
      if (!seen.has(q)) {
        seen.add(q);
        out.push(q);
        if (out.length >= need) break;
      }
    }

    let salt = 0;
    while (out.length < need) {
      const base = expanded[salt % expanded.length];
      const extra = `${base} [${c.id} ${salt}]`;
      if (!seen.has(extra)) {
        seen.add(extra);
        out.push(extra);
      }
      salt++;
    }

    allSections.push({ cluster: c, queries: out.slice(0, need) });
  }

  return allSections;
}
