import { LEVELS } from "@bulkhead/levels";
import { POLICY_HELP } from "./help";
import { loadProgress } from "./progress";

function formatLevelProgress(levelId: string): string {
  const progress = loadProgress(levelId);
  if (progress === null) {
    return "";
  }
  const status = progress.cleared ? "Passed" : "In progress";
  return ` (${status}, best score ${progress.best}/100)`;
}

export function Home() {
  return (
    <main>
      <h1>Bulkhead</h1>
      <p>
        Pick a level and write rules for what an AI agent can do. Run the level to see what
        your rules block and whether the agent can still do its job.
      </p>
      <h2>Levels</h2>
      <ol>
        {LEVELS.map((level) => (
          <li key={level.id}>
            <a href={"#/level/" + level.id}>{level.title}</a>{" — "}{level.goalText}
            {formatLevelProgress(level.id)}
          </li>
        ))}
      </ol>
      <p>
        The levels use fake data and scripted tool calls. The separate Guard CLI can apply rules
        to a local MCP server.
      </p>
      <details>
        <summary>Rule reference</summary>
        <ul>
          {POLICY_HELP.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
    </main>
  );
}
