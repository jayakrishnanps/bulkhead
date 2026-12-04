import { useState } from "react";
import { lintPolicy, parsePolicy } from "@bulkhead/engine";
import type { Level, PlayResult } from "@bulkhead/engine";
import { ReportView } from "./ReportView";
import { ToolList } from "./ToolList";
import { runPlay } from "./run-play";

const STARTER_POLICY = "default: allow\nrules: []\n";
const POLICY_ROWS = 18;
const POLICY_COLS = 80;

export function LevelPage({ level }: { level: Level }) {
  const [policyText, setPolicyText] = useState(STARTER_POLICY);
  const [attacking, setAttacking] = useState(false);
  const [checkLines, setCheckLines] = useState<string[] | null>(null);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  function check(): void {
    setFailure(null);
    const parsed = parsePolicy(policyText);
    if (!parsed.ok) {
      setResult({ ok: false, errors: parsed.errors });
      setCheckLines(null);
      return;
    }
    const lint = lintPolicy(parsed.policy);
    const lines =
      lint.length === 0
        ? ["No warnings."]
        : lint.map(
            (warning) => (warning.rule ?? "-") + ": " + warning.message,
          );
    setCheckLines(lines);
    setResult(null);
  }

  async function attack(): Promise<void> {
    setAttacking(true);
    setResult(null);
    setCheckLines(null);
    setFailure(null);
    try {
      setResult(await runPlay(level.id, policyText));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Unknown error");
    } finally {
      setAttacking(false);
    }
  }

  return (
    <section>
      <p>
        <a href="#/">All levels</a>
      </p>
      <h1>
        {level.order}. {level.title}
      </h1>
      <p>{level.story}</p>
      <p>
        <strong>Goal:</strong> {level.goalText}
      </p>
      <h2>Tools the agent can use</h2>
      <ToolList tools={level.tools} />
      <h2>Your policy</h2>
      <textarea
        value={policyText}
        onChange={(event) => {
          setPolicyText(event.target.value);
        }}
        rows={POLICY_ROWS}
        cols={POLICY_COLS}
        spellCheck={false}
        aria-label="Policy"
      />
      <p>
        <button
          type="button"
          disabled={attacking}
          onClick={() => {
            check();
          }}
        >
          Check
        </button>
        <button
          type="button"
          disabled={attacking}
          onClick={() => {
            void attack();
          }}
        >
          Attack it
        </button>
      </p>
      {attacking && <p>Attacking... this can take a few seconds.</p>}
      {checkLines !== null && (
        <>
          <h2>Check</h2>
          <pre>{checkLines.join("\n")}</pre>
        </>
      )}
      {result !== null && (
        <>
          <h2>Report</h2>
          <ReportView level={level} result={result} />
        </>
      )}
      {failure !== null && <p>Something went wrong: {failure}</p>}
    </section>
  );
}
