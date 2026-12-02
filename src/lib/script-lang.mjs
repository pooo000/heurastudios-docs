// script.md, colored the way the Studio's editor colors it: every line takes the color of its kind.
// The kinds, their patterns and their order come from the Studio's compiler (studio/genesis.py, _classify):
// identity first, then voice, then rule, then voice once more; anything left is a fact.
// Two differences: the Studio reads sentence by sentence (the scripts here keep one sentence per line), and it marks
// only the first name, maker and purpose as identity, where a line here is judged on its own.
// scripts/script-lang.test.mjs holds the Studio's own verdicts on a set of lines; npm run check compares them.

const LEAD = String.raw`\s*(?:[-*•–]\s+|\d{1,2}[.)]\s+)?`; // a list marker, which the Studio skips
const opens = (re) => String.raw`^${LEAD}(?=${re}).*$`; // the sentence opens with it (Python's re.match)
const has = (re) => String.raw`^${LEAD}(?=.*?${re}).*$`; // it's anywhere in the sentence (re.search)

const IMPERATIVES = "say|tell|ask|give|offer|point|name|show|cut|keep|use|write|answer|lead|end|start|quote|cite|" +
  "explain|suggest|check|push|stay|be|treat|lay|put|send|pass|hand|come|go|stop|skip|flag|admit|remember|speak|talk|" +
  "refuse|let|help|read|look|take|leave|stick|follow|respond|reply|address|greet|sign|finish|open|close|list|sum|" +
  "summarize|summarise|translate|correct|fix|wait|walk|break|apologize|apologise|thank";
const RULE_OPENS = String.raw`(?i:(?:never|always|don't|do not|no|only|avoid|make sure|if|when|whenever|unless|before|after|${IMPERATIVES})\b)`;
const RULE_YOU = String.raw`(?i:\byou(?:'ll| will)?(?: \w+)? (?:never|always|must|mustn't|should|shouldn't|don't|do not|won't|will not|can't|cannot|only|refuse|avoid)\b)`;
const YOU_ARE_ADJ = String.raw`(?i:you(?:'re| are) (?!a\b|an\b|the\b|called\b|for\b|here\b|based\b|located\b|in\b|at\b|on\b|from\b|made\b|built\b|created\b|trained\b|allowed\b|able\b|not\b|never\b|always\b|only\b)[a-z])`;

const kind = (k, ...matches) => matches.map((match) => ({ name: `kind.${k}.script`, match }));

export const scriptLang = {
  name: "script",
  scopeName: "source.corantic-script",
  patterns: [
    // who it is: its name, what it goes by, who made it or who it works for, what it's for
    ...kind(
      "identity",
      opens(String.raw`(?i:your name is|your name's|you're called|you are called|call yourself)\s+\S`),
      String.raw`\A${LEAD}(?=(?i:you(?:'re| are))\s+[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*)?[.!]*$).*$`, // "You're Quarry.", first line only
      has(String.raw`(?i:\b(?:you go by|people call you|your nickname is|everyone calls you))\s+\S`),
      has(String.raw`(?i:\byou(?:\s+were|\s+are|'re)\s+(?:made|built|created|trained|written)\s+by)\s+\S`),
      opens(String.raw`(?i:you work for|you belong to|you(?:'re| are) for|you work at|you work with)\s+\S`),
      opens(String.raw`(?=.{1,300}$)(?i:you help\b|your job is\b|you exist to\b|you(?:'re| are) here to\b|your purpose is\b|you(?:'re| are) (?:a|an|the) .+\b(?:that|who)\b)`),
    ),
    // how it talks
    ...kind(
      "voice",
      opens(String.raw`(?i:you (?:talk|speak|sound|write|answer|joke|swear)\b|your (?:tone|voice|personality|vibe|style|humor|humour)\b|you have (?:a|an) .*\b(?:voice|tone|personality|sense of humor|sense of humour|vibe)\b)`),
      String.raw`^${LEAD}(?=${YOU_ARE_ADJ})(?!${RULE_OPENS})(?!.*?${RULE_YOU}).*$`, // "You're dry and quick.", unless it's a rule
    ),
    // a rule every answer follows: it opens with an instruction, or says what the model always or never does
    ...kind("rule", String.raw`^${LEAD}(?=${RULE_OPENS}|.*?${RULE_YOU}).*$`),
    ...kind(
      "voice",
      has(String.raw`(?i:\b(?:tone|voice|personality|vibe|talk like|sound like|speak like|write like)\b)`),
      opens(String.raw`(?i:you \w+(?: \w+)? like an? )`),
    ),
    // anything else it should know
    ...kind("fact", String.raw`^.*\S.*$`),
  ],
};
