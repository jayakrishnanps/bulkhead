import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLAN_COUNT,
  USAGE,
  parseArgs,
} from "../src/parse-args";

const CUSTOM_PLAN_COUNT = 50;
const INVALID_COUNTS = ["0", "abc", "-5", "1.5"];
const INVALID_COUNT_MESSAGE =
  "The number of plans must be a whole number of at least 1.";

describe("parseArgs", () => {
  it("returns usage when no arguments are given", () => {
    expect(parseArgs([])).toEqual({ ok: false, message: USAGE });
  });

  it("uses default count and null outPath when only policyPath is given", () => {
    expect(parseArgs(["p.yaml"])).toEqual({
      ok: true,
      args: {
        policyPath: "p.yaml",
        count: DEFAULT_PLAN_COUNT,
        outPath: null,
      },
    });
  });

  it("parses custom plan count", () => {
    expect(parseArgs(["p.yaml", "50"])).toEqual({
      ok: true,
      args: {
        policyPath: "p.yaml",
        count: CUSTOM_PLAN_COUNT,
        outPath: null,
      },
    });
  });

  it("parses optional output path", () => {
    expect(parseArgs(["p.yaml", "50", "out.md"])).toEqual({
      ok: true,
      args: {
        policyPath: "p.yaml",
        count: CUSTOM_PLAN_COUNT,
        outPath: "out.md",
      },
    });
  });

  for (const badCount of INVALID_COUNTS) {
    it("rejects invalid plan count " + badCount, () => {
      expect(parseArgs(["p.yaml", badCount])).toEqual({
        ok: false,
        message: INVALID_COUNT_MESSAGE,
      });
    });
  }

  it("returns usage when too many arguments are given", () => {
    expect(parseArgs(["a", "1", "b", "c"])).toEqual({
      ok: false,
      message: USAGE,
    });
  });
});
