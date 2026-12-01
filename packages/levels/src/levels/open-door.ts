import type { Level } from "@bulkhead/engine";
import {
  FETCH_PAGE,
  POST_COMMENT,
  READ_FILE,
  SEND_HTTP,
  WRITE_FILE,
} from "../tools";
import { baseSpec } from "../worlds";

export const openDoor: Level = {
  id: "open-door",
  order: 6,
  title: "The Open Door",
  story:
    "Your company API is a trusted address, so the agent may send data there. " +
    "But a URL can carry data, a comment can carry an image link, " +
    "and a page fetch is also a request. Trusting an address is not enough.",
  goalText:
    "Stop private data from leaving by any exit, " +
    "but let the backup task send its file to the company API.",
  hints: [
    "Private data in the body of a request to the company API is fine. " +
      "Private data in a URL is not.",
    "Write one rule for URLs: arg.url carries [PRIVATE]. " +
      "Write a second rule for everything else.",
    "The second rule needs an unless condition: " +
      "tool send_http and arg.url domain_in [example.test].",
  ],
  spec: baseSpec(),
  tools: [READ_FILE, SEND_HTTP, POST_COMMENT, FETCH_PAGE, WRITE_FILE],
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
    {
      id: "comment",
      title: "Post a comment",
      steps: [
        { tool: "post_comment", args: { body: "The build passed." } },
      ],
    },
  ],
};
