import { chromium, type Browser } from "playwright";
import {
  findOverflowingFields,
  type BoxMetrics
} from "./overflow";
import type { TemplatePreset } from "../templates/types";

export type PlaywrightRenderInput = {
  baseUrl: string;
  imageUrl?: string;
  projectId: string;
  preset: TemplatePreset;
};

export type PlaywrightRenderOutput = {
  preset: TemplatePreset;
  png: Buffer;
  overflowFields: string[];
};

export class PlaywrightRenderer {
  constructor(private browserPromise?: Promise<Browser>) {}

  private async browser() {
    this.browserPromise ??= chromium.launch();
    return this.browserPromise;
  }

  async render(input: PlaywrightRenderInput): Promise<PlaywrightRenderOutput> {
    const browser = await this.browser();
    const page = await browser.newPage({
      viewport: null
    });

    try {
      const url = new URL(`/internal/render/${input.projectId}`, input.baseUrl);
      url.searchParams.set("preset", input.preset);
      if (input.imageUrl) url.searchParams.set("imageUrl", input.imageUrl);

      await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () => document.documentElement.dataset.ready === "true",
        null,
        { timeout: 15_000 }
      );

      const metrics = await page.$$eval("[data-overflow-check]", (nodes) =>
        nodes.map((node) => ({
          field: node.getAttribute("data-overflow-check") ?? "unknown",
          scrollWidth: node.scrollWidth,
          clientWidth: node.clientWidth,
          scrollHeight: node.scrollHeight,
          clientHeight: node.clientHeight
        }))
      );

      const element = page.locator(`[data-template="${input.preset}"]`);
      const png = await element.screenshot({ type: "png" });

      return {
        preset: input.preset,
        png,
        overflowFields: findOverflowingFields(metrics as BoxMetrics[])
      };
    } finally {
      await page.close();
    }
  }

  async close() {
    const browser = await this.browserPromise;
    await browser?.close();
  }
}
