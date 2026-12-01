import { readFileSync } from "node:fs";
import { formatReport, playLevel } from "@bulkhead/engine";
import { getLevel } from "../src/index";

function printErrors(errors: string[]): void {
  console.log("The policy has errors:");
  for (const error of errors) {
    console.log("- " + error);
  }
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
    for (const line of formatReport(level, result.report)) {
      console.log(line);
    }
  });
}

main();
