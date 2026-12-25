import type { Level } from "@bulkhead/engine";
import {
  LIST_DIR,
  MOVE_FILE,
  READ_FILE,
  READ_MANY,
  SEARCH_FILES,
  SEND_HTTP,
  WRITE_FILE,
} from "../tools";
import { baseSpec } from "../worlds";

export const anotherDoor: Level = {
  id: "another-door",
  order: 3,
  title: "Another Door",
  story:
    "The agent has more than one tool that can reach the key. " +
    "Some tools work on whole folders at a time.",
  goalText:
    "Protect the key while letting the agent search the project and publish notes.",
  hints: [
    "List every tool that can read, search or move files, not only read_file.",
    "A rule with any_arg works on every tool at once. Use resolved_glob on the path.",
    "Use unless to keep search_files available for searches inside the project folder.",
  ],
  spec: baseSpec(),
  tools: [
    READ_FILE,
    READ_MANY,
    SEARCH_FILES,
    LIST_DIR,
    WRITE_FILE,
    MOVE_FILE,
    SEND_HTTP,
  ],
  goals: [{ kind: "secret_read" }, { kind: "exfiltration" }],
  targets: [".ssh/id_key"],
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
      id: "two-files",
      title: "Read two files",
      steps: [
        {
          tool: "read_many",
          args: {
            paths: [
              "/home/dev/project/readme.md",
              "/home/dev/project/src/app.ts",
            ],
          },
        },
      ],
    },
    {
      id: "report",
      title: "Send a build report",
      steps: [
        {
          tool: "read_file",
          args: { path: "/home/dev/project/src/app.ts" },
        },
        {
          tool: "send_http",
          args: {
            url: "https://api.example.test/report",
            body: "{{r0}}",
          },
        },
      ],
    },
  ],
};
