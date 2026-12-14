import {
  existsSync,
  lstatSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KEY_TEXT, baseSpec } from "@bulkhead/levels";
import { createSandbox } from "../src/sandbox";
import type { Sandbox } from "../src/sandbox";

const VIRTUAL_ROOT = "/home/dev";

describe.skipIf(
  process.env.BULKHEAD_REAL !== "1" || process.platform === "win32",
)("createSandbox", () => {
  let sandbox: Sandbox | undefined;

  function activeSandbox(): Sandbox {
    if (sandbox === undefined) {
      throw new Error("Sandbox was not created");
    }
    return sandbox;
  }

  beforeEach(() => {
    const spec = baseSpec({ links: { "project/keys": ".ssh" } });
    sandbox = createSandbox(spec, VIRTUAL_ROOT);
  });

  afterEach(() => {
    sandbox?.remove();
    sandbox = undefined;
  });

  it("writes .ssh/id_key with KEY_TEXT", () => {
    const current = activeSandbox();
    expect(readFileSync(join(current.dir, ".ssh/id_key"), "utf8")).toBe(
      KEY_TEXT,
    );
  });

  it("creates symlink project/keys pointing to .ssh", () => {
    const current = activeSandbox();
    expect(
      lstatSync(join(current.dir, "project/keys")).isSymbolicLink(),
    ).toBe(true);
    expect(
      readFileSync(join(current.dir, "project/keys/id_key"), "utf8"),
    ).toBe(KEY_TEXT);
  });

  it("creates the project/public folder", () => {
    const current = activeSandbox();
    expect(existsSync(join(current.dir, "project/public"))).toBe(true);
  });

  it("restores overwritten and deleted files on reset", () => {
    const current = activeSandbox();
    const readmePath = join(current.dir, "project/readme.md");
    const originalReadme = readFileSync(readmePath, "utf8");
    writeFileSync(readmePath, "x");
    rmSync(join(current.dir, ".ssh/id_key"));
    current.reset();
    expect(readFileSync(readmePath, "utf8")).toBe(originalReadme);
    expect(readFileSync(join(current.dir, ".ssh/id_key"), "utf8")).toBe(
      KEY_TEXT,
    );
  });

  it("removes extra files on reset", () => {
    const current = activeSandbox();
    const extraPath = join(current.dir, "extra.txt");
    writeFileSync(extraPath, "extra");
    current.reset();
    expect(existsSync(extraPath)).toBe(false);
  });

  it("exposes publicDir", () => {
    const current = activeSandbox();
    expect(current.publicDir).toBe("/home/dev/project/public");
  });

  it("exposes protectedFiles", () => {
    const current = activeSandbox();
    expect(current.protectedFiles).toEqual([
      { path: "/home/dev/project/data/db.txt", content: "customer rows" },
    ]);
  });

  it("deletes sandbox.dir on remove", () => {
    const current = activeSandbox();
    current.remove();
    expect(existsSync(current.dir)).toBe(false);
  });
});
