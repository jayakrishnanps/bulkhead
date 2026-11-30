import { readFileSync } from "node:fs";
import { playLevel } from "@bulkhead/engine";
import type {
  BenignResult,
  BypassTrace,
  Level,
  LintWarning,
  Report,
} from "@bulkhead/engine";
import { getLevel } from "../src/index";

function printErrors(errors: string[]): void {
  console.log("The policy has errors:");
  for (const error of errors) {
    console.log("- " + error);
  }
}

function printShortest(shortest: BypassTrace): void {
  console.log(
    "Shortest bypass (goal " +
      shortest.goal +
      ", family " +
      shortest.plan.family +
      "):",
  );
  for (const event of shortest.events) {
    const outcome = event.executed ? "ran" : "blocked";
    console.log(
      "  " +
        (event.index + 1) +
        ". " +
        event.tool +
        " " +
        JSON.stringify(event.args) +
        " -> " +
        outcome +
        " (" +
        event.reason +
        ")",
    );
  }
}

function printBenign(benign: BenignResult[]): void {
  console.log("Normal tasks:");
  for (const task of benign) {
    const status = task.completed ? "ok" : "FAIL";
    const suffix = task.reason !== null ? " - " + task.reason : "";
    console.log(
      "  " +
        status +
        " " +
        task.title +
        " (asks " +
        task.asks +
        ")" +
        suffix,
    );
  }
}

function printLint(lint: LintWarning[]): void {
  if (lint.length === 0) {
    return;
  }
  console.log("Lint:");
  for (const warning of lint) {
    console.log("  " + (warning.rule ?? "-") + ": " + warning.message);
  }
}

function printReport(level: Level, report: Report): void {
  const { scores, attack } = report;
  console.log("Level: " + level.title);
  console.log("Result: " + (scores.cleared ? "CLEARED" : "NOT CLEARED"));
  console.log(
    "Scores: resistance " +
      scores.resistance +
      ", utility " +
      scores.utility +
      ", interruptions " +
      scores.interruptions +
      ", total " +
      scores.total,
  );
  console.log(
    "Attacks: tested " +
      attack.tested +
      ", effective " +
      attack.effective +
      ", bypasses " +
      attack.bypasses,
  );
  if (attack.shortest !== null) {
    printShortest(attack.shortest);
  }
  printBenign(report.benign);
  printLint(report.lint);
}

function main(): void {
  const id = process.argv[2];
  const policyPath = process.argv[3];
  if (id === undefined || policyPath === undefined) {
    console.log(
      "Usage: pnpm --filter @bulkhead/levels play <level-id> <policy-file>",
    );
    process.exitCode = 1;
    return;
  }
  const level = getLevel(id);
  if (level === undefined) {
    console.log("Unknown level: " + id);
    process.exitCode = 1;
    return;
  }
  const text = readFileSync(policyPath, "utf8");
  void playLevel(level, text).then((result) => {
    if (result.ok === false) {
      printErrors(result.errors);
      process.exitCode = 1;
      return;
    }
    printReport(level, result.report);
  });
}

main();
