import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { heuraLight, heuraDark, codeTitle } from "./src/lib/shiki-themes.mjs";
import { scriptLang } from "./src/lib/script-lang.mjs";

export default defineConfig({
  site: "https://docs.heurastudios.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: { light: heuraLight, dark: heuraDark },
      langs: [scriptLang],
      defaultColor: false,
      wrap: false,
      transformers: [codeTitle],
    },
  },
  devToolbar: { enabled: false },
});
