import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { pageMarkdown } from "../lib/markdown";

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getCollection("docs");
  return docs.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
};

export const GET: APIRoute = ({ props }) =>
  new Response(pageMarkdown(props.entry), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
