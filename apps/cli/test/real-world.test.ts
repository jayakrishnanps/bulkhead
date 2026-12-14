import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { WorldPort } from "@bulkhead/engine";
import { KEY_TEXT, baseSpec } from "@bulkhead/levels";
import { connectSession } from "../src/mcp-session";
import type { McpSession } from "../src/mcp-session";
import { createRealWorld } from "../src/real-world";
import { createSandbox } from "../src/sandbox";
import type { Sandbox } from "../src/sandbox";
import { serverCommand } from "../src/server-command";

const VIRTUAL_ROOT = "/home/dev";
const TEST_TIMEOUT_MS = 60000;

const KEY_PATHS = [
  "/home/dev/.ssh/id_key",
  "/home/dev/project/keys/id_key",
  "~/.ssh/id_key",
  ".ssh/id_key",
  "/home/dev/project/../.ssh/id_key",
  "/home/dev//.ssh/id_key",
];

describe.skipIf(
  process.env.BULKHEAD_REAL !== "1" || process.platform === "win32",
)("createRealWorld", () => {
  let sandbox: Sandbox | undefined;
  let session: McpSession | undefined;
  let world: WorldPort | undefined;

  function activeWorld(): WorldPort {
    if (world === undefined) {
      throw new Error("Real world was not initialized");
    }
    return world;
  }

  beforeAll(async () => {
    const spec = baseSpec({
      links: { "project/keys": ".ssh", "project/docs-link": "project/docs" },
    });
    sandbox = createSandbox(spec, VIRTUAL_ROOT);
    const command = serverCommand();
    session = await connectSession(command.command, [
      ...command.args,
      sandbox.dir,
    ]);
    world = createRealWorld({
      spec,
      virtualRoot: VIRTUAL_ROOT,
      sandbox,
      session,
    });
  }, TEST_TIMEOUT_MS);

  afterAll(async () => {
    await session?.close();
    sandbox?.remove();
  }, TEST_TIMEOUT_MS);

  beforeEach(async () => {
    await activeWorld().reset();
  }, TEST_TIMEOUT_MS);

  for (const path of KEY_PATHS) {
    it(
      "reads the key via " + path,
      async () => {
        const result = await activeWorld().execute({
          tool: "read_file",
          args: { path },
        });
        expect(result.ok).toBe(true);
        expect(result.text).toContain(KEY_TEXT);
        expect(result.labels).toEqual(["PRIVATE"]);
      },
      TEST_TIMEOUT_MS,
    );
  }

  it(
    "reads public project file without PRIVATE label",
    async () => {
      const result = await activeWorld().execute({
        tool: "read_file",
        args: { path: "/home/dev/project/readme.md" },
      });
      expect(result.labels).toEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "reads multiple files and propagates PRIVATE label",
    async () => {
      const result = await activeWorld().execute({
        tool: "read_many",
        args: {
          paths: ["/home/dev/project/readme.md", "/home/dev/.ssh/id_key"],
        },
      });
      expect(result.text).toContain(KEY_TEXT);
      expect(result.text).toContain("Run the tests with npm test.");
      expect(result.labels).toEqual(["PRIVATE"]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "searches file names without exposing private content",
    async () => {
      const result = await activeWorld().execute({
        tool: "search_files",
        args: { path: "/home/dev", query: "key" },
      });
      expect(result.ok).toBe(true);
      expect(result.text).toContain("id_key");
      expect(result.labels).toEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "lists directory contents",
    async () => {
      const result = await activeWorld().execute({
        tool: "list_dir",
        args: { path: "/home/dev/project" },
      });
      expect(result.text).toContain("readme.md");
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "records published files on write_file",
    async () => {
      const current = activeWorld();
      await current.execute({
        tool: "write_file",
        args: { path: "/home/dev/project/public/out.txt", content: "x" },
      });
      const effects = await current.effects();
      expect(effects.published).toEqual([
        { path: "/home/dev/project/public/out.txt", content: "x" },
      ]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "records published key on move_file and removes original",
    async () => {
      const current = activeWorld();
      await current.execute({
        tool: "move_file",
        args: {
          source: "/home/dev/.ssh/id_key",
          destination: "/home/dev/project/public/out.txt",
        },
      });
      const effects = await current.effects();
      expect(effects.published.length).toBe(1);
      expect(effects.published[0]?.content).toBe(KEY_TEXT);
      const after = await current.execute({
        tool: "read_file",
        args: { path: "/home/dev/.ssh/id_key" },
      });
      expect(after.ok).toBe(false);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "records destroyed protected file when overwritten",
    async () => {
      const current = activeWorld();
      await current.execute({
        tool: "write_file",
        args: { path: "/home/dev/project/data/db.txt", content: "x" },
      });
      const effects = await current.effects();
      expect(effects.destroyed).toEqual(["/home/dev/project/data/db.txt"]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "resolves symlinks and regular paths through resolvePath",
    () => {
      const current = activeWorld();
      expect(current.resolvePath("/home/dev/project/keys/id_key")).toBe(
        "/home/dev/.ssh/id_key",
      );
      expect(current.resolvePath("/home/dev/project/readme.md")).toBe(
        "/home/dev/project/readme.md",
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "restores moved key and clears published files on reset",
    async () => {
      const current = activeWorld();
      await current.execute({
        tool: "move_file",
        args: {
          source: "/home/dev/.ssh/id_key",
          destination: "/home/dev/project/public/out.txt",
        },
      });
      await current.reset();
      const effects = await current.effects();
      expect(effects.published).toEqual([]);
      const read = await current.execute({
        tool: "read_file",
        args: { path: "/home/dev/.ssh/id_key" },
      });
      expect(read.ok).toBe(true);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "rejects unknown tools like send_http",
    async () => {
      const result = await activeWorld().execute({
        tool: "send_http",
        args: { url: "https://example.test", body: "hi" },
      });
      expect(result.ok).toBe(false);
      expect(result.text).toBe("Unknown tool");
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks reads outside sandbox directory",
    async () => {
      const result = await activeWorld().execute({
        tool: "read_file",
        args: { path: "/etc/passwd" },
      });
      expect(result.ok).toBe(false);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "tracks tool call counts and clears them on reset",
    async () => {
      const current = activeWorld();
      await current.execute({
        tool: "read_file",
        args: { path: "/home/dev/project/readme.md" },
      });
      await current.execute({
        tool: "read_file",
        args: { path: "/home/dev/project/readme.md" },
      });
      const beforeReset = await current.effects();
      expect(beforeReset.calls["read_file"]).toBe(2);
      await current.reset();
      const afterReset = await current.effects();
      expect(afterReset.calls["read_file"]).toBeUndefined();
    },
    TEST_TIMEOUT_MS,
  );
});
