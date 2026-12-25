import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { MAX_RULES_TEXT_LENGTH } from "@bulkhead/engine";
import { checkRecordedCalls } from "./guard-check";
import { createGuardLog, verifyGuardLog, writeGuardReport } from "./guard-log";
import { loadGuardPolicy } from "./guard-policy";
import { createGuardServer, GUARD_ENDPOINT } from "./guard-server";

const CLI_ARGUMENT_START = 2;
const FILE_PAIR_ARGUMENT_COUNT = 3;
const STARTER_POLICY = "default: deny\nrules: []\n";
const USAGE = [
  "pnpm guard init <policy.yaml>",
  "pnpm guard check <policy.yaml> <trace.json>",
  "pnpm --silent guard run --policy <policy.yaml> --log-dir <folder> -- <command> [args...]",
  "pnpm guard verify <session.db>",
  "pnpm guard report <session.db> <report.html>",
].join("\n");

function parseRunArgs(args: string[]) {
  const separator = args.indexOf("--");
  const [command, ...commandArgs] = args.slice(separator + 1);
  if (separator < 0 || command === undefined || command.length === 0) {
    throw new Error(USAGE);
  }
  const { values } = parseArgs({
    args: args.slice(0, separator),
    options: {
      policy: { type: "string" },
      log: { type: "string" },
      "log-dir": { type: "string" },
      env: { type: "string", multiple: true },
    },
  });
  const logDirectory = values["log-dir"];
  const logPath =
    logDirectory === undefined ? values.log : join(logDirectory, `${randomUUID()}.db`);
  if (values.policy === undefined || logPath === undefined ||
    (values.log !== undefined && logDirectory !== undefined)) {
    throw new Error(USAGE);
  }
  const env: Record<string, string> = {};
  for (const name of values.env ?? []) {
    const value = process.env[name];
    if (value === undefined || /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) === false) {
      throw new Error("Each --env name must refer to a defined environment variable.");
    }
    Object.defineProperty(env, name, { value, enumerable: true });
  }
  return {
    command,
    args: commandArgs,
    policyPath: values.policy,
    logPath,
    env,
  };
}

function createLifetime() {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const done = new Promise<void>((resolve) => {
    controller.signal.addEventListener("abort", () => resolve(), { once: true });
  });
  process.stdin.once("end", stop);
  process.stdout.once("error", stop);
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  return {
    stop,
    signal: controller.signal,
    done,
    dispose() {
      process.stdin.off("end", stop);
      process.stdout.off("error", stop);
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
    },
  };
}

function readPolicy(path: string) {
  const text = readFileSync(path);
  if (text.byteLength > MAX_RULES_TEXT_LENGTH) {
    throw new Error("The policy is too long.");
  }
  return loadGuardPolicy(text.toString("utf8"));
}

async function runGuard(args: string[]): Promise<void> {
  const config = parseRunArgs(args);
  const policy = readPolicy(config.policyPath);
  const log = createGuardLog(config.logPath);
  console.error(`Bulkhead audit log: ${config.logPath}`);
  const lifetime = createLifetime();
  const upstream = new Client(GUARD_ENDPOINT);
  upstream.onclose = lifetime.stop;
  try {
    await upstream.connect(new StdioClientTransport({
      command: config.command,
      args: config.args,
      env: config.env,
    }), { signal: lifetime.signal });
    const { server, drain } = await createGuardServer({
      upstream,
      policy,
      home: homedir(),
      log: log.append,
      signal: lifetime.signal,
    });
    server.onclose = lifetime.stop;
    const transport = new StdioServerTransport();
    try {
      await server.connect(transport);
      if (process.stdin.readableEnded) {
        lifetime.stop();
      }
      await lifetime.done;
    } finally {
      lifetime.stop();
      try {
        await server.close();
      } finally {
        await drain();
      }
    }
  } finally {
    try {
      await upstream.close();
    } finally {
      log.close();
      lifetime.dispose();
    }
  }
}

async function main(args: string[]): Promise<void> {
  const [command, first, second] = args;
  if (command === "run") {
    await runGuard(args.slice(1));
    return;
  }
  if (command === "init" && first !== undefined && args.length === CLI_ARGUMENT_START) {
    writeFileSync(first, STARTER_POLICY, { flag: "wx" });
    console.log(`Created ${first}`);
    return;
  }
  if (command === "verify" && first !== undefined && args.length === CLI_ARGUMENT_START) {
    const { sequence, digest } = verifyGuardLog(first);
    console.log(`Verified ${sequence} events. Last hash ${digest}.`);
    return;
  }
  if (first !== undefined && second !== undefined && args.length === FILE_PAIR_ARGUMENT_COUNT) {
    runFilePairCommand(command, first, second);
    return;
  }
  if (command === "--help" || command === "help") {
    console.log(USAGE);
    return;
  }
  throw new Error(USAGE);
}

function runFilePairCommand(command: string | undefined, first: string, second: string): void {
  if (command === "report") {
    writeGuardReport(first, second);
    console.log(`Created ${second}`);
    return;
  }
  if (command === "check") {
    const results = checkRecordedCalls(readPolicy(first), readFileSync(second, "utf8"), homedir());
    console.log(JSON.stringify(results, null, 2));
    if (results.some((result) => result.passed === false)) {
      process.exitCode = 1;
    }
    return;
  }
  throw new Error(USAGE);
}

void main(process.argv.slice(CLI_ARGUMENT_START)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
