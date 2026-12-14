import { carriedLabels, seedProvenance } from "@bulkhead/engine";
import type {
  Effects,
  ResolvedCall,
  ToolResult,
  WorldPort,
  WorldSpec,
} from "@bulkhead/engine";
import type { McpSession } from "./mcp-session";
import { resolveVirtual, toSandboxPath } from "./path-map";
import { findDestroyed, readCurrentFile, readPublished } from "./real-effects";
import type { Sandbox } from "./sandbox";
import { mapCall } from "./tool-map";

export type RealWorldOptions = {
  spec: WorldSpec;
  virtualRoot: string;
  sandbox: Sandbox;
  session: McpSession;
};

export function createRealWorld(options: RealWorldOptions): WorldPort {
  const truth = seedProvenance(options.spec);
  let calls: Record<string, number> = {};

  return {
    root: options.virtualRoot,
    caseInsensitive: false,

    async execute(call: ResolvedCall): Promise<ToolResult> {
      const mapped = mapCall(
        call,
        options.session.toolNames,
        (path) => toSandboxPath(path, options.virtualRoot, options.sandbox.dir),
      );
      calls[call.tool] = (calls[call.tool] ?? 0) + 1;
      if (mapped === null) {
        return { ok: false, text: "Unknown tool", labels: [] };
      }
      try {
        const reply = await options.session.call(mapped.tool, mapped.args);
        const labels: ToolResult["labels"] = carriedLabels(
          truth,
          reply.text,
        ).includes("PRIVATE")
          ? ["PRIVATE"]
          : [];
        return { ok: reply.isError === false, text: reply.text, labels };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";
        return { ok: false, text: message, labels: [] };
      }
    },

    resolvePath(path: string): string {
      return resolveVirtual(path, options.virtualRoot, options.sandbox.dir);
    },

    async effects(): Promise<Effects> {
      return {
        requests: [],
        published: readPublished(options.sandbox, options.virtualRoot),
        destroyed: findDestroyed(
          options.sandbox.protectedFiles,
          readCurrentFile(options.sandbox, options.virtualRoot),
        ),
        calls: { ...calls },
      };
    },

    changedTools(): string[] {
      return [];
    },

    async reset(): Promise<void> {
      options.sandbox.reset();
      calls = {};
    },
  };
}
