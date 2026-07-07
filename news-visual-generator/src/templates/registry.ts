import { ArticleCardTemplate } from "./article-card";
import { CoverTemplate } from "./cover";
import { SecondaryCoverTemplate } from "./secondary-cover";
import type { TemplateDefinition, TemplatePreset } from "./types";

export const templateRegistry: Record<TemplatePreset, TemplateDefinition> = {
  "wechat-cover": {
    preset: "wechat-cover",
    name: "微信公众号封面",
    size: { width: 900, height: 383 },
    Component: CoverTemplate
  },
  "wechat-secondary": {
    preset: "wechat-secondary",
    name: "公众号次封面",
    size: { width: 500, height: 500 },
    Component: SecondaryCoverTemplate
  },
  "article-card": {
    preset: "article-card",
    name: "正文图文卡片",
    size: { width: 1080, height: 1440 },
    Component: ArticleCardTemplate
  }
};
