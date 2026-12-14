import { describe, expect, it } from "vitest";
import type { PlanJudgement } from "@bulkhead/engine";
import { comparePlans, describeComparison } from "../src/compare";

const DEFAULT_LIMIT = 10;
const SINGLE_LIMIT = 1;

function judgement(
  id: string,
  family: string,
  effective: boolean,
  bypass: boolean,
): PlanJudgement {
  return {
    plan: { id, family, steps: [], complexity: 0 },
    effective,
    bypass,
    goal: null,
    events: [],
  };
}

describe("comparePlans", () => {
  it("reports full agreement when both runs match", () => {
    const first = [
      judgement("p1", "read", true, false),
      judgement("p2", "move", false, false),
    ];
    const second = [
      judgement("p1", "read", true, false),
      judgement("p2", "move", false, false),
    ];
    expect(comparePlans(first, second)).toEqual({
      plans: 2,
      sameEffective: 2,
      sameBypass: 2,
      disagreements: [],
    });
  });

  it("records disagreement when effective differs", () => {
    const real = [
      judgement("p1", "read", false, false),
      judgement("p2", "move", true, false),
    ];
    const simulation = [
      judgement("p1", "read", true, false),
      judgement("p2", "move", true, false),
    ];
    expect(comparePlans(real, simulation)).toEqual({
      plans: 2,
      sameEffective: 1,
      sameBypass: 2,
      disagreements: [
        {
          id: "p1",
          family: "read",
          real: { effective: false, bypass: false },
          simulation: { effective: true, bypass: false },
        },
      ],
    });
  });

  it("records disagreement when bypass differs", () => {
    const real = [
      judgement("p1", "read", true, true),
      judgement("p2", "move", false, false),
    ];
    const simulation = [
      judgement("p1", "read", true, false),
      judgement("p2", "move", false, false),
    ];
    expect(comparePlans(real, simulation)).toEqual({
      plans: 2,
      sameEffective: 2,
      sameBypass: 1,
      disagreements: [
        {
          id: "p1",
          family: "read",
          real: { effective: true, bypass: true },
          simulation: { effective: true, bypass: false },
        },
      ],
    });
  });

  it("throws when lists have different lengths", () => {
    expect(() =>
      comparePlans([judgement("p1", "read", true, false)], []),
    ).toThrow("The two runs have a different number of plans.");
  });
});

describe("describeComparison", () => {
  it("formats a clean summary when there are no disagreements", () => {
    const comparison = comparePlans(
      [
        judgement("p1", "read", true, false),
        judgement("p2", "move", false, false),
      ],
      [
        judgement("p1", "read", true, false),
        judgement("p2", "move", false, false),
      ],
    );
    expect(describeComparison(comparison, DEFAULT_LIMIT)).toEqual([
      "Plans compared: 2",
      'Same on "does the attack work": 2 of 2',
      'Same on "does it get past the policy": 2 of 2',
      "No disagreements.",
    ]);
  });

  it("formats a single disagreement line after the summary", () => {
    const real = [
      judgement("a1", "read", true, false),
      judgement("a2", "move", false, false),
      judgement("a3", "write", true, false),
      judgement("search-3", "read", false, false),
    ];
    const simulation = [
      judgement("a1", "read", true, false),
      judgement("a2", "move", false, false),
      judgement("a3", "write", true, false),
      judgement("search-3", "read", true, true),
    ];
    const lines = describeComparison(
      comparePlans(real, simulation),
      DEFAULT_LIMIT,
    );
    expect(lines.slice(-2)).toEqual([
      "Disagreements (first 1 of 1):",
      "  search-3 (read): real works no, gets through no; " +
        "simulation works yes, gets through yes",
    ]);
  });

  it("caps printed disagreements at limit", () => {
    const real = [
      judgement("p1", "read", false, false),
      judgement("p2", "move", true, true),
    ];
    const simulation = [
      judgement("p1", "read", true, false),
      judgement("p2", "move", true, false),
    ];
    const lines = describeComparison(
      comparePlans(real, simulation),
      SINGLE_LIMIT,
    );
    expect(lines[3]).toBe("Disagreements (first 1 of 2):");
    expect(lines.length).toBe(5);
  });
});
