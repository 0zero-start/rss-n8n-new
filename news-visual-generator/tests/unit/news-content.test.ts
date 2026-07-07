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

it("requires exactly three points and a source URL", () => {
  const result = NewsContentSchema.safeParse({
    title: "平台正在重新定义 AI 购物入口",
    summary: "新一代产品开始替用户完成商品比较与行动执行。",
    points: ["一", "二"],
    sourceName: "官方博客",
    sourceUrl: "not-a-url",
    publishedAt: "2026-07-07T08:00:00+08:00",
    category: "电商观察"
  });

  expect(result.success).toBe(false);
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
