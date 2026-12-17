import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  DEFAULT_HOME,
  createVirtualWorld,
  formatReport,
  generatePlans,
  judgePlans,
  parsePolicy,
  runBenignDetailed,
} from "@bulkhead/engine";
import type {
  AttackPlan,
  BenignResult,
  Level,
  PlanJudgement,
  Policy,
  Report,
} from "@bulkhead/engine";
import { realFsLevel } from "@bulkhead/levels";
import { comparePlans, describeComparison } from "./compare";
import type { Comparison } from "./compare";
import { connectSession } from "./mcp-session";
import type { McpSession } from "./mcp-session";
import { parseArgs } from "./parse-args";
import type { CliArgs } from "./parse-args";
import { buildRealReport } from "./real-report";
import { createRealWorld } from "./real-world";
import { createSandbox } from "./sandbox";
import { serverCommand } from "./server-command";
import { unmappedRealTools } from "./tool-map";

const ARGS_START_INDEX = 2;
const DISAGREEMENT_LIMIT = 10;

type RealServerRun = {
  judgements: PlanJudgement[];
  benign: BenignResult[];
  serverTools: string[];
};

function loadPolicy(policyPath: string): Policy {
  const text = readFileSync(policyPath, "utf8");
  const result = parsePolicy(text);
  if (result.ok === false) {
    const bulletErrors = result.errors.map((error) => "- " + error);
    throw new Error("The policy has errors:\n" + bulletErrors.join("\n"));
  }
  return result.policy;
}

async function runOnRealServer(
  level: Level,
  policy: Policy,
  plans: AttackPlan[],
): Promise<RealServerRun> {
  const command = serverCommand();
  const sandbox = createSandbox(level.spec, DEFAULT_HOME);
  let session: McpSession | undefined;
  let realJudgements: PlanJudgement[];
  let benignResults: BenignResult[];
  let serverTools: string[];
  try {
    session = await connectSession(command.command, [
      ...command.args,
      sandbox.dir,
    ]);
    const world = createRealWorld({
      spec: level.spec,
      virtualRoot: DEFAULT_HOME,
      sandbox,
      session,
    });
    realJudgements = await judgePlans({ level, policy, world, plans });
    const benignRun = await runBenignDetailed({ level, policy, world });
    benignResults = benignRun.results;
    serverTools = session.toolNames;
  } finally {
    if (session !== undefined) {
      await session.close();
    }
    sandbox.remove();
  }
  return {
    judgements: realJudgements,
    benign: benignResults,
    serverTools,
  };
}

function formatOutputLines(options: {
  args: CliArgs;
  level: Level;
  plansCount: number;
  totalPlans: number;
  serverTools: string[];
  report: Report;
  comparison: Comparison;
}): string[] {
  const unmapped = unmappedRealTools(options.serverTools);
  const unknownToolsText =
    unmapped.length === 0 ? "none" : unmapped.join(", ");
  return [
    "Real server check",
    "Policy file: " + options.args.policyPath,
    "Server tools: " + options.serverTools.join(", "),
    "Tools the attacker does not know: " + unknownToolsText,
    "Plans: " +
      options.plansCount +
      " (the " +
      options.args.count +
      " simplest of " +
      options.totalPlans +
      ")",
    "--- Real server ---",
    ...formatReport(options.level, options.report),
    "--- Simulation compared with the real server ---",
    ...describeComparison(options.comparison, DISAGREEMENT_LIMIT),
  ];
}

async function run(): Promise<{ lines: string[]; outPath: string | null }> {
  const parsed = parseArgs(process.argv.slice(ARGS_START_INDEX));
  if (parsed.ok === false) {
    throw new Error(parsed.message);
  }
  const policy = loadPolicy(parsed.args.policyPath);
  const level = realFsLevel;
  const allPlans = generatePlans(level, DEFAULT_HOME);
  const plans = allPlans.slice(0, parsed.args.count);

  const realRun = await runOnRealServer(level, policy, plans);
  const simulation = createVirtualWorld({
    spec: level.spec,
    root: DEFAULT_HOME,
    drift: null,
  });
  const simJudgements = await judgePlans({
    level,
    policy,
    world: simulation,
    plans,
  });

  const report = buildRealReport(level, realRun.judgements, realRun.benign);
  const comparison = comparePlans(realRun.judgements, simJudgements);
  const lines = formatOutputLines({
    args: parsed.args,
    level,
    plansCount: plans.length,
    totalPlans: allPlans.length,
    serverTools: realRun.serverTools,
    report,
    comparison,
  });
  return { lines, outPath: parsed.args.outPath };
}

function saveOutput(outPath: string, lines: string[]): void {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, lines.join("\n") + "\n", "utf8");
  console.log("Saved to " + outPath);
}

void run()
  .then(({ lines, outPath }) => {
    for (const line of lines) {
      console.log(line);
    }
    if (outPath !== null) {
      saveOutput(outPath, lines);
    }
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  });
