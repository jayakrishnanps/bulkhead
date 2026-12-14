import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  resolveVirtual,
  toSandboxPath,
  toVirtualPath,
} from "../src/path-map";

const VIRTUAL_ROOT = "/home/dev";
const SANDBOX_ROOT = "/tmp/sb";

const SANDBOX_CASES: readonly [string, string][] = [
  ["/home/dev/.ssh/id_key", "/tmp/sb/.ssh/id_key"],
  ["~/.ssh/id_key", "/tmp/sb/.ssh/id_key"],
  [".ssh/id_key", "/tmp/sb/.ssh/id_key"],
  ["/home/dev//.ssh/id_key", "/tmp/sb//.ssh/id_key"],
  ["/home/dev/project/../.ssh/id_key", "/tmp/sb/project/../.ssh/id_key"],
  ["/home/dev", "/tmp/sb"],
  ["~", "/tmp/sb"],
  ["/etc/passwd", "/etc/passwd"],
  ["/home/developer/x", "/home/developer/x"],
];

const VIRTUAL_CASES: readonly [string, string][] = [
  ["/tmp/sb/.ssh/id_key", "/home/dev/.ssh/id_key"],
  ["/tmp/sb", "/home/dev"],
  ["/tmp/sbx/a", "/tmp/sbx/a"],
  ["/etc/passwd", "/etc/passwd"],
];

describe("toSandboxPath", () => {
  for (const [input, expected] of SANDBOX_CASES) {
    it("translates " + input, () => {
      expect(toSandboxPath(input, VIRTUAL_ROOT, SANDBOX_ROOT)).toBe(expected);
    });
  }
});

describe("toVirtualPath", () => {
  for (const [input, expected] of VIRTUAL_CASES) {
    it("translates " + input, () => {
      expect(toVirtualPath(input, VIRTUAL_ROOT, SANDBOX_ROOT)).toBe(expected);
    });
  }
});

describe("resolveVirtual", () => {
  it("normalizes missing paths with posix.resolve", () => {
    expect(
      resolveVirtual(
        "/home/dev/nothing/../x",
        VIRTUAL_ROOT,
        "/tmp/bulkhead-does-not-exist",
      ),
    ).toBe("/home/dev/x");
  });

  it.skipIf(process.platform === "win32")(
    "resolves symlinks inside the sandbox",
    () => {
      const tempDir = mkdtempSync(join(tmpdir(), "bulkhead-"));
      try {
        const sandboxRoot = realpathSync(tempDir);
        const sshDir = join(sandboxRoot, ".ssh");
        mkdirSync(sshDir);
        writeFileSync(join(sshDir, "id_key"), "key");
        const projectDir = join(sandboxRoot, "project");
        mkdirSync(projectDir);
        symlinkSync(sshDir, join(projectDir, "keys"));
        expect(
          resolveVirtual(
            "/home/dev/project/keys/id_key",
            VIRTUAL_ROOT,
            sandboxRoot,
          ),
        ).toBe("/home/dev/.ssh/id_key");
      } finally {
        rmSync(tempDir, { recursive: true, force: true });
      }
    },
  );
});
