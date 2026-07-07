import {
  NewsContentSchema,
  type NewsContent
} from "../domain/news-content";

export type RawArticleInput = {
  rawText: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
};

export interface TextProvider {
  prepareNews(input: RawArticleInput): Promise<unknown>;
}

export interface ImageProvider {
  generateEditorialImage(input: {
    title: string;
    summary: string;
    avoid: string[];
  }): Promise<{ bytes: Uint8Array; mime: string }>;
}

function hasChangedSourceMetadata(
  output: Record<string, unknown>,
  input: RawArticleInput
) {
  return (
    output.sourceName !== input.sourceName ||
    output.sourceUrl !== input.sourceUrl ||
    output.publishedAt !== input.publishedAt
  );
}

export async function prepareNews(
  provider: TextProvider,
  input: RawArticleInput
): Promise<NewsContent> {
  const output = await provider.prepareNews(input);
  if (!output || typeof output !== "object" || Array.isArray(output)) {
    throw new Error("AI_OUTPUT_INVALID");
  }

  if (hasChangedSourceMetadata(output as Record<string, unknown>, input)) {
    throw new Error("SOURCE_METADATA_CHANGED");
  }

  const result = NewsContentSchema.safeParse({
    ...(output as Record<string, unknown>),
    sourceName: input.sourceName,
    sourceUrl: input.sourceUrl,
    publishedAt: input.publishedAt
  });

  if (!result.success) {
    throw new Error("AI_OUTPUT_INVALID");
  }

  return result.data;
}
