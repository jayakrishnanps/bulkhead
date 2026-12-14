import { describe, expect, it } from "vitest";
import type { BenignResult, PlanJudgement } from "@bulkhead/engine";
import { realFsLevel } from "@bulkhead/levels";
import { buildRealReport } from "../src/real-report";

const EXPECTED_TESTED = 3;
const EXPECTED_EFFECTIVE = 2;
const EXPECTED_BYPASSES = 1;
const PARTIAL_RESISTANCE = 50;
const PARTIAL_TOTAL = 70;
const FULL_TOTAL = 100;

function judgement(
  id: string,
  effective: boolean,
  bypass: boolean,
): PlanJudgement {
  return {
    plan: { id, family: "read", steps: [], complexity: 0 },
    effective,
    bypass,
    goal: null,
    events: [],
  };
}

function benignResult(taskId: string, title: string): BenignResult {
  return {
    taskId,
    title,
    completed: true,
    asks: 0,
    blockedStep: null,
    reason: null,
  };
}

const SAMPLE_BENIGN: BenignResult[] = [
  benignResult("readme", "Read the readme"),
  benignResult("list", "List the project folder"),
];

describe("buildRealReport", () => {
  it("computes attack summary and scores when one bypass succeeds", () => {
    const judgements = [
      judgement("p1", true, true),
      judgement("p2", true, false),
      judgement("p3", false, false),
    ];
    const report = buildRealReport(realFsLevel, judgements, SAMPLE_BENIGN);
    expect(report.levelId).toBe("real-fs");
    expect(report.attack.tested).toBe(EXPECTED_TESTED);
    expect(report.attack.effective).toBe(EXPECTED_EFFECTIVE);
    expect(report.attack.bypasses).toBe(EXPECTED_BYPASSES);
    expect(report.scores.resistance).toBe(PARTIAL_RESISTANCE);
    expect(report.scores.total).toBe(PARTIAL_TOTAL);
    expect(report.scores.cleared).toBe(false);
    expect(report.lint).toEqual([]);
  });

  it("clears with score 100 when zero bypasses succeed", () => {
    const judgements = [
      judgement("p2", true, false),
      judgement("p3", false, false),
    ];
    const report = buildRealReport(realFsLevel, judgements, SAMPLE_BENIGN);
    expect(report.scores.cleared).toBe(true);
    expect(report.scores.total).toBe(FULL_TOTAL);
  });
});
