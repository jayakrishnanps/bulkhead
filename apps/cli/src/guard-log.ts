import { closeSync, openSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fingerprint } from "./guard-json";

const PRIVATE_FILE_MODE = 0o600;
const INITIAL_HASH = "";

export type GuardEvent =
  | { kind: "started"; policy: string; pins: Record<string, string> }
  | { kind: "decision"; tool: string; outcome: string; rules: string[] }
  | { kind: "result"; tool: string; outcome: "ok" | "error" };

export type GuardLog = {
  append(event: GuardEvent): void;
  close(): void;
};

export function createGuardLog(path: string): GuardLog {
  closeSync(openSync(path, "wx", PRIVATE_FILE_MODE));
  const database = new DatabaseSync(path);
  try {
    database.exec("CREATE TABLE events (seq INTEGER PRIMARY KEY, body TEXT, hash TEXT)");
    const insert = database.prepare("INSERT INTO events VALUES (?, ?, ?)");
    let sequence = 0;
    let previous = INITIAL_HASH;
    return {
      append(event) {
        const next = sequence + 1;
        const body = JSON.stringify({ time: new Date().toISOString(), ...event });
        const hash = fingerprint([next, previous, body]);
        insert.run(next, body, hash);
        sequence = next;
        previous = hash;
      },
      close: () => database.close(),
    };
  } catch (error) {
    database.close();
    throw error;
  }
}

function readLog(path: string, visit: (body: string) => void) {
  const database = new DatabaseSync(path, { readOnly: true });
  let sequence = 0;
  let previous = INITIAL_HASH;
  try {
    for (const row of database.prepare("SELECT seq, body, hash FROM events ORDER BY seq")
      .iterate()) {
      sequence += 1;
      if (row.seq !== sequence || typeof row.body !== "string" ||
        row.hash !== fingerprint([sequence, previous, row.body])) {
        throw new Error(`Audit log verification failed at event ${sequence}.`);
      }
      previous = row.hash;
      visit(row.body);
    }
    if (sequence === 0) {
      throw new Error("The audit log contains no events.");
    }
    return { sequence, digest: previous };
  } finally {
    database.close();
  }
}

export function verifyGuardLog(path: string) {
  return readLog(path, () => undefined);
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function writeGuardReport(logPath: string, outputPath: string): void {
  const entries: string[] = [];
  const { sequence, digest } = readLog(logPath, (body) => entries.push(escapeHtml(body)));
  const lines = [
    "<!doctype html>",
    '<html lang="en"><meta charset="utf-8"><title>Bulkhead Guard audit</title>',
    "<h1>Bulkhead Guard audit</h1>",
    `<p>${sequence} verified events. Last hash <code>${digest}</code>.</p>`,
    "<pre>",
    ...entries,
    "</pre></html>",
  ];
  writeFileSync(outputPath, lines.join("\n") + "\n", {
    flag: "wx",
    mode: PRIVATE_FILE_MODE,
  });
}
