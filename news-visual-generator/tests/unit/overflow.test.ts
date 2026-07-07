import { describe, expect, it } from "vitest";
import { findOverflowingFields } from "../../src/render/overflow";

describe("template overflow detection", () => {
  it("reports overflowing field names", () => {
    const nodes = [
      {
        field: "title",
        scrollWidth: 301,
        clientWidth: 300,
        scrollHeight: 80,
        clientHeight: 80
      }
    ];

    expect(findOverflowingFields(nodes)).toEqual(["title"]);
  });

  it("reports vertical overflow and de-duplicates fields", () => {
    const nodes = [
      {
        field: "summary",
        scrollWidth: 300,
        clientWidth: 300,
        scrollHeight: 81,
        clientHeight: 80
      },
      {
        field: "summary",
        scrollWidth: 302,
        clientWidth: 300,
        scrollHeight: 80,
        clientHeight: 80
      },
      {
        field: "sourceName",
        scrollWidth: 120,
        clientWidth: 120,
        scrollHeight: 24,
        clientHeight: 24
      }
    ];

    expect(findOverflowingFields(nodes)).toEqual(["summary"]);
  });
});
