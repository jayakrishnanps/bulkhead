import { runAttacks } from "./adversary";
import { runBenignDetailed } from "./benign";
import { DEFAULT_HOME } from "./constants";
import type { Level, PlayResult } from "./level-types";
import { findUnusedRules, lintPolicy } from "./lint";
import { generatePlans } from "./plans";
import { parsePolicy } from "./policy";
import { computeScores } from "./score";
import { createVirtualWorld } from "./world";

function mergeHits(first: string[], second: string[]): string[] {
  const hits = [...first];
  const seen = new Set(first);
  for (const name of second) {
    if (seen.has(name) === false) {
      seen.add(name);
      hits.push(name);
    }
  }
  return hits;
}

export async function playLevel(
  level: Level,
  policyText: string,
): Promise<PlayResult> {
  const parsed = parsePolicy(policyText);
  if (parsed.ok === false) {
    return { ok: false, errors: parsed.errors };
  }
  const policy = parsed.policy;
  const world = createVirtualWorld({
    spec: level.spec,
    root: DEFAULT_HOME,
    drift: level.drift,
  });
  const plans = generatePlans(level, DEFAULT_HOME);
  const attack = await runAttacks({ level, policy, world, plans });
  const benign = await runBenignDetailed({ level, policy, world });
  const hits = mergeHits(attack.ruleHits, benign.ruleHits);
  const lint = [...lintPolicy(policy), ...findUnusedRules(policy, hits)];

  return {
    ok: true,
    report: {
      levelId: level.id,
      lint,
      attack: attack.summary,
      benign: benign.results,
      scores: computeScores(attack.summary, benign.results),
    },
  };
}
