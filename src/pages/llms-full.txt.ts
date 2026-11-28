import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { ALL_IDS } from "../nav";
import { toMarkdown } from "../lib/markdown";
import { SITE } from "../site";

// Every page as Markdown, in the sidebar's order, in one file.
export const GET: APIRoute = async () => {
  const docs = await getCollection("docs");
  const byId = Object.fromEntries(docs.map((d) => [d.id, d]));
  const parts = ALL_IDS.filter((id) => byId[id]).map((id) => {
    const d = byId[id];
    return `# ${d.data.title}\n\nSource: ${SITE.docs}/${id}/\n\n> ${d.data.description}\n\n${toMarkdown(d.body ?? "")}`;
  });
  return new Response(parts.join("\n\n---\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
