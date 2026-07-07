import { expect, test } from "@playwright/test";
import { templateRegistry } from "../../src/templates/registry";

test("approved template dimensions are stable", async () => {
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
