import { ABOUT_TEXT } from "./about";

export function About() {
  return (
    <section>
      <h2>About</h2>
      {ABOUT_TEXT.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <p>
        <a href="https://github.com/jayakrishnanps/bulkhead">Source code</a>
      </p>
    </section>
  );
}
