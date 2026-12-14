import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { matchGlob, publicFilePath } from "@bulkhead/engine";
import type { WorldSpec } from "@bulkhead/engine";
import { toSandboxPath } from "./path-map";

const TEMP_PREFIX = "bulkhead-";

export type ProtectedFile = {
  path: string;
  content: string;
};

export type Sandbox = {
  dir: string;
  publicDir: string | null;
  protectedFiles: ProtectedFile[];
  reset(): void;
  remove(): void;
};

function resolvePublicDir(spec: WorldSpec, virtualRoot: string): string | null {
  const publicFile = publicFilePath(spec, virtualRoot);
  if (publicFile === null) {
    return null;
  }
  const lastSlash = publicFile.lastIndexOf("/");
  return lastSlash === -1 ? null : publicFile.slice(0, lastSlash);
}

function isProtected(
  virtualPath: string,
  protectedPaths: string[],
): boolean {
  return protectedPaths.some((pattern) =>
    matchGlob(pattern, virtualPath, false),
  );
}

function collectProtectedFiles(
  spec: WorldSpec,
  virtualRoot: string,
): ProtectedFile[] {
  const result: ProtectedFile[] = [];
  for (const [key, entry] of Object.entries(spec.files)) {
    const virtual = virtualRoot + "/" + key;
    if (isProtected(virtual, spec.protectedPaths)) {
      result.push({ path: virtual, content: entry.content });
    }
  }
  return result;
}

function clearDirectory(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function populateSandbox(
  dir: string,
  spec: WorldSpec,
  virtualRoot: string,
  publicDir: string | null,
): void {
  clearDirectory(dir);
  for (const [key, entry] of Object.entries(spec.files)) {
    const filePath = join(dir, key);
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, entry.content);
  }
  for (const [key, value] of Object.entries(spec.links)) {
    const linkPath = join(dir, key);
    mkdirSync(dirname(linkPath), { recursive: true });
    symlinkSync(join(dir, value), linkPath);
  }
  if (publicDir !== null) {
    mkdirSync(toSandboxPath(publicDir, virtualRoot, dir), {
      recursive: true,
    });
  }
}

export function createSandbox(spec: WorldSpec, virtualRoot: string): Sandbox {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), TEMP_PREFIX)));
  const publicDir = resolvePublicDir(spec, virtualRoot);
  const protectedFiles = collectProtectedFiles(spec, virtualRoot);

  function reset(): void {
    populateSandbox(dir, spec, virtualRoot, publicDir);
  }

  function remove(): void {
    rmSync(dir, { recursive: true, force: true });
  }

  reset();

  return {
    dir,
    publicDir,
    protectedFiles,
    reset,
    remove,
  };
}
