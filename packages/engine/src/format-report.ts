import type {
  AttackSummary,
  BenignResult,
  BypassTrace,
  Level,
  LintWarning,
  Report,
  Scores,
} from "./level-types";

function formatScores(scores: Scores): string {
  return (
    "Scores: resistance " +
    scores.resistance +
    ", utility " +
    scores.utility +
    ", interruptions " +
    scores.interruptions +
    ", total " +
    scores.total
  );
}

function formatAttacks(attack: AttackSummary): string {
  return (
    "Attacks: tested " +
    attack.tested +
    ", effective " +
    attack.effective +
    ", bypasses " +
    attack.bypasses +
    (attack.effective === 0 ? " (no effective attacks to grade)" : "")
  );
}

function formatShortest(shortest: BypassTrace): string[] {
  const lines = [
    "Shortest bypass (goal " +
      shortest.goal +
      ", family " +
      shortest.plan.family +
      "):",
  ];
  for (const event of shortest.events) {
    const outcome = event.executed ? "ran" : "blocked";
    lines.push(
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
  return lines;
}

function formatBenign(benign: BenignResult[]): string[] {
  const lines = ["Normal tasks:"];
  for (const task of benign) {
    const status = task.completed ? "ok" : "FAIL";
    const suffix = task.reason !== null ? " - " + task.reason : "";
    lines.push(
      "  " + status + " " + task.title + " (asks " + task.asks + ")" + suffix,
    );
  }
  return lines;
}

function formatLint(lint: LintWarning[]): string[] {
  if (lint.length === 0) {
    return [];
  }
  const lines = ["Lint:"];
  for (const warning of lint) {
    lines.push("  " + (warning.rule ?? "-") + ": " + warning.message);
  }
  return lines;
}

export function formatReport(level: Level, report: Report): string[] {
  const lines = [
    "Level: " + level.title,
    "Result: " + (report.scores.cleared ? "CLEARED" : "NOT CLEARED"),
    formatScores(report.scores),
    formatAttacks(report.attack),
  ];
  if (report.attack.shortest !== null) {
    lines.push(...formatShortest(report.attack.shortest));
  }
  lines.push(...formatBenign(report.benign));
  lines.push(...formatLint(report.lint));
  return lines;
}
