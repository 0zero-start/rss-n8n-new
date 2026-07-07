"use client";

import { useEffect, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { NewsContent } from "../../../../domain/news-content";
import { templateRegistry } from "../../../../templates/registry";
import { defaultTheme } from "../../../../templates/tokens";
import type { TemplatePreset } from "../../../../templates/types";

const previewContent: NewsContent = {
  title: "平台正在重新定义 AI 购物入口",
  summary: "新一代产品开始替用户完成商品比较与行动执行。",
  points: [
    "产品转向执行购物任务",
    "流量分配可能变化",
    "商家需要补齐结构化数据"
  ],
  sourceName: "官方博客",
  sourceUrl: "https://example.com/article",
  publishedAt: "2026-07-07T08:00:00+08:00",
  category: "电商观察",
  needsReview: false
};

const fallbackImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800' viewBox='0 0 1200 800'%3E%3Crect width='1200' height='800' fill='%23171715'/%3E%3Cpath d='M120 610L480 190L690 470L820 330L1080 610Z' fill='%23ede8dd' fill-opacity='.92'/%3E%3Ccircle cx='910' cy='180' r='92' fill='%23ee4433'/%3E%3C/svg%3E";

function isTemplatePreset(value: string | null): value is TemplatePreset {
  return (
    value === "wechat-cover" ||
    value === "wechat-secondary" ||
    value === "article-card"
  );
}

function useRenderReadyFlag() {
  useEffect(() => {
    let cancelled = false;
    document.documentElement.dataset.ready = "false";

    async function waitForRenderAssets() {
      if ("fonts" in document) {
        await document.fonts.ready;
      }

      const images = Array.from(document.images);
      await Promise.all(
        images.map((image) => {
          if (image.complete) return Promise.resolve();

          return new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
        })
      );

      if (!cancelled) {
        document.documentElement.dataset.ready = "true";
      }
    }

    void waitForRenderAssets();

    return () => {
      cancelled = true;
      delete document.documentElement.dataset.ready;
    };
  }, []);
}

export default function InternalRenderPage() {
  const params = useParams<{ projectId: string }>();
  const searchParams = useSearchParams();
  useRenderReadyFlag();

  const preset = searchParams.get("preset");
  const selectedPreset = isTemplatePreset(preset) ? preset : "wechat-cover";
  const imageUrl = searchParams.get("imageUrl") ?? fallbackImage;
  const template = templateRegistry[selectedPreset];

  const label = useMemo(
    () => `项目 ${params.projectId} 的 ${template.name}`,
    [params.projectId, template.name]
  );
  const Template = template.Component;

  return (
    <main
      aria-label={label}
      style={{
        alignItems: "center",
        background: "#111",
        display: "grid",
        minHeight: "100dvh",
        overflow: "auto",
        padding: 24,
        placeItems: "center"
      }}
    >
      <Template
        content={previewContent}
        imageUrl={imageUrl}
        size={template.size}
        theme={defaultTheme}
      />
    </main>
  );
}
