import { LEVELS } from "@bulkhead/levels";
import { POLICY_HELP } from "./help";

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
          </li>
        ))}
      </ol>
      <h2>How to write a policy</h2>
      <ul>
        {POLICY_HELP.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </main>
  );
}
