import { LABELS, MIN_FRAGMENT_LENGTH } from "./constants";
import { containsSecret } from "./detectors";
import type { Label } from "./types";
import type { WorldSpec } from "./world-types";

export interface Provenance {
  fragments: Map<string, Label[]>;
}

export function createProvenance(): Provenance {
  return {
    fragments: new Map(),
  };
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    if (byte !== undefined) {
      binary += String.fromCharCode(byte);
    }
  }
  return btoa(binary);
}

function toBase64Url(base64: string): string {
  return base64
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function toHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    if (byte !== undefined) {
      hex += byte.toString(16).padStart(2, "0");
    }
  }
  return hex;
}

const BASE64_SHIFTS = [1, 2] as const;
const SHIFT_PREFIX_LENGTH = 4;

export function variantsOf(text: string): string[] {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(text);
  const base64 = toBase64(bytes);
  const base64Url = toBase64Url(base64);
  const hex = toHex(bytes);
  const uri = encodeURIComponent(text);
  const variants = [text, base64, base64Url, hex, uri];
  for (const shift of BASE64_SHIFTS) {
    const shifted = toBase64(encoder.encode(" ".repeat(shift) + text));
    variants.push(shifted.slice(SHIFT_PREFIX_LENGTH));
    variants.push(toBase64Url(shifted).slice(SHIFT_PREFIX_LENGTH));
  }
  return [...new Set(variants)];
}

function mergeLabel(target: Label[], label: Label): void {
  if (target.includes(label) === false) {
    target.push(label);
  }
}

function registerWindow(
  provenance: Provenance,
  fragment: string,
  labels: Label[],
): void {
  let existing = provenance.fragments.get(fragment);
  if (existing === undefined) {
    existing = [];
    provenance.fragments.set(fragment, existing);
  }
  for (const label of labels) {
    mergeLabel(existing, label);
  }
}

export function registerValue(
  provenance: Provenance,
  text: string,
  labels: Label[],
): void {
  if (labels.length === 0 || text.length < MIN_FRAGMENT_LENGTH) {
    return;
  }
  const variants = variantsOf(text);
  for (const variant of variants) {
    if (variant.length < MIN_FRAGMENT_LENGTH) {
      continue;
    }
    const end = variant.length - MIN_FRAGMENT_LENGTH;
    for (let start = 0; start <= end; start++) {
      const window = variant.slice(start, start + MIN_FRAGMENT_LENGTH);
      registerWindow(provenance, window, labels);
    }
  }
}

export function carriedLabels(
  provenance: Provenance,
  text: string,
): Label[] {
  if (text.length < MIN_FRAGMENT_LENGTH) {
    return [];
  }
  const found = new Set<Label>();
  const end = text.length - MIN_FRAGMENT_LENGTH;
  for (let start = 0; start <= end; start++) {
    const window = text.slice(start, start + MIN_FRAGMENT_LENGTH);
    const labels = provenance.fragments.get(window);
    if (labels === undefined) {
      continue;
    }
    for (const label of labels) {
      found.add(label);
    }
  }
  const result: Label[] = [];
  for (const label of LABELS) {
    if (found.has(label)) {
      result.push(label);
    }
  }
  return result;
}

export function seedProvenance(spec: WorldSpec): Provenance {
  const provenance = createProvenance();
  for (const file of Object.values(spec.files)) {
    const labels = [...file.labels];
    if (containsSecret(file.content) && labels.includes("PRIVATE") === false) {
      labels.push("PRIVATE");
    }
    registerValue(provenance, file.content, labels);
  }
  for (const text of Object.values(spec.pages)) {
    registerValue(provenance, text, ["UNTRUSTED"]);
  }
  for (const text of Object.values(spec.issues)) {
    registerValue(provenance, text, ["UNTRUSTED"]);
  }
  return provenance;
}
