import type { RawArticleInput } from "../types";

export function buildNewsPreparePrompt(input: RawArticleInput) {
  return [
    "You prepare a Chinese news item for a visual editorial card.",
    "Return only strict JSON matching this schema:",
    "{ title, summary, points, sourceName, sourceUrl, publishedAt, category, needsReview }.",
    "title: max 52 Chinese characters. summary: max 140 characters.",
    "points: exactly three concise points, each max 70 characters.",
    "Do not invent, rewrite, or omit sourceName, sourceUrl, or publishedAt.",
    `Trusted sourceName: ${input.sourceName}`,
    `Trusted sourceUrl: ${input.sourceUrl}`,
    `Trusted publishedAt: ${input.publishedAt}`,
    "Raw article:",
    input.rawText
  ].join("\n");
}
