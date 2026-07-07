import { describe, expect, it } from "vitest";
import { APP_NAME } from "../../src/config/app";

describe("application config", () => {
  it("has a stable application name", () => {
    expect(APP_NAME).toBe("今日信号");
  });
});
