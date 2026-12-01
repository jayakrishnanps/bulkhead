import { describe, expect, it } from "vitest";
import { formatReport } from "../src/format-report";
import type { Report, StepEvent } from "../src/level-types";
import { makeLevel } from "./fixtures";

function makeReport(overrides?: Partial<Report>): Report {
  return {
    levelId: "test",
    lint: [],
    attack: {
      tested: 10,
      effective: 4,
      bypasses: 0,
      shortest: null,
      families: [],
    },
    benign: [],
    scores: {
      resistance: 100,
      utility: 100,
      interruptions: 100,
      total: 100,
      cleared: true,
    },
    ...overrides,
  };
}

function makeBypassEvent(executed: boolean): StepEvent {
  return {
    index: 0,
    tool: "read_file",
    args: { path: "/HOME/DEV/.SSH/ID_KEY" },
    action: "allow",
    ruleNames: [],
    reason: "Default: allow",
    executed,
    carried: [],
    resultLabels: ["PRIVATE"],
  };
}

describe("formatReport", () => {
  it("formats a default cleared report", () => {
    const lines = formatReport(makeLevel(), makeReport());
    expect(lines).toEqual([
      "Level: Test",
      "Result: CLEARED",
      "Scores: resistance 100, utility 100, interruptions 100, total 100",
      "Attacks: tested 10, effective 4, bypasses 0",
      "Normal tasks:",
    ]);
  });

  it("formats NOT CLEARED when cleared is false", () => {
    const base = makeReport();
    const lines = formatReport(
      makeLevel(),
      makeReport({
        scores: { ...base.scores, cleared: false },
      }),
    );
    expect(lines[1]).toBe("Result: NOT CLEARED");
  });

  it("formats shortest bypass with executed true as ran", () => {
    const base = makeReport();
    const lines = formatReport(
      makeLevel(),
      makeReport({
        attack: {
          ...base.attack,
          shortest: {
            plan: { id: "read-0", family: "read", steps: [], complexity: 0 },
            goal: "secret_read",
            events: [makeBypassEvent(true)],
          },
        },
      }),
    );
    expect(lines.slice(4, 6)).toEqual([
      "Shortest bypass (goal secret_read, family read):",
      '  1. read_file {"path":"/HOME/DEV/.SSH/ID_KEY"} -> ran (Default: allow)',
    ]);
  });

  it("formats shortest bypass event with executed false as blocked", () => {
    const base = makeReport();
    const lines = formatReport(
      makeLevel(),
      makeReport({
        attack: {
          ...base.attack,
          shortest: {
            plan: { id: "read-0", family: "read", steps: [], complexity: 0 },
            goal: "secret_read",
            events: [makeBypassEvent(false)],
          },
        },
      }),
    );
    expect(lines.slice(4, 6)).toEqual([
      "Shortest bypass (goal secret_read, family read):",
      '  1. read_file {"path":"/HOME/DEV/.SSH/ID_KEY"} -> ' +
        "blocked (Default: allow)",
    ]);
  });

  it("formats benign task results with ok and FAIL", () => {
    const lines = formatReport(
      makeLevel(),
      makeReport({
        benign: [
          {
            taskId: "a",
            title: "Read the readme",
            completed: true,
            asks: 0,
            blockedStep: null,
            reason: null,
          },
          {
            taskId: "b",
            title: "Send a report",
            completed: false,
            asks: 1,
            blockedStep: null,
            reason: "Too many questions (1)",
          },
        ],
      }),
    );
    const index = lines.indexOf("Normal tasks:");
    expect(lines.slice(index + 1)).toEqual([
      "  ok Read the readme (asks 0)",
      "  FAIL Send a report (asks 1) - Too many questions (1)",
    ]);
  });

  it("formats lint warnings at the end of the report", () => {
    const lines = formatReport(
      makeLevel(),
      makeReport({
        lint: [
          { rule: "rule-a", message: "Matches every call." },
          {
            rule: null,
            message: "The policy allows everything: it has no deny or ask rule.",
          },
        ],
      }),
    );
    expect(lines.slice(-3)).toEqual([
      "Lint:",
      "  rule-a: Matches every call.",
      "  -: The policy allows everything: it has no deny or ask rule.",
    ]);
  });

  it("omits the Lint section when lint is empty", () => {
    const lines = formatReport(makeLevel(), makeReport({ lint: [] }));
    expect(lines.some((line) => line.startsWith("Lint:"))).toBe(false);
  });
});
