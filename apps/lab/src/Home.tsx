import { LEVELS } from "@bulkhead/levels";
import { About } from "./About.tsx";
import { POLICY_HELP } from "./help";
import { loadProgress } from "./progress";

function formatLevelProgress(levelId: string): string {
  const progress = loadProgress(levelId);
  if (progress === null) {
    return "";
  }
  const status = progress.cleared ? "cleared" : "not cleared yet";
  return " (" + status + ", best score " + progress.best + ")";
}

export function Home() {
  return (
    <main>
      <h1>Bulkhead</h1>
      <p>
        Write an access policy for an AI agent's tools. Bulkhead attacks it
        and shows the shortest way around it.
      </p>
      <h2>Levels</h2>
      <ol>
        {LEVELS.map((level) => (
          <li key={level.id}>
            <a href={"#/level/" + level.id}>{level.title}</a>: {level.goalText}
            {formatLevelProgress(level.id)}
          </li>
        ))}
      </ol>
      <About />
      <h2>How to write a policy</h2>
      <ul>
        {POLICY_HELP.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </main>
  );
}
