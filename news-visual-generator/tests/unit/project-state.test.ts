import { expect, it } from "vitest";
import { canTransition } from "../../src/domain/project-state";

it("allows declared workflow transitions", () => {
  expect(canTransition("draft", "ai_processing", "ai")).toBe(true);
  expect(canTransition("ai_processing", "pending_review", "ai")).toBe(true);
  expect(canTransition("approved", "rendering", "worker")).toBe(true);
  expect(canTransition("rendering", "exported", "worker")).toBe(true);
  expect(canTransition("render_failed", "rendering", "worker")).toBe(true);
});

it("allows recovery transitions", () => {
  expect(canTransition("ai_failed", "ai_processing", "ai")).toBe(true);
  expect(canTransition("asset_failed", "draft", "human")).toBe(true);
  expect(canTransition("exported", "draft", "human")).toBe(true);
});

it("rejects transitions not declared for the current state", () => {
  expect(canTransition("draft", "exported", "human")).toBe(false);
  expect(canTransition("pending_review", "rendering", "worker")).toBe(false);
  expect(canTransition("rendering", "approved", "human")).toBe(false);
});

it("does not allow AI to approve a project", () => {
  expect(canTransition("pending_review", "approved", "ai")).toBe(false);
  expect(canTransition("pending_review", "approved", "human")).toBe(true);
});

it("does not allow a worker to approve a project", () => {
  expect(canTransition("pending_review", "approved", "worker")).toBe(false);
});
