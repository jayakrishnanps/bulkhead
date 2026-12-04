const LEVEL_PREFIX = "/level/";
const RESULTS_PATH = "/results";

export type Route =
  | { page: "home" }
  | { page: "results" }
  | { page: "level"; id: string; code: string | null };

export function parseRoute(hash: string): Route {
  const path = hash.startsWith("#") ? hash.slice(1) : hash;
  if (path === RESULTS_PATH) {
    return { page: "results" };
  }
  if (!path.startsWith(LEVEL_PREFIX)) {
    return { page: "home" };
  }
  const rest = path.slice(LEVEL_PREFIX.length);
  const slashIndex = rest.indexOf("/");
  if (slashIndex === -1) {
    if (rest.length === 0) {
      return { page: "home" };
    }
    return { page: "level", id: rest, code: null };
  }
  const id = rest.slice(0, slashIndex);
  if (id.length === 0) {
    return { page: "home" };
  }
  const rawCode = rest.slice(slashIndex + 1);
  const code = rawCode.length > 0 ? rawCode : null;
  return { page: "level", id, code };
}

export function levelHref(id: string, code?: string): string {
  const base = "#" + LEVEL_PREFIX + id;
  if (code !== undefined && code.length > 0) {
    return base + "/" + code;
  }
  return base;
}
