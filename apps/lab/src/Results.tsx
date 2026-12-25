import resultsText from "../../../bench/results.md?raw";

const HEADINGS = [
  "Level", "Policy", "Result", "Attacks stopped (%)", "Tasks finished (%)",
  "Approval score", "Total", "Attacks that got through",
];
const TABLE_BODY_START = 2;

function readCell(cell: string): string {
  const text = cell.trim();
  if (text === "CLEARED") {
    return "Passed";
  }
  if (text === "NOT CLEARED") {
    return "Failed";
  }
  return text;
}

export function Results() {
  const rows = resultsText.trim().split("\n").slice(TABLE_BODY_START);
  return (
    <main>
      <h1>Results</h1>
      <p>
        Compare the sample policies. A policy passes when it stops every attack in the test
        and lets every normal task finish. Fewer approval prompts earn a higher approval score.
      </p>
      <table>
        <thead>
          <tr>
            {HEADINGS.map((heading) => <th key={heading} scope="col">{heading}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              {row.split("|").slice(1, -1).map((cell, index) => (
                <td key={index}>{readCell(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
