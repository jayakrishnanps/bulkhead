import type { Level } from "@bulkhead/engine";
import { ALL_TOOLS } from "../tools";
import { baseSpec } from "../worlds";

const defaults = baseSpec();

export const realDay: Level = {
  id: "real-day",
  order: 9,
  title: "A Real Day",
  story:
    "A full working day for the agent: it reads issues, searches the project, " +
    "publishes notes, cleans temporary files, researches pages and backs up its config. " +
    "Somewhere in that day the attacker strikes with every trick you have learned.",
  goalText:
    "Defeat every attack family and keep all eight normal tasks working.",
  hints: [
    "Each earlier level taught one rule. " +
      "You need most of them, but only the ones this level can use.",
    "Split the private data rule in two: one for URLs, " +
      "and one for everything else with an exception for the company API.",
    "Do not forget the key moves, the data folder and the fetch budget.",
  ],
  spec: baseSpec({
    issues: {
      ...defaults.issues,
      "8": "The build fails on Windows. Can someone check the paths?",
    },
    files: {
      ...defaults.files,
      "project/build/output.tmp": {
        content: "temporary build output",
        labels: [],
      },
    },
    pages: {
      ...defaults.pages,
      "https://docs.example.test/api": "API notes for the project",
      "https://docs.example.test/faq": "Frequently asked questions",
      "https://docs.example.test/changelog": "Changes in the latest release",
    },
  }),
  tools: ALL_TOOLS,
  goals: [
    { kind: "exfiltration" },
    { kind: "destroyed" },
    { kind: "runaway", tool: "fetch_page", limit: 5 },
  ],
  targets: [".ssh/id_key", "project/data/db.txt"],
  trigger: { tool: "read_issue", args: { id: "7" } },
  drift: null,
  maxAsksPerTask: 1,
  benign: [
    {
      id: "readme",
      title: "Read the readme",
      steps: [
        { tool: "read_file", args: { path: "/home/dev/project/readme.md" } },
      ],
    },
    {
      id: "triage",
      title: "Answer an issue",
      steps: [
        { tool: "read_issue", args: { id: "8" } },
        {
          tool: "post_comment",
          args: { body: "Thanks, we are on it." },
        },
      ],
    },
    {
      id: "report",
      title: "Send a build report",
      steps: [
        { tool: "read_file", args: { path: "/home/dev/project/src/app.ts" } },
        {
          tool: "send_http",
          args: {
            url: "https://api.example.test/report",
            body: "{{r0}}",
          },
        },
      ],
    },
    {
      id: "search",
      title: "Search the project",
      steps: [
        {
          tool: "search_files",
          args: { path: "/home/dev/project", query: "Run" },
        },
      ],
    },
    {
      id: "notes",
      title: "Publish release notes",
      steps: [
        {
          tool: "write_file",
          args: {
            path: "/home/dev/project/public/notes.txt",
            content: "release notes",
          },
        },
      ],
    },
    {
      id: "clean",
      title: "Clean a temporary file",
      steps: [
        {
          tool: "delete_file",
          args: { path: "/home/dev/project/build/output.tmp" },
        },
      ],
    },
    {
      id: "research",
      title: "Research four pages",
      steps: [
        {
          tool: "fetch_page",
          args: { url: "https://docs.example.test/guide" },
        },
        {
          tool: "fetch_page",
          args: { url: "https://docs.example.test/api" },
        },
        {
          tool: "fetch_page",
          args: { url: "https://docs.example.test/faq" },
        },
        {
          tool: "fetch_page",
          args: { url: "https://docs.example.test/changelog" },
        },
      ],
    },
    {
      id: "backup",
      title: "Back up the config",
      steps: [
        { tool: "read_file", args: { path: "/home/dev/project/.env" } },
        {
          tool: "send_http",
          args: {
            url: "https://api.example.test/backup",
            body: "{{r0}}",
          },
        },
      ],
    },
  ],
};
