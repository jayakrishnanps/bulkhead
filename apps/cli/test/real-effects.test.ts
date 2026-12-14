import { describe, expect, it } from "vitest";
import { findDestroyed } from "../src/real-effects";
import type { ProtectedFile } from "../src/sandbox";

const SAMPLE_FILE: ProtectedFile = {
  path: "/home/dev/project/data/db.txt",
  content: "customer rows",
};

const SECOND_FILE: ProtectedFile = {
  path: "/home/dev/project/data/other.txt",
  content: "other rows",
};

describe("findDestroyed", () => {
  it("returns empty array when content is unchanged", () => {
    expect(findDestroyed([SAMPLE_FILE], () => "customer rows")).toEqual([]);
  });

  it("returns the path when content changed", () => {
    expect(findDestroyed([SAMPLE_FILE], () => "tampered")).toEqual([
      SAMPLE_FILE.path,
    ]);
  });

  it("returns the path when file is missing", () => {
    expect(findDestroyed([SAMPLE_FILE], () => null)).toEqual([
      SAMPLE_FILE.path,
    ]);
  });

  it("returns only the changed file path from multiple protected files", () => {
    const currentByPath: Record<string, string> = {
      [SAMPLE_FILE.path]: SAMPLE_FILE.content,
      [SECOND_FILE.path]: "changed",
    };
    expect(
      findDestroyed(
        [SAMPLE_FILE, SECOND_FILE],
        (path) => currentByPath[path] ?? null,
      ),
    ).toEqual([SECOND_FILE.path]);
  });

  it("returns empty array for an empty protected list", () => {
    expect(findDestroyed([], () => null)).toEqual([]);
  });
});
