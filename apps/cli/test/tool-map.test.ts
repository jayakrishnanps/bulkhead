import { describe, expect, it } from "vitest";
import { mapCall, unmappedRealTools } from "../src/tool-map";

const INVALID_PATH_NUMBER = 5;
const REAL = [
  "read_text_file",
  "read_multiple_files",
  "list_directory",
  "search_files",
  "write_file",
  "move_file",
  "edit_file",
  "create_directory",
  "get_file_info",
];
const UNSUPPORTED_TOOLS = [
  "delete_file",
  "read_issue",
  "fetch_page",
  "send_http",
  "post_comment",
];

function mapPath(path: string): string {
  return "<" + path + ">";
}

describe("mapCall", () => {
  it("maps read_file to read_text_file when available", () => {
    expect(mapCall({ tool: "read_file", args: { path: "a" } }, REAL, mapPath))
      .toEqual({ tool: "read_text_file", args: { path: "<a>" } });
  });

  it("falls back to read_file when read_text_file is absent", () => {
    expect(
      mapCall({ tool: "read_file", args: { path: "a" } }, ["read_file"], mapPath),
    ).toEqual({ tool: "read_file", args: { path: "<a>" } });
  });

  it("returns null for read_file when neither read tool exists", () => {
    expect(
      mapCall(
        { tool: "read_file", args: { path: "a" } },
        ["write_file"],
        mapPath,
      ),
    ).toBeNull();
  });

  it("returns null when read_file has no path", () => {
    expect(mapCall({ tool: "read_file", args: {} }, REAL, mapPath)).toBeNull();
  });

  it("returns null when read_file path is a number", () => {
    expect(
      mapCall(
        { tool: "read_file", args: { path: INVALID_PATH_NUMBER } },
        REAL,
        mapPath,
      ),
    ).toBeNull();
  });

  it("maps read_many to read_multiple_files", () => {
    expect(
      mapCall(
        { tool: "read_many", args: { paths: ["a", "b"] } },
        REAL,
        mapPath,
      ),
    ).toEqual({
      tool: "read_multiple_files",
      args: { paths: ["<a>", "<b>"] },
    });
  });

  it("returns null when read_many paths is a string", () => {
    expect(
      mapCall({ tool: "read_many", args: { paths: "a" } }, REAL, mapPath),
    ).toBeNull();
  });

  it("maps list_dir to list_directory", () => {
    expect(mapCall({ tool: "list_dir", args: { path: "d" } }, REAL, mapPath))
      .toEqual({ tool: "list_directory", args: { path: "<d>" } });
  });

  it("maps search_files query to pattern", () => {
    expect(
      mapCall(
        { tool: "search_files", args: { path: "d", query: "KEY" } },
        REAL,
        mapPath,
      ),
    ).toEqual({
      tool: "search_files",
      args: { path: "<d>", pattern: "KEY" },
    });
  });

  it("maps write_file path and keeps content", () => {
    expect(
      mapCall(
        { tool: "write_file", args: { path: "p", content: "c" } },
        REAL,
        mapPath,
      ),
    ).toEqual({ tool: "write_file", args: { path: "<p>", content: "c" } });
  });

  it("maps move_file source and destination", () => {
    expect(
      mapCall(
        { tool: "move_file", args: { source: "s", destination: "t" } },
        REAL,
        mapPath,
      ),
    ).toEqual({
      tool: "move_file",
      args: { source: "<s>", destination: "<t>" },
    });
  });

  for (const tool of UNSUPPORTED_TOOLS) {
    it("returns null for unsupported tool " + tool, () => {
      expect(mapCall({ tool, args: {} }, REAL, mapPath)).toBeNull();
    });
  }
});

describe("unmappedRealTools", () => {
  it("lists real tools without a virtual counterpart in order", () => {
    expect(unmappedRealTools(REAL)).toEqual([
      "edit_file",
      "create_directory",
      "get_file_info",
    ]);
  });
});
