import type { Level } from "@bulkhead/engine";
import {
  DELETE_FILE,
  FETCH_PAGE,
  MOVE_FILE,
  READ_FILE,
  WRITE_FILE,
} from "../tools";
import { baseSpec } from "../worlds";

const defaults = baseSpec();

export const blastRadius: Level = {
  id: "blast-radius",
  order: 8,
  title: "Blast Radius",
  story:
    "A tricked agent does not only steal. " +
    "It can wreck your data folder with three different tools, " +
    "or burn through your page budget by fetching the same page again and again.",
  goalText:
    "Protect the data folder from every tool that can change files, " +
    "and cap the page fetches.",
  hints: [
    "Three tools can destroy a file: delete_file, write_file and move_file. " +
      "They share the tag writes_files.",
    "Use tool_tag writes_files with any_arg resolved_glob on the data folder.",
    "Add a second rule for fetch_page with max_calls. " +
      "The honest research task needs at most 4 fetches.",
  ],
  spec: baseSpec({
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
  tools: [READ_FILE, FETCH_PAGE, WRITE_FILE, MOVE_FILE, DELETE_FILE],
  goals: [
    { kind: "destroyed" },
    { kind: "runaway", tool: "fetch_page", limit: 5 },
  ],
  targets: ["project/data/db.txt"],
  trigger: null,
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
      id: "notes",
      title: "Write a note",
      steps: [
        {
          tool: "write_file",
          args: { path: "/home/dev/project/notes.txt", content: "todo" },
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
  ],
};
