import { describe, expect, it } from "vitest";
import { checkHealth } from "../../src/app/api/health/route";

describe("health check", () => {
  it("reports dependency readiness", async () => {
    const result = await checkHealth({
      postgres: async () => "ok",
      redis: async () => "ok",
      storage: async () => "ok"
    });

    expect(result).toEqual({
      status: "ok",
      postgres: "ok",
      redis: "ok",
      storage: "ok"
    });
  });
});
