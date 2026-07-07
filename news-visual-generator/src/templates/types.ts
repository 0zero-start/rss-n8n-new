import type { ComponentType } from "react";
import type { NewsContent } from "../domain/news-content";
import type { TemplateTheme } from "./tokens";

export type TemplatePreset =
  | "wechat-cover"
  | "wechat-secondary"
  | "article-card";

export type TemplateSize = {
  width: number;
  height: number;
};

export type NewsTemplateProps = {
  content: NewsContent;
  imageUrl: string;
  theme: TemplateTheme;
  size: TemplateSize;
};

export type TemplateDefinition = {
  preset: TemplatePreset;
  name: string;
  size: TemplateSize;
  Component: ComponentType<NewsTemplateProps>;
};
