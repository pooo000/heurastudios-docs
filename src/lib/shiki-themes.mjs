// Monochrome code themes in the Heura Studios palette: black and white, with weight and grey doing the work color
// would. Light pairs with the white page, dark with the black one.
const scopes = (ink, ink2, ink3) => [
  { scope: ["comment", "punctuation.definition.comment", "string.comment"], settings: { foreground: ink3, fontStyle: "italic" } },
  { scope: ["string", "string.quoted", "string.template", "string.unquoted", "markup.inline.raw"], settings: { foreground: ink2 } },
  { scope: ["constant.numeric", "constant.language", "constant.character", "constant.other"], settings: { foreground: ink2 } },
  { scope: ["keyword", "keyword.control", "storage", "storage.type", "storage.modifier", "keyword.operator.new",
      "keyword.operator.expression", "variable.language"], settings: { foreground: ink, fontStyle: "bold" } },
  { scope: ["entity.name.function", "support.function", "meta.function-call", "entity.name.class", "entity.name.type",
      "support.class"], settings: { foreground: ink } },
  { scope: ["support.type.property-name", "meta.object-literal.key", "entity.name.tag", "entity.other.attribute-name",
      "variable.other.property"], settings: { foreground: ink } },
  { scope: ["punctuation", "meta.brace", "keyword.operator", "punctuation.separator", "punctuation.definition"],
    settings: { foreground: ink2 } },
  { scope: ["variable", "variable.parameter", "variable.other"], settings: { foreground: ink } },
  { scope: ["markup.heading", "markup.bold"], settings: { foreground: ink, fontStyle: "bold" } },
  { scope: ["markup.italic"], settings: { foreground: ink, fontStyle: "italic" } },
];

export const heuraLight = {
  name: "heura-light",
  type: "light",
  colors: { "editor.background": "#f7f7f7", "editor.foreground": "#000000" },
  fg: "#000000",
  bg: "#f7f7f7",
  tokenColors: [{ settings: { foreground: "#000000" } }, ...scopes("#000000", "#555555", "#8a8a8a")],
};

export const heuraDark = {
  name: "heura-dark",
  type: "dark",
  colors: { "editor.background": "#0d0d0d", "editor.foreground": "#f5f5f5" },
  fg: "#f5f5f5",
  bg: "#0d0d0d",
  tokenColors: [{ settings: { foreground: "#f5f5f5" } }, ...scopes("#f5f5f5", "#b0b0b0", "#7a7a7a")],
};

// A fence's meta can name the block: ```python title="train.py"
export const codeTitle = {
  name: "heura-code-title",
  pre(node) {
    const raw = this.options?.meta?.__raw || "";
    const m = raw.match(/title="([^"]+)"/);
    if (m) node.properties["data-title"] = m[1];
  },
};
