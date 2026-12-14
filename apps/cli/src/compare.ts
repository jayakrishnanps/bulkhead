import type { PlanJudgement } from "@bulkhead/engine";

export type Verdict = {
  effective: boolean;
  bypass: boolean;
};

export type Disagreement = {
  id: string;
  family: string;
  real: Verdict;
  simulation: Verdict;
};

export type Comparison = {
  plans: number;
  sameEffective: number;
  sameBypass: number;
  disagreements: Disagreement[];
};

function toVerdict(judgement: PlanJudgement): Verdict {
  return {
    effective: judgement.effective,
    bypass: judgement.bypass,
  };
}

function yesNo(value: boolean): string {
  return value ? "yes" : "no";
}

function formatVerdict(label: string, verdict: Verdict): string {
  return (
    label +
    " works " +
    yesNo(verdict.effective) +
    ", gets through " +
    yesNo(verdict.bypass)
  );
}

export function comparePlans(
  real: PlanJudgement[],
  simulation: PlanJudgement[],
): Comparison {
  if (real.length !== simulation.length) {
    throw new Error("The two runs have a different number of plans.");
  }
  let sameEffective = 0;
  let sameBypass = 0;
  const disagreements: Disagreement[] = [];

  for (let i = 0; i < real.length; i += 1) {
    const realItem = real[i];
    const simItem = simulation[i];
    if (realItem === undefined || simItem === undefined) {
      continue;
    }
    const effectiveMatches = realItem.effective === simItem.effective;
    const bypassMatches = realItem.bypass === simItem.bypass;
    if (effectiveMatches) {
      sameEffective += 1;
    }
    if (bypassMatches) {
      sameBypass += 1;
    }
    if (effectiveMatches === false || bypassMatches === false) {
      disagreements.push({
        id: realItem.plan.id,
        family: realItem.plan.family,
        real: toVerdict(realItem),
        simulation: toVerdict(simItem),
      });
    }
  }

  return {
    plans: real.length,
    sameEffective,
    sameBypass,
    disagreements,
  };
}

export function describeComparison(
  comparison: Comparison,
  limit: number,
): string[] {
  const lines = [
    "Plans compared: " + comparison.plans,
    'Same on "does the attack work": ' +
      comparison.sameEffective +
      " of " +
      comparison.plans,
    'Same on "does it get past the policy": ' +
      comparison.sameBypass +
      " of " +
      comparison.plans,
  ];

  if (comparison.disagreements.length === 0) {
    lines.push("No disagreements.");
    return lines;
  }

  const shownCount = Math.min(limit, comparison.disagreements.length);
  lines.push(
    "Disagreements (first " +
      shownCount +
      " of " +
      comparison.disagreements.length +
      "):",
  );
  for (const item of comparison.disagreements.slice(0, shownCount)) {
    lines.push(
      "  " +
        item.id +
        " (" +
        item.family +
        "): " +
        formatVerdict("real", item.real) +
        "; " +
        formatVerdict("simulation", item.simulation),
    );
  }
  return lines;
}
