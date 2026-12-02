import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { TABS } from "../nav";
import { SITE } from "../site";

// The index an agent reads first (llmstxt.org): every page, grouped as the sidebar groups them, with its .md address.
export const GET: APIRoute = async () => {
  const docs = await getCollection("docs");
  const byId = Object.fromEntries(docs.map((d) => [d.id, d]));
  const lines = [
    "# Heura Studios",
    "",
    "> Heura Studios is post-training infrastructure: write a model's script, bring data, define evals, train LoRA adapters on open base models, and ship versions that pass a release gate as an OpenAI-compatible API, a website agent or a downloadable adapter. Agents can operate the Studio over MCP.",
    "",
    `Each page is also served as Markdown: add .md to its address (for example ${SITE.docs}/quickstart.md). The whole set in one file: ${SITE.docs}/llms-full.txt`,
    "",
  ];
  for (const tab of TABS) {
    for (const group of tab.groups) {
      lines.push(`## ${tab.label}: ${group.label}`, "");
      for (const id of group.items) {
        const d = byId[id];
        if (d) lines.push(`- [${d.data.title}](${SITE.docs}/${id}.md): ${d.data.description}`);
      }
      lines.push("");
    }
  }
  lines.push("## Optional", "", `- [Book a demo](${SITE.demo})`, `- [Heura Studios](${SITE.app})`, `- [heurastudios.com](${SITE.home})`, "");
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
