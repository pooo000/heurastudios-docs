// Code colors from Rosé Pine, the Studio app's palette: Rosé Pine Dawn on the light page, Rosé Pine on the dark one.
// Rosé Pine's gold and Dawn's rose are left out (no orange in Heura's design), and the light colors are darkened
// where Dawn's own would fall under 4.5:1 contrast on the code background.
//   keywords: pine   strings: foam   functions: iris   numbers, constants and types: love   punctuation: subtle
const theme = (name, type, c) => ({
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
  ],
});

// Rosé Pine Dawn, darkened to 4.5:1 or more on #f7f7f7 where needed
export const heuraLight = theme("heura-rose-pine-dawn", "light", {
  bg: "#f7f7f7",
  text: "#575279",
  subtle: "#797593",
  comment: "#77728d",
  pine: "#286983",
  foam: "#377680",
  iris: "#7d6798",
  love: "#a2566c",
});

// Rosé Pine (its brighter Moon pine, for contrast on the black page)
export const heuraDark = theme("heura-rose-pine", "dark", {
  bg: "#0d0d0d",
  text: "#e0def4",
  subtle: "#908caa",
  comment: "#817c9c",
  pine: "#3e8fb0",
  foam: "#9ccfd8",
  iris: "#c4a7e7",
  love: "#eb6f92",
});

// A fence's meta can name the block: ```python title="train.py"
export const codeTitle = {
  name: "heura-code-title",
  pre(node) {
    const raw = this.options?.meta?.__raw || "";
    const m = raw.match(/title="([^"]+)"/);
    if (m) node.properties["data-title"] = m[1];
  },
};
