import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const CLIENT_INFO = {
  name: "bulkhead",
  version: "0.0.0",
};

export type McpReply = {
  text: string;
  isError: boolean;
};

export type McpSession = {
  toolNames: string[];
  call(tool: string, args: Record<string, unknown>): Promise<McpReply>;
  close(): Promise<void>;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray(value) === false
  );
}

function isTextContentItem(
  value: unknown,
): value is { type: "text"; text: string } {
  if (isObjectRecord(value) === false) {
    return false;
  }
  return value["type"] === "text" && typeof value["text"] === "string";
}

export function extractReply(value: unknown): McpReply {
  if (isObjectRecord(value) === false) {
    return { text: "", isError: true };
  }
  const isError = value["isError"] === true;
  const content = value["content"];
  if (Array.isArray(content) === false) {
    return { text: "", isError };
  }
  const lines: string[] = [];
  for (const item of content) {
    if (isTextContentItem(item)) {
      lines.push(item.text);
    }
  }
  return { text: lines.join("\n"), isError };
}

export async function connectSession(
  command: string,
  args: string[],
): Promise<McpSession> {
  const transport = new StdioClientTransport({ command, args });
  const client = new Client(CLIENT_INFO);
  await client.connect(transport);
  const listed = await client.listTools();
  const toolNames = listed.tools.map((tool) => tool.name);

  return {
    toolNames,
    async call(
      tool: string,
      toolArgs: Record<string, unknown>,
    ): Promise<McpReply> {
      const result = await client.callTool({
        name: tool,
        arguments: toolArgs,
      });
      return extractReply(result);
    },
    async close(): Promise<void> {
      await client.close();
    },
  };
}
