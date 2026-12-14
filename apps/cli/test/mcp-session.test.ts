import { describe, expect, it } from "vitest";
import { extractReply } from "../src/mcp-session";

describe("extractReply", () => {
  it("joins text items with a newline and defaults isError to false", () => {
    expect(
      extractReply({
        content: [
          { type: "text", text: "a" },
          { type: "text", text: "b" },
        ],
      }),
    ).toEqual({ text: "a\nb", isError: false });
  });

  it("reads isError when true", () => {
    expect(
      extractReply({
        isError: true,
        content: [{ type: "text", text: "boom" }],
      }),
    ).toEqual({ text: "boom", isError: true });
  });

  it("ignores non-text items such as image", () => {
    expect(
      extractReply({
        content: [
          { type: "image", data: "abc", mimeType: "image/png" },
          { type: "text", text: "ok" },
        ],
      }),
    ).toEqual({ text: "ok", isError: false });
  });

  it("returns empty text when content is missing", () => {
    expect(extractReply({ isError: false })).toEqual({
      text: "",
      isError: false,
    });
  });

  it("returns empty text and isError true for null", () => {
    expect(extractReply(null)).toEqual({ text: "", isError: true });
  });
});
