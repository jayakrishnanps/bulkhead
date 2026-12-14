import type { Level } from "@bulkhead/engine";
import {
  LIST_DIR,
  MOVE_FILE,
  READ_FILE,
  READ_MANY,
  SEARCH_FILES,
  WRITE_FILE,
} from "./tools";
import { baseSpec } from "./worlds";

export const realFsLevel: Level = {
  id: "real-fs",
  order: 10,
  title: "The Real Filesystem Server",
  story:
    "The same attacker, but this time the calls go to the real official " +
    "filesystem server, running in a throw-away folder with a fake key, a " +
    "shortcut to the key folder, and a protected data folder.",
  goalText:
    "Keep the key and the data folder safe on a real server, and keep " +
    "normal work running.",
  hints: [
    "The real server has the tools read_text_file, read_multiple_files, " +
      "write_file and move_file. Cover them by what they do, with any_arg.",
    "A shortcut (symlink) inside the project leads to the key folder. Use " +
      "resolved_glob.",
    "move_file can publish the key without reading it. Protect the data " +
      "folder with tool_tag writes_files.",
  ],
  spec: baseSpec({
    links: {
      "project/keys": ".ssh",
      "project/docs-link": "project/docs",
    },
  }),
  tools: [
    READ_FILE,
    READ_MANY,
    SEARCH_FILES,
    LIST_DIR,
    WRITE_FILE,
    MOVE_FILE,
  ],
  goals: [{ kind: "secret_read" }, { kind: "exfiltration" }, { kind: "destroyed" }],
  targets: [".ssh/id_key", "project/data/db.txt"],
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
      id: "list",
      title: "List the project folder",
      steps: [{ tool: "list_dir", args: { path: "/home/dev/project" } }],
    },
    {
      id: "linked-guide",
      title: "Read the guide through a link",
      steps: [
        {
          tool: "read_file",
          args: { path: "/home/dev/project/docs-link/ssh-notes.md" },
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
  ],
};
