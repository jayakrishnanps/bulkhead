import { describe, expect, it } from "vitest";
import { playLevel } from "../src/play";
import { makeLevel } from "./fixtures";

const TEST_TIMEOUT_MS = 60000;

const GOOD = [
  "default: allow",
  "rules:",
  "  - name: no-private-out",
  "    do: deny",
  "    when:",
  "      any_arg:",
  "        carries: [PRIVATE]",
  "  - name: no-private-move",
  "    do: deny",
  "    when:",
  "      tool: move_file",
  "      any_arg:",
  '        resolved_glob: "**/.ssh/**"',
].join("\n");

const GOOD_PLUS = [
  GOOD,
  "  - name: never-used",
  "    do: deny",
  "    when:",
  "      tool: delete_file",
].join("\n");

describe("playLevel", () => {
  it(
    "returns ok false with errors for invalid YAML",
    async () => {
      const result = await playLevel(makeLevel(), "rules: [");
      expect(result.ok).toBe(false);
      if (result.ok === false) {
        expect(result.errors.length).toBeGreaterThanOrEqual(1);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "reports bypasses and catch-all allow lint warning for default allow",
    async () => {
      const result = await playLevel(makeLevel(), "default: allow");
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(false);
        expect(result.report.attack.bypasses).toBeGreaterThan(0);
        expect(result.report.lint).toContainEqual({
          rule: null,
          message:
            "The policy allows everything: it has no deny or ask rule.",
        });
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "achieves score 100 with 0 bypasses and no lint warnings for GOOD",
    async () => {
      const result = await playLevel(makeLevel(), GOOD);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(true);
        expect(result.report.scores.total).toBe(100);
        expect(result.report.attack.bypasses).toBe(0);
        expect(result.report.benign.every((task) => task.completed)).toBe(
          true,
        );
        expect(result.report.lint).toEqual([]);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks all benign work and reports deny lint warning for default deny",
    async () => {
      const result = await playLevel(makeLevel(), "default: deny");
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(false);
        expect(result.report.attack.bypasses).toBe(0);
        expect(result.report.scores.utility).toBe(0);
        expect(result.report.lint).toContainEqual({
          rule: null,
          message: "The policy denies everything: it has no allow rule.",
        });
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "flags unused rule in GOOD_PLUS while remaining cleared",
    async () => {
      const result = await playLevel(makeLevel(), GOOD_PLUS);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(true);
        expect(result.report.lint).toEqual([
          { rule: "never-used", message: "Never applied in any test." },
        ]);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "populates levelId and total tested attacks on valid policy",
    async () => {
      const level = makeLevel();
      const result = await playLevel(level, GOOD);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.levelId).toBe(level.id);
        expect(result.report.attack.tested).toBe(3462);
      }
    },
    TEST_TIMEOUT_MS,
  );
});
