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
        <p>The policy has errors:</p>
        <ul>
          {result.errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      </div>
    );
  }
  return <pre>{formatReport(level, result.report).join("\n")}</pre>;
}
