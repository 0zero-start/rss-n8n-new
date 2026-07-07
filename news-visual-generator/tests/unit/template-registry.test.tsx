import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { validContent } from "../fixtures/news";
import { templateRegistry } from "../../src/templates/registry";
import { defaultTheme } from "../../src/templates/tokens";

describe("template registry", () => {
  it("registers every approved preset", () => {
    expect(Object.keys(templateRegistry)).toEqual([
      "wechat-cover",
      "wechat-secondary",
      "article-card"
    ]);
    expect(templateRegistry["wechat-cover"].size).toEqual({
      width: 900,
      height: 383
    });
    expect(templateRegistry["wechat-secondary"].size).toEqual({
      width: 500,
      height: 500
    });
    expect(templateRegistry["article-card"].size).toEqual({
      width: 1080,
      height: 1440
    });
  });

  it("renders semantic template markup with overflow check fields", () => {
    for (const template of Object.values(templateRegistry)) {
      const markup = renderToStaticMarkup(
        <template.Component
          content={validContent}
          imageUrl="https://example.com/image.webp"
          theme={defaultTheme}
          size={template.size}
        />
      );

      expect(markup).toContain("role=\"img\"");
      expect(markup).toContain("data-overflow-check=\"title\"");
      expect(markup).toContain("data-overflow-check=\"summary\"");
      expect(markup).toContain("object-fit:cover");
      expect(markup).toContain(validContent.title);
    }
  });
});
