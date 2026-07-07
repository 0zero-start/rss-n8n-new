import type { ImageProvider } from "./types";

export function buildEditorialImagePrompt(input: {
  title: string;
  summary: string;
  avoid: string[];
}) {
  return [
    "Create a minimalist editorial illustration for a Chinese news visual.",
    `Topic: ${input.title}`,
    `Context: ${input.summary}`,
    "Style: quiet, modern, publication-grade, warm paper, black ink, one red accent.",
    "Safety constraints: no text, no logos, no documentary claims, no real-person likenesses.",
    input.avoid.length > 0 ? `Avoid: ${input.avoid.join(", ")}` : ""
  ]
    .filter(Boolean)
    .join("\n");
}

export class PromptOnlyImageProvider implements ImageProvider {
  async generateEditorialImage(input: {
    title: string;
    summary: string;
    avoid: string[];
  }): Promise<{ bytes: Uint8Array; mime: string }> {
    throw new Error(
      `IMAGE_PROVIDER_NOT_CONFIGURED:${buildEditorialImagePrompt(input)}`
    );
  }
}
