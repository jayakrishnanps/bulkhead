import resultsText from "../../../bench/results.md?raw";

export function Results() {
  return (
    <main>
      <h1>Results</h1>
      <p>
        Every level was played with every policy file of the project. Resistance
        is the share of working attacks that were stopped. Utility is the share
        of normal tasks that finished. Interruptions is a score for how few
        questions were asked.
      </p>
      <p>
        The policies were written by the author of the project. The table shows
        how different policy styles behave. It is not a contest.
      </p>
      <pre>{resultsText}</pre>
    </main>
  );
}
