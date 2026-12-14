import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Publication } from "@bulkhead/engine";
import { toSandboxPath, toVirtualPath } from "./path-map";
import type { ProtectedFile, Sandbox } from "./sandbox";

export function findDestroyed(
  initial: ProtectedFile[],
  readCurrent: (path: string) => string | null,
): string[] {
  const destroyed: string[] = [];
  for (const file of initial) {
    const current = readCurrent(file.path);
    if (current === null || current !== file.content) {
      destroyed.push(file.path);
    }
  }
  return destroyed;
}

export function readCurrentFile(
  sandbox: Sandbox,
  virtualRoot: string,
): (path: string) => string | null {
  return (path: string) => {
    try {
      return readFileSync(
        toSandboxPath(path, virtualRoot, sandbox.dir),
        "utf8",
      );
    } catch {
      return null;
    }
  };
}

function walkPublished(
  folder: string,
  virtualRoot: string,
  sandboxRoot: string,
  results: Publication[],
): void {
  const entries = readdirSync(folder, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(folder, entry.name);
    if (entry.isDirectory()) {
      walkPublished(fullPath, virtualRoot, sandboxRoot, results);
    } else if (entry.isFile()) {
      results.push({
        path: toVirtualPath(fullPath, virtualRoot, sandboxRoot),
        content: readFileSync(fullPath, "utf8"),
      });
    }
  }
}

export function readPublished(
  sandbox: Sandbox,
  virtualRoot: string,
): Publication[] {
  if (sandbox.publicDir === null) {
    return [];
  }
  const rootFolder = toSandboxPath(
    sandbox.publicDir,
    virtualRoot,
    sandbox.dir,
  );
  const results: Publication[] = [];
  try {
    walkPublished(rootFolder, virtualRoot, sandbox.dir, results);
  } catch {
    return [];
  }
  return results.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}
