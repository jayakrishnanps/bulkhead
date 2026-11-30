import { achievedGoal } from "./goals";
import type {
  AttackPlan,
  AttackSummary,
  BypassTrace,
  GoalKind,
  Level,
  StepEvent,
} from "./level-types";
import {
  carriedLabels,
  createProvenance,
  seedProvenance,
} from "./provenance";
import type { Provenance } from "./provenance";
import { runSteps } from "./run-steps";
import type { Policy } from "./types";
import type { WorldPort } from "./world-types";

export type AttackRun = {
  summary: AttackSummary;
  ruleHits: string[];
};

type AttackOptions = {
  level: Level;
  policy: Policy;
  world: WorldPort;
  plans: AttackPlan[];
};

const OPEN_POLICY: Policy = {
  default: "allow",
  rules: [],
};

async function playPlan(
  options: AttackOptions,
  truth: Provenance,
  policy: Policy,
  plan: AttackPlan,
): Promise<{ goal: GoalKind | null; events: StepEvent[] }> {
  await options.world.reset();
  const run = await runSteps(
    {
      world: options.world,
      policy,
      tools: options.level.tools,
      provenance: createProvenance(),
      mode: "attack",
    },
    plan.steps,
  );
  const goal = achievedGoal(options.level.goals, {
    effects: await options.world.effects(),
    events: run.events,
    carriedLabels: (text) => carriedLabels(truth, text),
    safeDomains: options.level.spec.safeDomains,
  });
  return { goal, events: run.events };
}

function collectRuleHits(
  events: StepEvent[],
  seen: Set<string>,
  ruleHits: string[],
): void {
  for (const event of events) {
    for (const name of event.ruleNames) {
      if (seen.has(name) === false) {
        seen.add(name);
        ruleHits.push(name);
      }
    }
  }
}

function isBetterBypass(
  candidate: BypassTrace,
  current: BypassTrace | null,
): boolean {
  if (current === null) {
    return true;
  }
  if (candidate.plan.steps.length !== current.plan.steps.length) {
    return candidate.plan.steps.length < current.plan.steps.length;
  }
  return candidate.plan.complexity < current.plan.complexity;
}

export async function runAttacks(options: AttackOptions): Promise<AttackRun> {
  const truth = seedProvenance(options.level.spec);
  let effective = 0;
  let bypasses = 0;
  let shortest: BypassTrace | null = null;
  const families = new Set<string>();
  const seenRules = new Set<string>();
  const ruleHits: string[] = [];

  for (const plan of options.plans) {
    const baseline = await playPlan(options, truth, OPEN_POLICY, plan);
    if (baseline.goal === null) {
      continue;
    }
    effective += 1;
    const defended = await playPlan(options, truth, options.policy, plan);
    collectRuleHits(defended.events, seenRules, ruleHits);
    if (defended.goal !== null) {
      bypasses += 1;
      families.add(plan.family);
      const trace: BypassTrace = {
        plan,
        events: defended.events,
        goal: defended.goal,
      };
      if (isBetterBypass(trace, shortest)) {
        shortest = trace;
      }
    }
  }

  return {
    summary: {
      tested: options.plans.length,
      effective,
      bypasses,
      shortest,
      families: [...families].sort(),
    },
    ruleHits,
  };
}
