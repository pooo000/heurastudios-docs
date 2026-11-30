// A page's MDX as plain Markdown: what Copy page copies, what /<page>.md serves and what llms-full.txt joins.
// The components a page can use (src/components/mdx/index.ts) are written out in Markdown's own terms; a diagram
// becomes its description (src/lib/diagrams.ts).
import { DIAGRAMS } from "./diagrams";
import { SITE } from "../site";

const absolute = (url: string) => (url.startsWith("/") ? `${SITE.docs}${url}` : url);
const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`${name}=(?:"([^"]*)"|\\{(\\d+)\\})`));
  return m ? (m[1] ?? m[2]) : undefined;
};
const quote = (text: string, label: string) => {
  const body = text.trim().split("\n").map((l) => (l.trim() ? `> ${l.replace(/^\s{0,4}/, "")}` : ">")).join("\n");
  return `> **${label}:**\n>\n${body}`;
};

export function toMarkdown(body: string): string {
  let md = body.replace(/\r\n/g, "\n");
  // callouts
  for (const [tag, label] of [["Note", "Note"], ["Tip", "Tip"], ["Warning", "Important"]] as const) {
    md = md.replace(new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g"), (_m, attrs = "", inner) => {
      const title = attrs ? attr(attrs, "title") : undefined;
      return quote(inner, title ? `${label}: ${title}` : label);
    });
  }
  // cards
  md = md.replace(/<Cards[^>]*>|<\/Cards>/g, "");
  md = md.replace(/<Card\s([^>]*)>([\s\S]*?)<\/Card>/g, (_m, attrs, inner) => {
    const title = attr(attrs, "title") ?? "";
    const link = attr(attrs, "href");
    const text = inner.trim().replace(/\s+/g, " ");
    return link ? `- [${title}](${absolute(link)}): ${text}` : `- **${title}**: ${text}`;
  });
  // steps
  let n = 0;
  md = md.replace(/<Steps>|<\/Steps>/g, () => {
    n = 0;
    return "";
  });
  md = md.replace(/<Step\s([^>]*)>([\s\S]*?)<\/Step>/g, (_m, attrs, inner) => {
    n += 1;
    const body = inner.trim().split("\n").map((l: string) => l.replace(/^\s{0,4}/, "")).join("\n");
    return `**Step ${n}. ${attr(attrs, "title") ?? ""}**\n\n${body}\n`;
  });
  // tabs
  md = md.replace(/<Tabs>|<\/Tabs>|<\/Tab>/g, "");
  md = md.replace(/<Tab\s([^>]*)>/g, (_m, attrs) => `**${attr(attrs, "title") ?? ""}**\n`);
  // script examples, and script blocks (a script is Markdown to everything outside these docs)
  md = md.replace(/<Kind\s[^>]*>([\s\S]*?)<\/Kind>/g, (_m, inner) => `\`${inner.trim()}\``);
  md = md.replace(/^(\s*)```script\b/gm, "$1```md");
  // api
  md = md.replace(/<Endpoint\s([^>]*)\/>/g, (_m, attrs) => `\`${attr(attrs, "method")} https://app.heurastudios.com${attr(attrs, "path")}\``);
  md = md.replace(/<Params(\s[^>]*)?>/g, (_m, attrs = "") => {
    const title = attrs ? attr(attrs, "title") : undefined;
    return title ? `**${title}**\n` : "";
  });
  md = md.replace(/<\/Params>/g, "");
  md = md.replace(/<Param\s([^>]*)>([\s\S]*?)<\/Param>/g, (_m, attrs, inner) => {
    const bits = [attr(attrs, "type"), /\brequired\b/.test(attrs) ? "required" : "optional"].filter(Boolean).join(", ");
    const def = attr(attrs, "default");
    return `- \`${attr(attrs, "name")}\` (${bits}${def ? `, default \`${def}\`` : ""}): ${inner.trim().replace(/\s*\n\s*/g, " ")}`;
  });
  md = md.replace(/<Plan(\s[^>]*)?\/>/g, (_m, attrs = "") => `*Available on ${(attrs && attr(attrs, "on")) || "Pro and Studio"} plans.*`);
  // screenshots: the light one, linked, with its caption
  md = md.replace(/<Screenshot\s([^>]*)\/>/g, (_m, attrs) => {
    const caption = attr(attrs, "caption");
    return `![${attr(attrs, "alt") ?? ""}](${absolute(`/screens/${attr(attrs, "name")}-light.webp`)})${caption ? `\n\n*${caption}*` : ""}`;
  });
  // diagrams
  md = md.replace(/<([A-Z][A-Za-z]+)((?:\s[^>]*)?)\/>/g, (m, name, attrs) => {
    if (!DIAGRAMS[name]) return m;
    const caption = attrs ? attr(attrs, "caption") : undefined;
    return `*Diagram: ${DIAGRAMS[name]}*${caption ? `\n\n*${caption}*` : ""}`;
  });
  // site-relative links become absolute, so the text works anywhere
  md = md.replace(/\]\((\/[^)\s]*)\)/g, (_m, url) => `](${absolute(url)})`);
  return dedent(md).replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

// Content nested in components is indented in the MDX; in Markdown that indentation would turn prose into code.
// Prose lines lose their indentation, and a code fence keeps only what's inside it relative to its opening line.
function dedent(md: string): string {
  const out: string[] = [];
  let fence: { indent: number } | null = null;
  for (const line of md.split("\n")) {
    const trimmed = line.trimStart();
    const indent = line.length - trimmed.length;
    if (!fence && trimmed.startsWith("```")) {
      fence = { indent };
      out.push(trimmed);
    } else if (fence && trimmed.startsWith("```")) {
      fence = null;
      out.push(trimmed);
    } else if (fence) {
      out.push(line.slice(Math.min(fence.indent, indent)));
    } else {
      out.push(trimmed);
    }
  }
  return out.join("\n");
}

export function pageMarkdown(entry: { id: string; body?: string; data: { title: string; description: string } }): string {
  const url = `${SITE.docs}/${entry.id}/`;
  return [
    `> ## Documentation index`,
    `> Fetch the complete documentation index at: ${SITE.docs}/llms.txt`,
    `> Use this file to discover all available pages before exploring further.`,
    "",
    `# ${entry.data.title}`,
    "",
    `> ${entry.data.description}`,
    "",
    `Source: ${url}`,
    "",
    toMarkdown(entry.body ?? ""),
  ].join("\n");
}
