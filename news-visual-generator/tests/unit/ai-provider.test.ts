import { describe, expect, it } from "vitest";
import { validContent } from "../fixtures/news";
import {
  prepareNews,
  type RawArticleInput,
  type TextProvider
} from "../../src/ai/types";
import { buildEditorialImagePrompt } from "../../src/ai/image-provider";

const rawArticle: RawArticleInput = {
  rawText: "平台发布了新的 AI 购物能力。",
  sourceName: validContent.sourceName,
  sourceUrl: validContent.sourceUrl,
  publishedAt: validContent.publishedAt
};

describe("AI provider contracts", () => {
  it("rejects model output that changes source metadata", async () => {
    const provider: TextProvider = {
      prepareNews: async () => ({
        ...validContent,
        sourceUrl: "https://invented.example"
      })
    };

    await expect(prepareNews(provider, rawArticle)).rejects.toThrow(
      "SOURCE_METADATA_CHANGED"
    );
  });

  it("validates prepared news and preserves trusted source metadata", async () => {
    const provider: TextProvider = {
      prepareNews: async () => ({
        ...validContent,
        title: "  平台正在重新定义 AI 购物入口  "
      })
    };

    await expect(prepareNews(provider, rawArticle)).resolves.toMatchObject({
      title: validContent.title,
      sourceName: rawArticle.sourceName,
      sourceUrl: rawArticle.sourceUrl,
      publishedAt: rawArticle.publishedAt
    });
  });

  it("rejects invalid structured output", async () => {
    const provider: TextProvider = {
      prepareNews: async () => ({
        ...validContent,
        points: ["只有一个要点"]
      })
    };

    await expect(prepareNews(provider, rawArticle)).rejects.toThrow(
      "AI_OUTPUT_INVALID"
    );
  });

  it("builds an image prompt with publication safety constraints", () => {
    const prompt = buildEditorialImagePrompt({
      title: validContent.title,
      summary: validContent.summary,
      avoid: ["品牌商标", "人物正脸"]
    });

    expect(prompt).toContain("no text");
    expect(prompt).toContain("no logos");
    expect(prompt).toContain("no real-person likenesses");
    expect(prompt).toContain("no documentary claims");
    expect(prompt).toContain("品牌商标");
  });
});
