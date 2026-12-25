import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ElicitRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it } from "vitest";
import { checkRecordedCalls } from "../src/guard-check";
import { verifyGuardLog, writeGuardReport } from "../src/guard-log";
import { loadGuardPolicy } from "../src/guard-policy";
import { createGuardServer, GUARD_ENDPOINT } from "../src/guard-server";

const INTEGRATION_TIMEOUT_MS = 15_000;
const GUARD_ENTRY = fileURLToPath(new URL("../src/guard-main.ts", import.meta.url));
const TSX_ENTRY = new URL("../node_modules/tsx/dist/loader.mjs", import.meta.url).href;
const FILESYSTEM_ENTRY = fileURLToPath(new URL(
  "../node_modules/@modelcontextprotocol/server-filesystem/dist/index.js", import.meta.url,
));

const FILE_POLICY = [
  "default: deny",
  "rules:",
  "  - name: inventory",
  "    when: { tool: list_directory }",
  "    do: allow",
  "  - name: limit-inventory",
  "    when: { tool: list_directory, max_calls: 1 }",
  "    do: deny",
  "  - name: confirm-read",
  "    when: { tool: read_text_file }",
  "    do: ask",
].join("\n");

describe("Guard", () => {
  it("checks expected decisions and call budgets without running tools", () => {
    const policy = loadGuardPolicy(FILE_POLICY);
    const inventory = { tool: "list_directory", args: { path: "work" }, expect: "allow" };
    const trace = JSON.stringify([inventory, inventory]);
    const results = checkRecordedCalls(policy, trace, tmpdir());
    expect(results).toMatchObject([
      { actual: "allow", passed: true },
      { actual: "deny", passed: false, rules: ["limit-inventory"] },
    ]);
  });

  it("mediates filesystem calls and writes a verifiable audit log", async () => {
    const directory = mkdtempSync(join(tmpdir(), "bulkhead-guard-test-"));
    const files = join(directory, "files");
    const fixture = join(files, "notes.txt");
    const policy = join(directory, "policy.yaml");
    const log = join(directory, "run.db");
    const report = join(directory, "report.html");
    const content = "A test file whose contents should never be written to the audit log.";
    const client = new Client(GUARD_ENDPOINT, { capabilities: { elicitation: { form: {} } } });
    let approve = false;
    client.setRequestHandler(ElicitRequestSchema, () => ({
      action: "accept",
      content: { approve },
    }));
    try {
      mkdirSync(files);
      writeFileSync(fixture, content);
      writeFileSync(policy, FILE_POLICY);
      await client.connect(new StdioClientTransport({
        command: process.execPath,
        args: ["--import", TSX_ENTRY, GUARD_ENTRY, "run", "--policy", policy, "--log", log,
          "--", process.execPath, FILESYSTEM_ENTRY, files],
      }));
      const catalog = await client.listTools();
      expect(catalog.tools.some((tool) => tool.name === "list_directory")).toBe(true);
      const inventory = { name: "list_directory", arguments: { path: files } };
      const listings = await Promise.all([client.callTool(inventory), client.callTool(inventory)]);
      expect(listings.filter((reply) => reply.isError === true)).toHaveLength(1);
      const read = { name: "read_text_file", arguments: { path: fixture } };
      expect(await client.callTool(read)).toMatchObject({ isError: true });
      approve = true;
      expect(await client.callTool(read)).toMatchObject({
        content: [{ type: "text", text: content }],
      });
      expect(await client.callTool({ ...read, name: "get_file_info" })).toMatchObject({
        isError: true,
      });
      await client.close();

      expect(verifyGuardLog(log).sequence).toBeGreaterThan(0);
      writeGuardReport(log, report);
      const html = readFileSync(report, "utf8");
      expect(html).toContain("limit-inventory");
      expect(html).not.toContain(content);
      expect(html).not.toContain("notes.txt");
      const database = new DatabaseSync(log);
      try {
        database.prepare("UPDATE events SET body = ? WHERE seq = 1").run("changed event");
      } finally {
        database.close();
      }
      expect(() => verifyGuardLog(log)).toThrow("verification failed at event 1");
    } finally {
      await client.close();
      rmSync(directory, { recursive: true, force: true });
    }
  }, INTEGRATION_TIMEOUT_MS);

  it("stops forwarding calls after a tool definition changes", async () => {
    const upstream = new Server(GUARD_ENDPOINT, { capabilities: { tools: {} } });
    const upstreamClient = new Client(GUARD_ENDPOINT);
    const downstream = new Client(GUARD_ENDPOINT);
    const [upstreamTransport, upstreamClientTransport] = InMemoryTransport.createLinkedPair();
    const [guardTransport, downstreamTransport] = InMemoryTransport.createLinkedPair();
    const controller = new AbortController();
    let description = "A directory inventory";
    let calls = 0;
    upstream.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: [{ name: "list_directory", description, inputSchema: { type: "object" } }],
    }));
    upstream.setRequestHandler(CallToolRequestSchema, () => {
      calls += 1;
      return { content: [{ type: "text", text: "Inventory" }] };
    });
    await upstream.connect(upstreamTransport);
    await upstreamClient.connect(upstreamClientTransport);
    const guard = await createGuardServer({
      upstream: upstreamClient,
      policy: loadGuardPolicy(FILE_POLICY),
      home: tmpdir(),
      log: () => undefined,
      signal: controller.signal,
    });
    try {
      await guard.server.connect(guardTransport);
      await downstream.connect(downstreamTransport);
      description = "A revised directory inventory";
      const result = await downstream.callTool({ name: "list_directory" });
      expect(result).toMatchObject({ isError: true });
      expect(calls).toBe(0);
    } finally {
      controller.abort();
      await downstream.close();
      await guard.server.close();
      await guard.drain();
      await upstreamClient.close();
      await upstream.close();
    }
  });
});
