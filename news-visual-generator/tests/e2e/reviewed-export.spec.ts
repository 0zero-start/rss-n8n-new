import { expect, test } from "@playwright/test";

test("human review gates formal exports", async ({ page }) => {
  await page.goto("/projects/preview");
  await page.getByLabel("标题").fill("平台正在重新定义 AI 购物入口");
  await expect(page.getByRole("button", { name: "正式导出" })).toBeDisabled();
  await page.getByRole("button", { name: "提交审核" }).click();
  await page.getByRole("button", { name: "人工批准" }).click();
  await expect(page.getByRole("button", { name: "正式导出" })).toBeEnabled();
});
