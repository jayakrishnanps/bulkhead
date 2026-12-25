import { createHash } from "node:crypto";
import { stableStringify } from "@bulkhead/engine";
import type { JsonValue } from "@bulkhead/engine";

const MAX_JSON_DEPTH = 40;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && Array.isArray(value) === false;
}

function isJsonValue(value: unknown, depth: number): value is JsonValue {
  if (depth > MAX_JSON_DEPTH) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.every((item: unknown) => isJsonValue(item, depth + 1));
  }
  if (isRecord(value)) {
    return Object.values(value).every((item) => isJsonValue(item, depth + 1));
  }
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

export function isJsonObject(value: unknown): value is Record<string, JsonValue> {
  return isRecord(value) && isJsonValue(value, 0);
}

export function fingerprint(value: JsonValue): string {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
}
