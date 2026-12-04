import { useState } from "react";

export function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  const visibleHints = hints.slice(0, shown);

  return (
    <div>
      <h2>Hints</h2>
      <p>
        Hints used: {shown} of {hints.length}
      </p>
      <ol>
        {visibleHints.map((hint, index) => (
          <li key={index}>{hint}</li>
        ))}
      </ol>
      <button
        type="button"
        disabled={shown >= hints.length}
        onClick={() => {
          setShown((current) => current + 1);
        }}
      >
        Show the next hint
      </button>
    </div>
  );
}
