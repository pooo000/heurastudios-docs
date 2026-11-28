// The navigation: the top bar's tabs, each with the sidebar groups it shows. Every page is a file in
// src/content/docs named by its id here (overview -> src/content/docs/overview.mdx). A page that isn't listed
// still builds, but scripts/check.mjs fails the build so nothing gets orphaned.
export type Group = { label: string; items: string[] };
export type Tab = { id: string; label: string; groups: Group[] };

export const TABS: Tab[] = [
  {
    id: "guides",
    label: "Guides",
    groups: [
      { label: "Get started", items: ["overview", "quickstart", "how-it-works"] },
      {
        label: "Core concepts",
        items: [
          "concepts/notebooks",
          "concepts/teaching-and-training",
          "concepts/versions-and-the-release-gate",
          "concepts/base-models",
        ],
      },
      {
        label: "Build",
        items: [
          "build/script",
          "build/examples-and-fixes",
          "build/datasets",
          "build/files-and-rules",
          "build/interviews",
          "build/evals",
          "build/training-runs",
          "build/chat",
          "build/sound-models",
        ],
      },
      {
        label: "Ship",
        items: ["ship/api-endpoint", "ship/website-agent", "ship/download-adapter", "ship/export-package"],
      },
      {
        label: "Workspace",
        items: [
          "workspace/notebook-workspace",
          "workspace/pipeline",
          "workspace/teams",
          "workspace/connections",
          "workspace/import-models",
        ],
      },
      {
        label: "Account and trust",
        items: ["account/plans-and-credits", "account/privacy-and-data", "account/safety"],
      },
      { label: "Help", items: ["help/troubleshooting", "help/glossary"] },
    ],
  },
  {
    id: "agents",
    label: "Agents",
    groups: [
      { label: "Agent mode", items: ["agents/overview", "agents/connect", "agents/keys"] },
      { label: "Reference", items: ["agents/tools", "agents/http"] },
    ],
  },
  {
    id: "api",
    label: "API reference",
    groups: [
      { label: "Overview", items: ["api/overview", "api/authentication", "api/errors-and-limits"] },
      { label: "Endpoints", items: ["api/chat-completions", "api/models"] },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    groups: [{ label: "Resources", items: ["resources/changelog", "resources/support"] }],
  },
];

export const ALL_IDS = TABS.flatMap((t) => t.groups.flatMap((g) => g.items));

export function locate(id: string) {
  for (const tab of TABS) {
    for (const group of tab.groups) {
      if (group.items.includes(id)) return { tab, group };
    }
  }
  return null;
}

export function neighbours(id: string) {
  const i = ALL_IDS.indexOf(id);
  return {
    prev: i > 0 ? ALL_IDS[i - 1] : null,
    next: i >= 0 && i < ALL_IDS.length - 1 ? ALL_IDS[i + 1] : null,
  };
}

export const href = (id: string) => `/${id}/`;

// The Resources menu in the top bar: pages here and places elsewhere.
export const RESOURCES = [
  { label: "Changelog", href: "/resources/changelog/", note: "What shipped, newest first" },
  { label: "Datasets library", href: "/build/datasets/", note: "100 ready-made training sets" },
  { label: "Glossary", href: "/help/glossary/", note: "Every term, one line each" },
  { label: "llms.txt", href: "/llms.txt", note: "The docs index for agents" },
  { label: "Support", href: "/resources/support/", note: "Reach the team" },
];
