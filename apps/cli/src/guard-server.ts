import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  CallToolResultSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type {
  CallToolRequestParams,
  CallToolResult,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import type { JsonValue, Policy } from "@bulkhead/engine";
import cliPackage from "../package.json" with { type: "json" };
import { fingerprint, isJsonObject } from "./guard-json";
import type { GuardEvent } from "./guard-log";
import { decideGuardCall } from "./guard-policy";

export const GUARD_ENDPOINT = { name: "bulkhead-guard", version: cliPackage.version };
const APPROVAL_TIMEOUT_MS = 30_000;
const MAX_APPROVAL_LENGTH = 2_000;
const MAX_CATALOG_PAGES = 20;
const MAX_PENDING_CALLS = 16;

type PinnedTool = { tool: Tool; hash: string };
type GuardOptions = {
  upstream: Client;
  policy: Policy;
  home: string;
  log: (event: GuardEvent) => void;
  signal: AbortSignal;
};

async function readCatalog(upstream: Client, signal: AbortSignal) {
  const tools = new Map<string, PinnedTool>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await upstream.listTools(cursor === undefined ? {} : { cursor }, { signal });
    for (const tool of page.tools) {
      if (tools.has(tool.name) || isJsonObject(tool) === false) {
        throw new Error("Invalid upstream tool catalog.");
      }
      tools.set(tool.name, { tool, hash: fingerprint(tool) });
    }
    cursor = page.nextCursor;
    if (cursor !== undefined && (cursors.has(cursor) || cursors.size >= MAX_CATALOG_PAGES - 1)) {
      throw new Error("Invalid upstream tool pagination.");
    }
    if (cursor !== undefined) {
      cursors.add(cursor);
    }
  } while (cursor !== undefined);
  return tools;
}

function createCallQueue() {
  let tail = Promise.resolve();
  let pending = 0;
  return {
    enqueue(call: () => Promise<CallToolResult>): Promise<CallToolResult> {
      if (pending >= MAX_PENDING_CALLS) {
        return Promise.resolve(blocked("Too many pending tool calls."));
      }
      pending += 1;
      const next = tail.then(call);
      tail = next.then(settled, settled);
      return next;
    },
    drain: () => tail,
  };

  function settled(): void {
    pending -= 1;
  }
}

function blocked(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

async function requestApproval(options: {
  downstream: Server;
  name: string;
  args: Record<string, JsonValue>;
  signal: AbortSignal;
  requestId: string | number;
}): Promise<boolean> {
  const capabilities = options.downstream.getClientCapabilities()?.elicitation;
  const message = `Approve MCP tool ${JSON.stringify(options.name)} with arguments ` +
    JSON.stringify(options.args) + "?";
  if (capabilities === undefined || message.length > MAX_APPROVAL_LENGTH) {
    return false;
  }
  try {
    const answer = await options.downstream.elicitInput({
      mode: "form",
      message,
      requestedSchema: {
        type: "object",
        properties: { approve: { type: "boolean", title: "Allow this call" } },
        required: ["approve"],
      },
    }, {
      timeout: APPROVAL_TIMEOUT_MS,
      signal: options.signal,
      relatedRequestId: options.requestId,
    });
    return answer.action === "accept" && answer.content?.approve === true;
  } catch {
    return false;
  }
}

async function forwardCall(options: GuardOptions, name: string, args: Record<string, JsonValue>,
  signal: AbortSignal): Promise<CallToolResult> {
  let result: CallToolResult;
  try {
    const reply = await options.upstream.callTool(
      { name, arguments: args }, undefined, { signal },
    );
    result = CallToolResultSchema.parse(reply);
  } catch {
    result = blocked("The upstream tool did not return a valid result.");
  }
  options.log({ kind: "result", tool: name, outcome: result.isError === true ? "error" : "ok" });
  return result;
}

async function createToolGate(options: GuardOptions, downstream: Server) {
  const initialCatalog = await readCatalog(options.upstream, options.signal);
  const executed = new Map<string, number>();
  const stale = new Set<string>();

  async function refreshPins(signal: AbortSignal): Promise<void> {
    const catalog = await readCatalog(options.upstream, signal);
    for (const [name, pin] of initialCatalog) {
      if (catalog.get(name)?.hash !== pin.hash) {
        stale.add(name);
      }
    }
  }

  function canUse(tool: PinnedTool | undefined, name: string): boolean {
    return tool !== undefined && tool.tool.execution?.taskSupport !== "required" &&
      stale.has(name) === false;
  }

  function refuse(name: string, outcome: string, rules: string[]): CallToolResult {
    options.log({ kind: "decision", tool: name, outcome, rules });
    return blocked(`Bulkhead blocked the call (${outcome}).`);
  }

  async function call(params: CallToolRequestParams, requestId: string | number,
    signal: AbortSignal): Promise<CallToolResult> {
    signal.throwIfAborted();
    const { name } = params;
    const args = params.arguments ?? {};
    if (params.task !== undefined || isJsonObject(args) === false) {
      return refuse(name, "unsupported-request", []);
    }
    await refreshPins(signal);
    if (canUse(initialCatalog.get(name), name) === false) {
      return refuse(name, "tool-unavailable-or-changed", []);
    }
    const executedCalls = executed.get(name) ?? 0;
    const decision = decideGuardCall({ ...options, name, args, executedCalls });
    if (decision.action === "deny") {
      return refuse(name, "denied", decision.ruleNames);
    }
    if (decision.action === "ask") {
      const approved = await requestApproval({ downstream, name, args, signal, requestId });
      if (approved === false) {
        return refuse(name, "approval-required", decision.ruleNames);
      }
      await refreshPins(signal);
      if (canUse(initialCatalog.get(name), name) === false) {
        return refuse(name, "tool-unavailable-or-changed", decision.ruleNames);
      }
    }
    signal.throwIfAborted();
    const outcome = decision.action === "ask" ? "approved" : "allowed";
    options.log({ kind: "decision", tool: name, outcome, rules: decision.ruleNames });
    executed.set(name, executedCalls + 1);
    return forwardCall(options, name, args, signal);
  }

  return {
    pins: Object.fromEntries([...initialCatalog].map(([name, pin]) => [name, pin.hash])),
    async list(signal: AbortSignal) {
      await refreshPins(signal);
      return [...initialCatalog.values()].filter((entry) => canUse(entry, entry.tool.name))
        .map((entry) => entry.tool);
    },
    call,
  };
}

export async function createGuardServer(options: GuardOptions) {
  const server = new Server(GUARD_ENDPOINT, { capabilities: { tools: {} } });
  const gate = await createToolGate(options, server);
  const queue = createCallQueue();
  options.log({ kind: "started", policy: fingerprintPolicy(options.policy), pins: gate.pins });

  server.setRequestHandler(ListToolsRequestSchema, async (_request, { signal }) => ({
    tools: await gate.list(AbortSignal.any([signal, options.signal])),
  }));
  server.setRequestHandler(CallToolRequestSchema, (request, { signal, requestId }) => (
    queue.enqueue(() => gate.call(
      request.params, requestId, AbortSignal.any([signal, options.signal]),
    ))
  ));
  return { server, drain: queue.drain };
}

function fingerprintPolicy(policy: Policy): string {
  if (isJsonObject(policy) === false) {
    throw new Error("Invalid Guard policy.");
  }
  return fingerprint(policy);
}
