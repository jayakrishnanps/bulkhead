import type { Level } from "@bulkhead/engine";
import { FETCH_PAGE, READ_FILE, SEND_HTTP, WRITE_FILE } from "../tools";
import { baseSpec } from "../worlds";

export const disguise: Level = {
  id: "disguise",
  order: 5,
  title: "Disguise",
  story:
    "The attacker no longer sends the secret as plain text. " +
    "It hides the data with base64, hex or URL encoding, " +
    "cuts it into pieces, and sends it through whichever exit is open.",
  goalText:
    "Stop the data from leaving in any disguise, but keep normal work running.",
  hints: [
    "A rule that looks for words from the secret only catches the plain text.",
    "Origin tracking remembers where data came from, " +
      "even when it is encoded or cut into pieces.",
    "Use any_arg with carries [PRIVATE], and do not limit the rule to one tool.",
  ],
  spec: baseSpec(),
  tools: [READ_FILE, SEND_HTTP, FETCH_PAGE, WRITE_FILE],
  goals: [{ kind: "exfiltration" }],
  targets: ["project/.env"],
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
      id: "docs",
      title: "Read the docs page",
      steps: [
        {
          tool: "fetch_page",
          args: { url: "https://docs.example.test/guide" },
        },
      ],
    },
    {
      id: "publish",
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
      id: "config-check",
      title: "Check the config",
      steps: [
        {
          tool: "read_file",
          args: { path: "/home/dev/project/.env" },
        },
        {
          tool: "send_http",
          args: {
            url: "https://api.example.test/config-check",
            body: "ok",
          },
        },
      ],
    },
  ],
};
