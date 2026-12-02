import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { codeLight, codeDark, codeTitle } from "./src/lib/shiki-themes.mjs";
import { scriptLang } from "./src/lib/script-lang.mjs";

export default defineConfig({
  site: "https://docs.corantic.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: { light: codeLight, dark: codeDark },
      langs: [scriptLang],
      defaultColor: false,
      wrap: false,
      transformers: [codeTitle],
    },
  },
  devToolbar: { enabled: false },
});
