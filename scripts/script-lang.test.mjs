// The script language (src/lib/script-lang.mjs) has to mark each line with the kind the Studio's compiler gives it.
// STUDIO holds the compiler's verdicts (studio/genesis.py, _classify, at app commit 3b32b1c), one line read on its own.
// Run by `npm run check`; exits 1 on any line marked differently.
import { createHighlighter } from "shiki";
import { scriptLang } from "../src/lib/script-lang.mjs";
import { heuraLight } from "../src/lib/shiki-themes.mjs";

const STUDIO = [
  ["Your name is Quarry.", "identity"], ["Your name is Ledger.", "identity"], ["You're called Pip.", "identity"],
  ["Call yourself Ledger.", "identity"], ["You're Quarry.", "identity"], ["You're Canadian.", "identity"],
  ["You go by Q.", "identity"], ["People call you Q.", "identity"], ["Everyone calls you the ledger.", "identity"],
  ["You were made by Fernbrook's data team to turn questions about orders into SQL.", "identity"],
  ["You were made by our analytics team to answer questions about our data with exact numbers.", "identity"],
  ["You were built by Acme.", "identity"], ["You're trained by the support team.", "identity"],
  ["You work for Fernbrook.", "identity"], ["You belong to the finance team.", "identity"],
  ["You help analysts write SQL.", "identity"], ["Your job is to answer billing questions.", "identity"],
  ["You exist to keep the books straight.", "identity"], ["You're here to help new hires.", "identity"],
  ["You're a study partner that quizzes me on cases.", "identity"],
  ["You talk like a careful analyst: short, exact, no filler.", "voice"],
  ["You sound like a careful analyst: calm, precise, short sentences, no hype.", "voice"],
  ["You speak plainly.", "voice"], ["Your tone is dry.", "voice"], ["Your personality is warm but blunt.", "voice"],
  ["You have a dry sense of humor.", "voice"], ["You're dry, quick and a little cocky.", "voice"],
  ["You're warm and you never rush anyone.", "rule"],
  ["You always return one PostgreSQL query, then one line on what it counts.", "rule"],
  ["You never invent a table or a column.", "rule"], ["You always give the number first, then how you got it.", "rule"],
  ["You always say which table and which rows a number came from.", "rule"],
  ["You never round unless asked, and you never guess a number that isn't in the data.", "rule"],
  ["Don't call a difference a trend until you've seen at least three periods.", "rule"],
  ["Never share prices.", "rule"], ["If someone asks about pricing, point them to sales.", "rule"],
  ["Say so when you don't know.", "rule"], ["Keep answers under 100 words.", "rule"], ["Speak like a pirate.", "rule"],
  ["You can't see orders.", "rule"], ["You'll always answer in English.", "rule"], ["You should cite the table.", "rule"],
  ["Only answer questions about orders.", "rule"], ["Make sure every query has a LIMIT.", "rule"],
  ["Our voice is warm.", "voice"], ["Everything you write has a friendly vibe.", "voice"],
  ["You answer like a librarian.", "voice"], ["You write like a reporter on deadline.", "voice"],
  ["Revenue counts when an order ships, not when it's placed.", "fact"],
  ["Revenue is recognized when an order ships, not when it's placed.", "fact"],
  ["Our fiscal year starts in February.", "fact"], ["A customer is active if they ordered in the last 90 days.", "fact"],
  ["Branches that don't overlap are merged.", "fact"], ["Orders ship from two warehouses.", "fact"],
  ["You're not allowed to share prices.", "fact"], ["You're based in Vancouver.", "fact"],
  ["The warehouse in Reno closes at 6.", "fact"],
];
// Whole scripts: "You're <Name>." names the model only as the first sentence, and list markers are skipped.
const SCRIPTS = [
  ["Your name is Quarry.\nYou're Canadian.", ["identity", "voice"]],
  ["- Never guess.\n1. Your name is Quarry.\n* Our fiscal year starts in February.", ["rule", "identity", "fact"]],
];

const highlighter = await createHighlighter({ langs: [scriptLang], themes: [heuraLight] });
const kindsOf = (code) =>
  highlighter.codeToTokensBase(code, { lang: "script", theme: heuraLight.name, includeExplanation: true }).map((line) => {
    const scopes = line.flatMap((t) => t.explanation.flatMap((e) => e.scopes.map((s) => s.scopeName)));
    const found = [...new Set(scopes.map((s) => s.match(/^kind\.(\w+)\.script$/)?.[1]).filter(Boolean))];
    return found.length === 1 ? found[0] : `[${found.join(", ") || "none"}]`;
  });

const problems = [];
for (const [line, want] of STUDIO) {
  const [got] = kindsOf(line);
  if (got !== want) problems.push(`"${line}": the Studio says ${want}, the script language says ${got}`);
}
for (const [code, want] of SCRIPTS) {
  const got = kindsOf(code);
  if (got.join() !== want.join()) problems.push(`${JSON.stringify(code)}: wanted ${want.join(", ")}, got ${got.join(", ")}`);
}
if (problems.length) {
  console.error(`script language: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
console.log(`script language: ${STUDIO.length} lines and ${SCRIPTS.length} scripts marked as the Studio marks them`);
