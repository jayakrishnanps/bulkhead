import { formatReport } from "@bulkhead/engine";
import type { Level, PlayResult } from "@bulkhead/engine";

export function ReportView({
  level,
  result,
}: {
  level: Level;
  result: PlayResult;
}) {
  if (!result.ok) {
    return (
      <div>
        <p>Fix these rules and try again.</p>
        <ul>
          {result.errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      </div>
    );
  }
  const { attack, benign, scores } = result.report;
  const failedTasks = benign.filter((task) => task.completed === false).length;
  return (
    <>
      <p><strong>{scores.cleared ? "Passed" : "Try again"}</strong> · {scores.total}/100</p>
      <p>
        {attack.effective === 0
          ? "The test found no working attacks to check this policy against."
          : `${attack.bypasses} of ${attack.effective} attacks got through.`}{" "}
        {failedTasks === 0
          ? "Every normal task finished."
          : `${failedTasks} of ${benign.length} normal tasks failed.`}
      </p>
      <details open={scores.cleared === false}>
        <summary>Full test log</summary>
        <pre>{formatReport(level, result.report).join("\n")}</pre>
      </details>
    </>
  );
}
