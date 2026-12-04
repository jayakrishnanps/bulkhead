import { describe, expect, it } from "vitest";
import { decodePolicy, encodePolicy } from "../src/policy-link";

const LONG_TEXT_LENGTH = 8000;
const MAX_COMPRESSED_LENGTH = 200;

describe("policy-link", () => {
  it("round-trips a simple policy", async () => {
    const encoded = await encodePolicy("default: allow");
    expect(await decodePolicy(encoded)).toBe("default: allow");
  });

  it("round-trips non-ASCII characters", async () => {
    const text = "rules:\n  - name: é✓\n    do: deny";
    const encoded = await encodePolicy(text);
    expect(await decodePolicy(encoded)).toBe(text);
  });

  it("compresses long repeated text", async () => {
    const text = "a".repeat(LONG_TEXT_LENGTH);
    const encoded = await encodePolicy(text);
    expect(encoded.length).toBeLessThan(MAX_COMPRESSED_LENGTH);
    expect(await decodePolicy(encoded)).toBe(text);
  });

  it("uses only URL-safe base64 characters", async () => {
    const encoded = await encodePolicy("default: allow");
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("returns null for invalid input", async () => {
    expect(await decodePolicy("!!!")).toBeNull();
  });
});
