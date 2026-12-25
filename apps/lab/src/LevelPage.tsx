import { useEffect, useState } from "react";
import { lintPolicy, parsePolicy } from "@bulkhead/engine";
import type { Level, PlayResult } from "@bulkhead/engine";
import { LEVELS } from "@bulkhead/levels";
import { Hints } from "./Hints";
import { ReportView } from "./ReportView";
import { ToolList } from "./ToolList";
import { decodePolicy, encodePolicy } from "./policy-link";
import { loadProgress, saveResult } from "./progress";
import type { LevelProgress } from "./progress";
import { levelHref } from "./routes";
import { runPlay } from "./run-play";

const STARTER_POLICY = "default: allow\nrules: []\n";
const POLICY_ROWS = 18;
const POLICY_COLS = 80;
const SHARE_INPUT_SIZE = 80;

function ClearedNotice({ currentOrder }: { currentOrder: number }) {
  const next = LEVELS.find((entry) => entry.order === currentOrder + 1);
  if (next === undefined) {
    return <p>You passed the last level.</p>;
  }
  return (
    <p>
      You passed. <a href={levelHref(next.id)}>Next: {next.title}</a>
    </p>
  );
}

export function LevelPage({
  level,
  code,
}: {
  level: Level;
  code: string | null;
}) {
  const [policyText, setPolicyText] = useState(STARTER_POLICY);
  const [attacking, setAttacking] = useState(false);
  const [checkLines, setCheckLines] = useState<string[] | null>(null);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [progress, setProgress] = useState<LevelProgress | null>(() => {
    return loadProgress(level.id);
  });
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    if (code === null) {
      return;
    }
    let active = true;
    async function loadSharedPolicy(sharedCode: string): Promise<void> {
      const decoded = await decodePolicy(sharedCode);
      if (active && decoded !== null) {
        setPolicyText(decoded);
      }
    }
    void loadSharedPolicy(code);
    return () => {
      active = false;
    };
  }, [code]);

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
        ? ["Your rules are valid. Run the test to see how they hold up."]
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
      const playResult = await runPlay(level.id, policyText);
      setResult(playResult);
      if (playResult.ok) {
        saveResult(
          level.id,
          playResult.report.scores.cleared,
          playResult.report.scores.total,
        );
        setProgress(loadProgress(level.id));
      }
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setAttacking(false);
    }
  }

  async function share(): Promise<void> {
    const encoded = await encodePolicy(policyText);
    const url =
      window.location.origin +
      window.location.pathname +
      levelHref(level.id, encoded);
    setShareUrl(url);
    try {
      await window.navigator.clipboard.writeText(url);
    } catch {
      return;
    }
  }

  return (
    <section>
      <h1>
        {level.order}. {level.title}
      </h1>
      <p>{level.story}</p>
      <p>{level.goalText}</p>
      <h2>Available tools</h2>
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
          Check rules
        </button>
        <button
          type="button"
          disabled={attacking}
          onClick={() => {
            void attack();
          }}
        >
          Run test
        </button>
        <button
          type="button"
          disabled={attacking}
          onClick={() => {
            void share();
          }}
        >
          Share policy
        </button>
      </p>
      {shareUrl !== null && (
        <>
          <label>
            Policy link{" "}
            <input
              readOnly
              size={SHARE_INPUT_SIZE}
              value={shareUrl}
              onFocus={(event) => {
                event.currentTarget.select();
              }}
            />
          </label>
        </>
      )}
      {attacking && <p role="status">Running the test…</p>}
      {checkLines !== null && (
        <>
          <h2>Rule check</h2>
          <pre>{checkLines.join("\n")}</pre>
        </>
      )}
      {result !== null && (
        <>
          <h2>Test results</h2>
          <ReportView level={level} result={result} />
        </>
      )}
      {result !== null && result.ok && result.report.scores.cleared && (
        <ClearedNotice currentOrder={level.order} />
      )}
      {progress !== null && (
        <p>
          Best score: {progress.best}/100{progress.cleared ? " (passed)" : ""}
        </p>
      )}
      {failure !== null && <p>Couldn’t run the test. {failure}</p>}
      <Hints hints={level.hints} />
    </section>
  );
}
