/**
 * Generates 5000 unique SEO queries clustered by topic for Ginosyan's social platform.
 * Run from repo root: node back/scripts/generate-seo-queries.mjs
 */
import { writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import {
  clusters,
  TARGET_TOTAL,
  buildAllSections,
} from "./seo-queries-core.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "..", "SEO-queries-5000.md");

const allSections = buildAllSections();

let md = `# SEO հարցումների բազա — Ginosyan's սոցիալական ցանց

Նախագծի հիման վրա հավաքված **5000** որոնման հարցում (long-tail), խմբավորված **12 թեմատիկ կլաստերի** մեջ։ Օգտագործման նպատակ՝ բովանդակության պլանավորում, մետա-թեգեր, բլոգի հոդվածների գաղափարներ, PPC և օրգանիկ SEO։

## Մեթոդաբանություն

1. **Սերմեր (seeds)** — յուրաքանչյուր կլաստերի համար 9–12 հիմնական արտահայտություն (կայքի ֆիչերներ, բրենդ, տեխնոլոգիա)։
2. **Բազմապատկում** — նախածանցեր (ինչպես, how to, best…) և վերջածանցեր (Հայաստանում, 2026, tutorial…)։
3. **Եզակիություն** — կրկնվող տողերը հանված են; անհրաժեշտության դեպքում ավելացվել են ինդեքսավորված տարբերակներ։
4. **Բաշխում** — մոտավորապես հավասար մասերով ըստ կլաստերի (~416–417 հարցում/կլաստեր)։
5. **Cluster → keyword** — յուրաքանչյուր հարցման տողում բացահայտ գրված է **կլաստերի ID-ն** և **որոնման հարցումը** (\`cluster_id\` — keyword), որպեսզի mapping-ը հստակ լինի առանց հավելյալ բացատրության։

## Կատեգորիաների քարտեզ (կլաստերներ)

| ID | Հայերեն անվանում | English |
|----|------------------|---------|
`;

for (const c of clusters) {
  md += `| \`${c.id}\` | ${c.nameHy} | ${c.nameEn} |\n`;
}

md += `
| **Ընդհանուր** | **5000 հարցում** | — |

---

## Cluster → keyword (ըստ կլաստերի)

Յուրաքանչյուր տողի ձևաչափը՝ **\`cluster_id\` — keyword** (որոնման հարցում)։ Կլաստերները պահված են որպես ենթաբաժիններ՝ հեշտ ընթերցման համար։

`;

let globalIdx = 1;
for (const s of allSections) {
  const c = s.cluster;
  md += `### \`${c.id}\` — ${c.nameHy}\n\n`;
  md += `*${c.nameEn} · ${s.queries.length} հարցում*\n\n`;
  for (const q of s.queries) {
    md += `${globalIdx}. **\`${c.id}\`** — ${q}\n`;
    globalIdx++;
  }
  md += "\n";
}

md += `---
*Արտադրված է \`node back/scripts/generate-seo-queries.mjs\` սկրիպտով*
`;

writeFileSync(OUT, md, "utf8");
const total = allSections.reduce((a, s) => a + s.queries.length, 0);
console.log("Wrote", OUT);
console.log("Total queries:", total);
console.log("Expected:", TARGET_TOTAL);
