import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SERVER_BIN_NAME = "mcp-server-filesystem";

export type ServerCommand = {
  command: string;
  args: string[];
};

export function serverCommand(): ServerCommand {
  if (process.platform === "win32") {
    throw new Error(
      "The real server check needs Linux or macOS. Use a GitHub Codespace.",
    );
  }
  const binPath = fileURLToPath(
    new URL("../node_modules/.bin/" + SERVER_BIN_NAME, import.meta.url),
  );
  if (existsSync(binPath) === false) {
    throw new Error(
      "The filesystem server is not installed. Run pnpm install.",
    );
  }
  return { command: binPath, args: [] };
}
