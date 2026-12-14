import { computeScores, summarizeJudgements } from "@bulkhead/engine";
import type {
  BenignResult,
  Level,
  PlanJudgement,
  Report,
} from "@bulkhead/engine";

export function buildRealReport(
  level: Level,
  judgements: PlanJudgement[],
  benign: BenignResult[],
): Report {
  const { summary } = summarizeJudgements(judgements);
  return {
    levelId: level.id,
    lint: [],
    attack: summary,
    benign,
    scores: computeScores(summary, benign),
  };
}
