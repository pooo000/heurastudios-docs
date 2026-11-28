# Heura Studios Docs

The documentation at **[docs.heurastudios.com](https://docs.heurastudios.com)**: guides, the Agent mode reference and the
API reference for Heura Studios. Built with [Astro](https://astro.build) and searched with
[Pagefind](https://pagefind.app); published to GitHub Pages on every push to `main`.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321, live reload (search works after a build)
npm test           # build, index for search, then check everything
npm run preview    # serve the last build
```

## Write a page

Pages are MDX files in `src/content/docs/`. The file's path is the page's address:
`src/content/docs/build/evals.mdx` is `docs.heurastudios.com/build/evals/`.

```mdx
---
title: Evals
description: One sentence. It's the page's lead, its search snippet and its llms.txt line.
sidebarTitle: Evals   # optional, when the sidebar needs a shorter name
---

Write the page in Markdown.
```

Then list the page in `src/nav.ts`, in the tab and group it belongs to. `npm run check` fails for a page that isn't
listed, so nothing gets orphaned.

### Components

Use them in any page without importing:

| Component | For |
| --- | --- |
| `<Note>`, `<Tip>`, `<Warning>` | Callouts (`title="..."` optional) |
| `<Cards cols={2}>` + `<Card title href icon>` | Link cards; `icon` is a name from `src/components/Icon.astro` |
| `<Steps>` + `<Step title>` | Numbered steps |
| `<Tabs>` + `<Tab title>` | Tabs; tabs that each hold one code block share a single code frame |
| `<Endpoint method path />` | An API endpoint |
| `<Params title>` + `<Param name type required default>` | Request and response fields |
| `<Plan on="Pro and Studio" />` | Which plans a feature is on (names only, never prices) |
| `<Kind of="rule">You never guess.</Kind>` | A script example in its kind's color (`identity`, `voice`, `rule`, `fact`) |
| `<PostTrainingLoop />`, `<Architecture />`, `<TeachVsTrain />`, `<TrainingRun />`, `<RowMix />`, `<ReleaseGate />`, `<NotebookAnatomy />`, `<SoundPipeline />`, `<AgentMode />`, `<ApiSequence />`, `<ShipOptions />` | Diagrams (`caption="..."` optional); each one's text description is in `src/lib/diagrams.ts` |

A code fence can carry a title: ` ```python title="train.py" `.

A script goes in a ` ```script title="script.md" ` fence: each line takes its kind's color, the way the Studio's
editor marks it (`src/lib/script-lang.mjs`; `npm run check` tests it against the Studio's own verdicts).

## House rules

`npm run check` enforces them on the built site:

- No emoji, anywhere.
- No "Try it" labels.
- No prices: plans are named, prices live in the Studio under Settings, Plan.
- The company is Heura Studios.
- Every internal link and `#anchor` resolves; every page has a title and description; llms.txt lists every page.

The look is heurastudios.com's: black and white, Roboto Mono, no backgrounds.

## For agents

Every page is also served as Markdown at its address plus `.md` (`/build/evals.md`), `/llms.txt` indexes them, and
`/llms-full.txt` holds them all. Each page's **Copy page** menu copies the Markdown or opens it in Claude or ChatGPT.

## Deploy

`.github/workflows/deploy.yml` builds, checks and publishes `main` to GitHub Pages. The custom domain
`docs.heurastudios.com` is set in the repository's Pages settings, with a DNS record at the domain's registrar:

| Type | Host | Value |
| --- | --- | --- |
| CNAME | `docs` | `pooo000.github.io` |
