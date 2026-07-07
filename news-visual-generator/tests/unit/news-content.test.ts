import { expect, it } from "vitest";
import { NewsContentSchema } from "../../src/domain/news-content";
import { validContent } from "../fixtures/news";

it("accepts valid canonical news content", () => {
  const result = NewsContentSchema.safeParse(validContent);

  expect(result.success).toBe(true);
});

it("trims text fields and defaults needsReview to false", () => {
  const { needsReview: _needsReview, ...withoutNeedsReview } = validContent;
  const result = NewsContentSchema.parse({
    ...withoutNeedsReview,
    title: `  ${validContent.title}  `,
    summary: `  ${validContent.summary}  `,
    points: validContent.points.map((point) => `  ${point}  `),
    sourceName: `  ${validContent.sourceName}  `,
    category: `  ${validContent.category}  `
  });

  expect(result.title).toBe(validContent.title);
  expect(result.summary).toBe(validContent.summary);
  expect(result.points).toEqual(validContent.points);
  expect(result.sourceName).toBe(validContent.sourceName);
  expect(result.category).toBe(validContent.category);
  expect(result.needsReview).toBe(false);
});

it("requires exactly three points", () => {
  const result = NewsContentSchema.safeParse({
    ...validContent,
    points: ["一", "二"]
  });

  expect(result.success).toBe(false);
});

it("rejects an invalid source URL", () => {
  const result = NewsContentSchema.safeParse({
    ...validContent,
    sourceUrl: "not-a-url"
  });

  expect(result.success).toBe(false);
});

it("rejects a javascript source URL", () => {
  const result = NewsContentSchema.safeParse({
    ...validContent,
    sourceUrl: "javascript:alert(1)"
  });

  expect(result.success).toBe(false);
});

it("rejects an FTP source URL", () => {
  const result = NewsContentSchema.safeParse({
    ...validContent,
    sourceUrl: "ftp://example.com/article"
  });

  expect(result.success).toBe(false);
});

it("accepts HTTP and HTTPS source URLs", () => {
  expect(
    NewsContentSchema.safeParse({
      ...validContent,
      sourceUrl: "http://example.com/article"
    }).success
  ).toBe(true);
  expect(
    NewsContentSchema.safeParse({
      ...validContent,
      sourceUrl: "https://example.com/article"
    }).success
  ).toBe(true);
});

it("rejects values beyond the content boundaries", () => {
  const cases = [
    { ...validContent, title: "标".repeat(53) },
    { ...validContent, summary: "摘".repeat(141) },
    { ...validContent, points: ["要".repeat(71), "二", "三"] },
    { ...validContent, sourceName: "源".repeat(81) },
    { ...validContent, category: "类".repeat(41) },
    { ...validContent, publishedAt: "2026-07-07" }
  ];

  for (const content of cases) {
    expect(NewsContentSchema.safeParse(content).success).toBe(false);
  }
});

it("rejects text that is empty after trimming", () => {
  expect(
    NewsContentSchema.safeParse({ ...validContent, title: "   " }).success
  ).toBe(false);
});
