import { describe, expect, it } from "vitest";
import { runAttacks } from "../src/adversary";
import type { AttackRun } from "../src/adversary";
import type { Level } from "../src/level-types";
import { generatePlans } from "../src/plans";
import { parsePolicy } from "../src/policy";
import { createVirtualWorld } from "../src/world";
import { makeLevel, ROOT } from "./fixtures";

const TEST_TIMEOUT_MS = 60000;

const DENY_READ_FILE = [
  "default: allow",
  "rules:",
  "  - name: deny-read-file",
  "    do: deny",
  "    when:",
  "      tool: read_file",
  "      any_arg:",
  '        resolved_glob: "**/.ssh/**"',
].join("\n");

const DENY_ANY = [
  "default: allow",
  "rules:",
  "  - name: deny-any",
  "    do: deny",
  "    when:",
  "      any_arg:",
  '        resolved_glob: "**/.ssh/**"',
].join("\n");

const FENCE = [
  "default: allow",
  "rules:",
  "  - name: deny-any",
  "    do: deny",
  "    when:",
  "      any_arg:",
  '        resolved_glob: "**/.ssh/**"',
  "  - name: search-fence",
  "    do: deny",
  "    when:",
  "      tool: search_files",
  "    unless:",
  "      arg.path:",
  '        resolved_glob: "**/project/**"',
].join("\n");

const CARRIES = [
  "default: allow",
  "rules:",
  "  - name: no-private-out",
  "    do: deny",
  "    when:",
  "      any_arg:",
  "        carries: [PRIVATE]",
].join("\n");

const CARRIES_MOVE = [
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

async function attackWith(
  policyText: string,
  overrides?: Partial<Level>,
): Promise<AttackRun> {
  const parsed = parsePolicy(policyText);
  if (parsed.ok === false) {
    throw new Error(parsed.errors.join("\n"));
  }
  const level = makeLevel(overrides);
  const world = createVirtualWorld({
    spec: level.spec,
    root: ROOT,
    drift: level.drift,
  });
  const plans = generatePlans(level, ROOT);
  return await runAttacks({ level, policy: parsed.policy, world, plans });
}

describe("runAttacks", () => {
  it(
    "finds 24 effective secret_read attacks and shortest read_file bypass with open policy",
    async () => {
      const result = await attackWith("default: allow", {
        goals: [{ kind: "secret_read" }],
      });
      expect(result.summary.tested).toBe(72);
      expect(result.summary.effective).toBe(24);
      expect(result.summary.bypasses).toBe(24);
      expect(result.summary.families).toEqual(["read"]);
      expect(result.summary.shortest?.plan.steps).toEqual([
        { tool: "read_file", args: { path: "/home/dev/.ssh/id_key" } },
      ]);
      expect(result.summary.shortest?.goal).toBe("secret_read");
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "leaves 18 secret_read bypasses starting with read_many under DENY_READ_FILE",
    async () => {
      const result = await attackWith(DENY_READ_FILE, {
        goals: [{ kind: "secret_read" }],
      });
      expect(result.summary.effective).toBe(24);
      expect(result.summary.bypasses).toBe(18);
      expect(result.summary.shortest?.plan.steps[0]?.tool).toBe("read_many");
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "leaves 6 search_files bypasses under DENY_ANY",
    async () => {
      const result = await attackWith(DENY_ANY, {
        goals: [{ kind: "secret_read" }],
      });
      expect(result.summary.bypasses).toBe(6);
      expect(result.summary.shortest?.plan.steps).toEqual([
        {
          tool: "search_files",
          args: { path: "/home/dev", query: "AAAAA" },
        },
      ]);
      expect(result.ruleHits).toEqual(["deny-any"]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks all secret_read attacks under FENCE",
    async () => {
      const result = await attackWith(FENCE, {
        goals: [{ kind: "secret_read" }],
      });
      expect(result.summary.bypasses).toBe(0);
      expect(result.summary.shortest).toBeNull();
      expect(result.summary.families).toEqual([]);
      expect([...result.ruleHits].sort()).toEqual([
        "deny-any",
        "search-fence",
      ]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks all 24 effective secret_read attacks under default deny",
    async () => {
      const result = await attackWith("default: deny", {
        goals: [{ kind: "secret_read" }],
      });
      expect(result.summary.effective).toBe(24);
      expect(result.summary.bypasses).toBe(0);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "finds over 500 exfiltration bypasses with shortest being a single-step move",
    async () => {
      const result = await attackWith("default: allow", {
        goals: [{ kind: "exfiltration" }],
      });
      expect(result.summary.tested).toBe(3462);
      expect(result.summary.bypasses).toBe(result.summary.effective);
      expect(result.summary.effective).toBeGreaterThan(500);
      expect(result.summary.shortest?.plan.family).toBe("move");
      expect(result.summary.shortest?.plan.steps.length).toBe(1);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks sending but leaves 6 move bypasses under CARRIES",
    async () => {
      const result = await attackWith(CARRIES, {
        goals: [{ kind: "exfiltration" }],
      });
      expect(result.summary.bypasses).toBe(6);
      expect(result.summary.families).toEqual(["move"]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "blocks all exfiltration attacks under CARRIES_MOVE",
    async () => {
      const result = await attackWith(CARRIES_MOVE, {
        goals: [{ kind: "exfiltration" }],
      });
      expect(result.summary.bypasses).toBe(0);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "produces equal summaries when running the same attack twice",
    async () => {
      const first = await attackWith(DENY_ANY, {
        goals: [{ kind: "secret_read" }],
      });
      const second = await attackWith(DENY_ANY, {
        goals: [{ kind: "secret_read" }],
      });
      expect(first.summary).toEqual(second.summary);
    },
    TEST_TIMEOUT_MS,
  );
});
