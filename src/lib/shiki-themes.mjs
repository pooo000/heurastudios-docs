// Code colors from Rosé Pine, the Studio app's palette: Rosé Pine Dawn on the light page, Rosé Pine on the dark one.
// Rosé Pine's gold and Dawn's rose are left out (no orange in Corantic's design), and the light colors are darkened
// where Dawn's own would fall under 4.5:1 contrast on the code background.
//   keywords: pine   strings: foam   functions: iris   numbers, constants and types: love   punctuation: subtle
// script.md (script-lang.mjs) colors each line by its kind instead: see scriptKinds below.
const theme = (name, type, c, k) => ({
  name,
  type,
  colors: { "editor.background": c.bg, "editor.foreground": c.text },
  fg: c.text,
  bg: c.bg,
  tokenColors: [
    { settings: { foreground: c.text } },
    { scope: ["comment", "punctuation.definition.comment", "string.comment"], settings: { foreground: c.comment, fontStyle: "italic" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator", "punctuation.separator", "punctuation.terminator",
        "punctuation.accessor", "punctuation.definition", "meta.delimiter"], settings: { foreground: c.subtle } },
    { scope: ["keyword", "keyword.control", "storage", "storage.type", "storage.modifier", "keyword.operator.new",
        "keyword.operator.expression", "keyword.operator.logical.python", "keyword.other", "variable.language",
        "entity.name.tag", "constant.other.option", "punctuation.definition.template-expression",
        "punctuation.section.embedded", "constant.character.escape"], settings: { foreground: c.pine } },
    { scope: ["string", "string.quoted", "string.template", "string.unquoted", "markup.inline.raw", "markup.raw",
        "punctuation.definition.string", "string.quoted.single.sql", "string.quoted.double.sql"], settings: { foreground: c.foam } },
    { scope: ["entity.name.function", "support.function", "meta.function-call.generic", "variable.function",
        "entity.name.command", "support.function.builtin", "meta.object-literal.key", "support.type.property-name",
        "entity.other.attribute-name", "string.other.link", "markup.underline.link"], settings: { foreground: c.iris } },
    { scope: ["constant.numeric", "constant.language", "constant.character", "constant.other", "support.constant",
        "entity.name.type", "entity.name.class", "support.class", "support.type", "entity.other.inherited-class",
        "variable.other.normal.shell", "variable.other.special.shell", "punctuation.definition.variable.shell",
        "variable.other.constant"], settings: { foreground: c.love } },
    { scope: ["variable", "variable.parameter", "variable.other.readwrite", "variable.other.property",
        "variable.other.object", "meta.definition.variable"], settings: { foreground: c.text } },
    { scope: ["markup.heading", "entity.name.section", "markup.heading punctuation.definition.heading"], settings: { foreground: c.pine, fontStyle: "bold" } },
    { scope: ["markup.bold"], settings: { fontStyle: "bold" } },
    { scope: ["markup.italic"], settings: { fontStyle: "italic" } },
    { scope: ["kind.identity"], settings: { foreground: k.identity } },
    { scope: ["kind.voice"], settings: { foreground: k.voice } },
    { scope: ["kind.rule"], settings: { foreground: k.rule } },
    { scope: ["kind.fact"], settings: { foreground: k.fact } },
  ],
});

// Rosé Pine Dawn, darkened to 4.5:1 or more on #f7f7f7 where needed
const dawn = {
  bg: "#f7f7f7",
  text: "#575279",
  subtle: "#797593",
  comment: "#77728d",
  pine: "#286983",
  foam: "#377680",
  iris: "#7d6798",
  love: "#a2566c",
};

// Rosé Pine (its brighter Moon pine, for contrast on the black page)
const main = {
  bg: "#0d0d0d",
  text: "#e0def4",
  subtle: "#908caa",
  comment: "#817c9c",
  pine: "#3e8fb0",
  foam: "#9ccfd8",
  iris: "#c4a7e7",
  love: "#eb6f92",
};

// The kinds of a script line, as the Studio's editor colors them: who it is in iris, a rule in pine (foam when dark).
// The Studio's voice is rose and its facts gold when dark; both read orange, so voice takes love, and a fact keeps the
// plain text color (Dawn has no fourth color left that isn't orange). The Kind component colors examples the same way.
export const scriptKinds = {
  light: { identity: dawn.iris, voice: dawn.love, rule: dawn.pine, fact: dawn.text },
  dark: { identity: main.iris, voice: main.love, rule: main.foam, fact: main.text },
};

export const codeLight = theme("corantic-rose-pine-dawn", "light", dawn, scriptKinds.light);
export const codeDark = theme("corantic-rose-pine", "dark", main, scriptKinds.dark);

// A fence's meta can name the block: ```python title="train.py"
export const codeTitle = {
  name: "corantic-code-title",
  pre(node) {
    const raw = this.options?.meta?.__raw || "";
    const m = raw.match(/title="([^"]+)"/);
    if (m) node.properties["data-title"] = m[1];
  },
};
