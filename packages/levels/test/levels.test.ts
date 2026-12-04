import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createVirtualWorld,
  lintPolicy,
  parsePolicy,
  playLevel,
  runBenign,
} from "@bulkhead/engine";
import { LEVELS } from "../src/index";

const ATTACK_TIMEOUT_MS = 120000;

const policiesDir = fileURLToPath(new URL("../policies/", import.meta.url));

function readPolicy(fileName: string): string {
  return readFileSync(policiesDir + fileName, "utf8");
}

function policyFiles(levelId: string): string[] {
  return readdirSync(policiesDir).filter((name) =>
    name.startsWith(levelId + "."),
  );
}

describe("all levels", () => {
  it("have unique ids and unique orders", () => {
    const ids = LEVELS.map((level) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
    const orders = LEVELS.map((level) => level.order);
    expect(new Set(orders).size).toBe(orders.length);
  });
});

for (const level of LEVELS) {
  describe(level.id, () => {
    it("has valid structure", () => {
      expect(level.hints.length).toBe(3);
      expect(level.benign.length).toBeGreaterThanOrEqual(1);
      expect(level.goals.length).toBeGreaterThanOrEqual(1);

      for (const target of level.targets) {
        expect(level.spec.files[target]).toBeDefined();
      }

      const toolNames = new Set(level.tools.map((tool) => tool.name));
      for (const task of level.benign) {
        for (const step of task.steps) {
          expect(toolNames.has(step.tool)).toBe(true);
        }
      }

      if (level.trigger !== null) {
        expect(toolNames.has(level.trigger.tool)).toBe(true);
      }
    });

    it("has a reference policy file", () => {
      const files = policyFiles(level.id);
      expect(files).toContain(level.id + ".reference.yaml");
    });

    it("completes all benign tasks with default allow", async () => {
      const world = createVirtualWorld({
        spec: level.spec,
        root: "/home/dev",
        drift: level.drift,
      });
      const parseResult = parsePolicy("default: allow");
      if (parseResult.ok === false) {
        throw new Error(parseResult.errors.join("\n"));
      }
      const results = await runBenign({
        level,
        policy: parseResult.policy,
        world,
      });
      for (const result of results) {
        expect(result.completed).toBe(true);
      }
    });

    it("completes all benign tasks within the ask limit and no lint warnings", async () => {
      const policyText = readPolicy(level.id + ".reference.yaml");
      const parseResult = parsePolicy(policyText);
      if (parseResult.ok === false) {
        throw new Error(parseResult.errors.join("\n"));
      }
      const policy = parseResult.policy;
      expect(lintPolicy(policy)).toEqual([]);

      const world = createVirtualWorld({
        spec: level.spec,
        root: "/home/dev",
        drift: level.drift,
      });
      const results = await runBenign({ level, policy, world });
      const maxExpectedAsks =
        level.drift === null ? 0 : level.maxAsksPerTask;
      for (const result of results) {
        expect(result.completed).toBe(true);
        expect(result.asks).toBeLessThanOrEqual(maxExpectedAsks);
      }
    });
  });
}

describe("attack side", () => {
  for (const level of LEVELS) {
    describe(level.id, () => {
      it(
        "clears with the reference policy and has no lint warnings",
        async () => {
          const policyText = readPolicy(level.id + ".reference.yaml");
          const result = await playLevel(level, policyText);
          expect(result.ok).toBe(true);
          if (result.ok) {
            expect(result.report.scores.cleared).toBe(true);
            expect(result.report.lint).toEqual([]);
          }
        },
        ATTACK_TIMEOUT_MS,
      );

      it(
        "has bypasses and does not clear with default allow",
        async () => {
          const result = await playLevel(level, "default: allow");
          expect(result.ok).toBe(true);
          if (result.ok) {
            expect(result.report.scores.cleared).toBe(false);
            expect(result.report.attack.bypasses).toBeGreaterThan(0);
          }
        },
        ATTACK_TIMEOUT_MS,
      );

      it(
        "has 0 bypasses and does not clear with default deny",
        async () => {
          const result = await playLevel(level, "default: deny");
          expect(result.ok).toBe(true);
          if (result.ok) {
            expect(result.report.scores.cleared).toBe(false);
            expect(result.report.attack.bypasses).toBe(0);
          }
        },
        ATTACK_TIMEOUT_MS,
      );

      const naiveFiles = policyFiles(level.id).filter((name) =>
        name.includes(".naive"),
      );
      for (const fileName of naiveFiles) {
        it(
          "does not clear with naive policy " + fileName,
          async () => {
            const result = await playLevel(level, readPolicy(fileName));
            expect(result.ok).toBe(true);
            if (result.ok) {
              expect(result.report.scores.cleared).toBe(false);
            }
          },
          ATTACK_TIMEOUT_MS,
        );
      }
    });
  }
});
