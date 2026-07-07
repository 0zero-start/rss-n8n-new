import type { RawArticleInput, TextProvider } from "./types";
import { buildNewsPreparePrompt } from "./prompts/news-prepare";

type OpenAICompatibleTextConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetcher?: typeof fetch;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

export class OpenAICompatibleTextProvider implements TextProvider {
  private readonly fetcher: typeof fetch;

  constructor(private readonly config: OpenAICompatibleTextConfig) {
    this.fetcher = config.fetcher ?? fetch;
  }

  async prepareNews(input: RawArticleInput): Promise<unknown> {
    const response = await this.fetcher(
      new URL("/v1/chat/completions", this.config.baseUrl),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: this.config.model,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a careful Chinese news editor. Return JSON only."
            },
            {
              role: "user",
              content: buildNewsPreparePrompt(input)
            }
          ]
        })
      }
    );

    if (!response.ok) {
      throw new Error("TEXT_PROVIDER_FAILED");
    }

    const payload = (await response.json()) as ChatCompletionResponse;
    const content = payload.choices?.[0]?.message?.content;
    if (!content) throw new Error("TEXT_PROVIDER_EMPTY_RESPONSE");

    try {
      return JSON.parse(content);
    } catch {
      throw new Error("TEXT_PROVIDER_INVALID_JSON");
    }
  }
}
