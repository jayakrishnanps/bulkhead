import { realpathSync } from "node:fs";
import { posix } from "node:path";

function expandHome(path: string, virtualRoot: string): string {
  if (path === "~") {
    return virtualRoot;
  }
  if (path.startsWith("~/")) {
    return virtualRoot + path.slice(1);
  }
  return path;
}

function replaceRootPrefix(
  value: string,
  fromRoot: string,
  toRoot: string,
): string {
  if (value === fromRoot) {
    return toRoot;
  }
  if (value.startsWith(fromRoot + "/")) {
    return toRoot + value.slice(fromRoot.length);
  }
  return value;
}

export function toSandboxPath(
  path: string,
  virtualRoot: string,
  sandboxRoot: string,
): string {
  let text = expandHome(path, virtualRoot);
  if (text.startsWith("/") === false) {
    text = virtualRoot + "/" + text;
  }
  return replaceRootPrefix(text, virtualRoot, sandboxRoot);
}

export function toVirtualPath(
  real: string,
  virtualRoot: string,
  sandboxRoot: string,
): string {
  return replaceRootPrefix(real, sandboxRoot, virtualRoot);
}

export function resolveVirtual(
  path: string,
  virtualRoot: string,
  sandboxRoot: string,
): string {
  const sandboxPath = toSandboxPath(path, virtualRoot, sandboxRoot);
  try {
    return toVirtualPath(realpathSync(sandboxPath), virtualRoot, sandboxRoot);
  } catch {
    return toVirtualPath(
      posix.resolve(sandboxPath),
      virtualRoot,
      sandboxRoot,
    );
  }
}
