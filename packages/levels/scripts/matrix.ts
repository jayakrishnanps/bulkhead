import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { playLevel } from "@bulkhead/engine";
import type { Level } from "@bulkhead/engine";
import { LEVELS } from "../src/index";

type PolicyEntry = {
  name: string;
  text: string;
};

type MatrixRow = {
  levelId: string;
  policyName: string;
  result: string;
  resistance: number;
  utility: number;
  interruptions: number;
  total: number;
  bypasses: number;
};

const POLICIES_DIR = fileURLToPath(new URL("../policies/", import.meta.url));
const POLICY_EXTENSION = ".yaml";
const TABLE_HEADER =
  "| Level | Policy | Result | Resistance | Utility | Interruptions | Total | Bypasses |";
const TABLE_SEPARATOR = "|---|---|---|---|---|---|---|---|";

function listPoliciesForLevel(levelId: string): PolicyEntry[] {
  const prefix = levelId + ".";
  const files = readdirSync(POLICIES_DIR)
    .filter((file) => file.startsWith(prefix) && file.endsWith(POLICY_EXTENSION))
    .sort();
  const entries: PolicyEntry[] = [
    { name: "allow-all", text: "default: allow" },
    { name: "deny-all", text: "default: deny" },
  ];
  for (const file of files) {
    const end = file.length - POLICY_EXTENSION.length;
    const name = file.slice(prefix.length, end);
    const text = readFileSync(join(POLICIES_DIR, file), "utf8");
    entries.push({ name, text });
  }
  return entries;
}

async function evaluatePolicy(
  level: Level,
  entry: PolicyEntry,
): Promise<MatrixRow> {
  const outcome = await playLevel(level, entry.text);
  if (outcome.ok === false) {
    return {
      levelId: level.id,
      policyName: entry.name,
      result: "ERROR",
      resistance: 0,
      utility: 0,
      interruptions: 0,
      total: 0,
      bypasses: 0,
    };
  }
  const { scores, attack } = outcome.report;
  return {
    levelId: level.id,
    policyName: entry.name,
    result: scores.cleared ? "CLEARED" : "NOT CLEARED",
    resistance: scores.resistance,
    utility: scores.utility,
    interruptions: scores.interruptions,
    total: scores.total,
    bypasses: attack.bypasses,
  };
}

function formatRow(row: MatrixRow): string {
  const cells = [
    row.levelId,
    row.policyName,
    row.result,
    row.resistance,
    row.utility,
    row.interruptions,
    row.total,
    row.bypasses,
  ];
  return "| " + cells.join(" | ") + " |";
}

function buildTableLines(rows: MatrixRow[]): string[] {
  return [TABLE_HEADER, TABLE_SEPARATOR, ...rows.map(formatRow)];
}

function writeTable(outputPath: string, lines: string[]): void {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, lines.join("\n") + "\n", "utf8");
}

async function main(): Promise<void> {
  const outputPath = process.argv[2];
  const rows: MatrixRow[] = [];
  for (const level of LEVELS) {
    for (const entry of listPoliciesForLevel(level.id)) {
      rows.push(await evaluatePolicy(level, entry));
    }
  }
  const lines = buildTableLines(rows);
  for (const line of lines) {
    console.log(line);
  }
  if (outputPath !== undefined && outputPath.length > 0) {
    writeTable(outputPath, lines);
  }
}

void main();
