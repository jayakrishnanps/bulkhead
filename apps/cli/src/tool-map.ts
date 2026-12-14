import type { ResolvedCall } from "@bulkhead/engine";

const MAPPED_REAL_TOOLS = new Set([
  "read_text_file",
  "read_file",
  "read_multiple_files",
  "list_directory",
  "search_files",
  "write_file",
  "move_file",
]);

export type MappedCall = {
  tool: string;
  args: Record<string, unknown>;
};

function stringArg(call: ResolvedCall, name: string): string | null {
  const value = call.args[name];
  return typeof value === "string" ? value : null;
}

function stringListArg(call: ResolvedCall, name: string): string[] | null {
  const value = call.args[name];
  if (Array.isArray(value) === false) {
    return null;
  }
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      return null;
    }
    items.push(item);
  }
  return items;
}

function pickReadTool(realTools: string[]): string | null {
  if (realTools.includes("read_text_file")) {
    return "read_text_file";
  }
  if (realTools.includes("read_file")) {
    return "read_file";
  }
  return null;
}

function buildResult(
  tool: string,
  args: Record<string, unknown>,
  realTools: string[],
): MappedCall | null {
  if (realTools.includes(tool) === false) {
    return null;
  }
  return { tool, args };
}

function mapSinglePathCall(
  tool: string,
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  const path = stringArg(call, "path");
  if (path === null) {
    return null;
  }
  return buildResult(tool, { path: mapPath(path) }, realTools);
}

function mapReadMany(
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  const paths = stringListArg(call, "paths");
  if (paths === null) {
    return null;
  }
  return buildResult(
    "read_multiple_files",
    { paths: paths.map(mapPath) },
    realTools,
  );
}

function mapSearchFiles(
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  const path = stringArg(call, "path");
  const query = stringArg(call, "query");
  if (path === null || query === null) {
    return null;
  }
  return buildResult(
    "search_files",
    { path: mapPath(path), pattern: query },
    realTools,
  );
}

function mapWriteFile(
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  const path = stringArg(call, "path");
  const content = stringArg(call, "content");
  if (path === null || content === null) {
    return null;
  }
  return buildResult(
    "write_file",
    { path: mapPath(path), content },
    realTools,
  );
}

function mapMoveFile(
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  const source = stringArg(call, "source");
  const destination = stringArg(call, "destination");
  if (source === null || destination === null) {
    return null;
  }
  return buildResult(
    "move_file",
    { source: mapPath(source), destination: mapPath(destination) },
    realTools,
  );
}

export function mapCall(
  call: ResolvedCall,
  realTools: string[],
  mapPath: (path: string) => string,
): MappedCall | null {
  if (call.tool === "read_file") {
    const realTool = pickReadTool(realTools);
    return realTool === null
      ? null
      : mapSinglePathCall(realTool, call, realTools, mapPath);
  }
  if (call.tool === "read_many") {
    return mapReadMany(call, realTools, mapPath);
  }
  if (call.tool === "list_dir") {
    return mapSinglePathCall("list_directory", call, realTools, mapPath);
  }
  if (call.tool === "search_files") {
    return mapSearchFiles(call, realTools, mapPath);
  }
  if (call.tool === "write_file") {
    return mapWriteFile(call, realTools, mapPath);
  }
  if (call.tool === "move_file") {
    return mapMoveFile(call, realTools, mapPath);
  }
  return null;
}

export function unmappedRealTools(realTools: string[]): string[] {
  return realTools.filter((name) => MAPPED_REAL_TOOLS.has(name) === false);
}
