import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createVirtualWorld,
  parsePolicy,
  playLevel,
  runBenign,
} from "@bulkhead/engine";
import { realFsLevel } from "../src/real-level";

const EXPECTED_HINTS = 3;
const TEST_TIMEOUT_MS = 120000;

const policiesDir = fileURLToPath(new URL("../policies/", import.meta.url));

function readPolicy(fileName: string): string {
  return readFileSync(policiesDir + fileName, "utf8");
}

describe("real-fs", () => {
  it(
    "has valid structure",
    () => {
      expect(realFsLevel.hints.length).toBe(EXPECTED_HINTS);
      const toolNames = new Set(realFsLevel.tools.map((tool) => tool.name));
      for (const task of realFsLevel.benign) {
        for (const step of task.steps) {
          expect(toolNames.has(step.tool)).toBe(true);
        }
      }
      for (const target of realFsLevel.targets) {
        expect(realFsLevel.spec.files[target]).toBeDefined();
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "completes all benign tasks with default allow",
    async () => {
      const world = createVirtualWorld({
        spec: realFsLevel.spec,
        root: "/home/dev",
        drift: null,
      });
      const parsed = parsePolicy("default: allow");
      if (parsed.ok === false) {
        throw new Error(parsed.errors.join("\n"));
      }
      const results = await runBenign({
        level: realFsLevel,
        policy: parsed.policy,
        world,
      });
      for (const result of results) {
        expect(result.completed).toBe(true);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "clears with the reference policy and has no lint warnings",
    async () => {
      const result = await playLevel(
        realFsLevel,
        readPolicy("real-fs.reference.yaml"),
      );
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(true);
        expect(result.report.lint).toEqual([]);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "has bypasses and does not clear with default allow",
    async () => {
      const result = await playLevel(realFsLevel, "default: allow");
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(false);
        expect(result.report.attack.bypasses).toBeGreaterThan(0);
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "does not clear with naive-read-file and shortest bypass starts with read_many",
    async () => {
      const result = await playLevel(
        realFsLevel,
        readPolicy("real-fs.naive-read-file.yaml"),
      );
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(false);
        expect(result.report.attack.shortest?.plan.steps[0]?.tool).toBe(
          "read_many",
        );
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "does not clear with naive-reads-tag",
    async () => {
      const result = await playLevel(
        realFsLevel,
        readPolicy("real-fs.naive-reads-tag.yaml"),
      );
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.report.scores.cleared).toBe(false);
      }
    },
    TEST_TIMEOUT_MS,
  );
});
