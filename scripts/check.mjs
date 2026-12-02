// Checks the built site (dist/) before it ships. Run after `npm run build`; exits 1 on any problem.
//  1. every page in the navigation is built, with its Markdown copy, and no page is left out of the navigation;
//  2. every internal link and #anchor resolves;
//  3. every page has a title and a description;
//  4. the house rules hold: no emoji, no "Try it", no prices, no old company name (Ostravanne, Heura Studios), no "no-code";
//  5. llms.txt lists every page, and the search index exists;
//  6. every screenshot shows, in both themes, with alt text, and no screenshot file goes unused.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const DIST = new URL("../dist/", import.meta.url).pathname;
const problems = [];
const fail = (msg) => problems.push(msg);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk(DIST);
const html = files.filter((f) => f.endsWith(".html"));
const text = files.filter((f) => /\.(html|md|txt|xml)$/.test(f) && !f.includes("/pagefind/"));

// 1. navigation <-> pages
const nav = readFileSync(new URL("../src/nav.ts", import.meta.url), "utf8");
const tabsBlock = nav.slice(nav.indexOf("export const TABS"), nav.indexOf("export const ALL_IDS"));
const ids = [...tabsBlock.matchAll(/items:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
const contentDir = new URL("../src/content/docs/", import.meta.url).pathname;
const pages = walk(contentDir).filter((f) => f.endsWith(".mdx")).map((f) => f.slice(contentDir.length, -4));
for (const id of ids) {
  if (!existsSync(join(DIST, id, "index.html"))) fail(`nav page not built: ${id}`);
  if (!existsSync(join(DIST, `${id}.md`))) fail(`no Markdown copy: ${id}.md`);
}
for (const p of pages) if (!ids.includes(p)) fail(`page not in the navigation: ${p}`);
if (new Set(ids).size !== ids.length) fail("a page is listed twice in the navigation");

// 2. links and anchors
const idsIn = new Map();
const anchorsOf = (file) => {
  if (!idsIn.has(file)) idsIn.set(file, new Set([...readFileSync(file, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idsIn.get(file);
};
function target(path) {
  if (path.endsWith("/")) return join(DIST, path, "index.html");
  if (extname(path)) return join(DIST, path);
  return null; // no trailing slash on a page: GitHub Pages redirects, but our links should never need it
}
for (const file of html) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, "&");
    if (!url.startsWith("/") || url.startsWith("//")) continue;
    if (url.startsWith("/_astro/") || url.startsWith("/pagefind/")) continue;
    const [pathq, hash] = url.split("#");
    const path = pathq.split("?")[0];
    const t = target(path);
    if (!t) { fail(`${file.slice(DIST.length)}: link without a trailing slash: ${url}`); continue; }
    if (!existsSync(t)) { fail(`${file.slice(DIST.length)}: broken link ${url}`); continue; }
    if (hash && t.endsWith(".html") && !anchorsOf(t).has(decodeURIComponent(hash))) fail(`${file.slice(DIST.length)}: missing anchor ${url}`);
  }
  // same-page anchors (On this page)
  for (const m of src.matchAll(/\shref="#([^"]+)"/g)) {
    if (!anchorsOf(file).has(decodeURIComponent(m[1]))) fail(`${file.slice(DIST.length)}: missing anchor #${m[1]}`);
  }
  // 3. title and description
  if (!/<title>[^<]{3,}<\/title>/.test(src)) fail(`${file.slice(DIST.length)}: no title`);
  if (!/<meta name="description" content="[^"]{20,}"/.test(src)) fail(`${file.slice(DIST.length)}: no description`);
}

// 4. house rules, on what readers see (tags, scripts and styles stripped)
const visible = (s) => s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ")
  .replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
const RULES = [
  [/\btry it\b/i, "a \"Try it\" label"],
  [/(?:US)?\$\s?\d|\bUSD\b|\d\s?(?:dollars|cents)\b/i, "a price"],
  [/ostravanne|ostrevanne|ostervanne/i, "the old company name"],
  [/heura[\s\u00a0]+studios?\b/i, "the old name (now Corantic)"],
  [/\bheura-studios\b(?!-demo)/i, "the old MCP name (now corantic)"],
  [/docs\.heurastudios\.com|(?<![\w@.-])heurastudios\.com/i, "the old site's address (now corantic.com)"],
  [/\bno[- ]code\b/i, "\"no-code\""],
];
for (const file of text) {
  const raw = readFileSync(file, "utf8");
  const body = file.endsWith(".html") ? visible(raw) : raw;
  const emoji = body.match(EMOJI);
  if (emoji) fail(`${file.slice(DIST.length)}: emoji ${JSON.stringify(emoji[0])}`);
  for (const [re, what] of RULES) {
    const hit = body.match(re);
    if (hit) fail(`${file.slice(DIST.length)}: ${what}: ${JSON.stringify(body.slice(Math.max(0, hit.index - 30), hit.index + 40))}`);
  }
}

// 5. llms.txt and search
const llms = existsSync(join(DIST, "llms.txt")) ? readFileSync(join(DIST, "llms.txt"), "utf8") : "";
if (!llms) fail("no llms.txt");
for (const id of ids) if (!llms.includes(`https://docs.corantic.com/${id}.md`)) fail(`llms.txt doesn't list ${id}`);
if (!existsSync(join(DIST, "llms-full.txt"))) fail("no llms-full.txt");
if (!existsSync(join(DIST, "pagefind", "pagefind.js"))) fail("no search index (run pagefind after the build)");
if (!existsSync(join(DIST, "CNAME"))) fail("no CNAME");

// 6. screenshots
const shown = new Set();
for (const file of html) {
  const page = readFileSync(file, "utf8");
  for (const fig of page.matchAll(/<figure class="shot">([\s\S]*?)<\/figure>/g)) {
    const imgs = [...fig[1].matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    const themes = imgs.map((tag) => (tag.match(/src="\/screens\/[^"]+-(light|dark)\.webp"/) || [])[1]).sort().join();
    if (themes !== "dark,light") fail(`${file.slice(DIST.length)}: a screenshot without both themes`);
    for (const tag of imgs) {
      const src = (tag.match(/src="([^"]+)"/) || [])[1] || "";
      shown.add(src);
      if (!existsSync(join(DIST, src))) fail(`${file.slice(DIST.length)}: ${src} doesn't exist`);
      if (!/\balt="[^"]+"/.test(tag)) fail(`${file.slice(DIST.length)}: ${src} has no alt text`);
    }
  }
}
const screensDir = join(DIST, "screens");
for (const f of existsSync(screensDir) ? readdirSync(screensDir) : []) {
  if (!shown.has(`/screens/${f}`)) fail(`screens/${f} isn't on any page`);
}

if (problems.length) {
  console.error(`check: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
console.log(`check: OK (${ids.length} pages, ${html.length} HTML files, ${text.length} text files, ${shown.size} screenshots)`);
