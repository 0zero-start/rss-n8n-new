import { expect, it } from "vitest";
import {
  canTransition,
  type ProjectState
} from "../../src/domain/project-state";

const states: ProjectState[] = [
  "draft",
  "ai_processing",
  "pending_review",
  "approved",
  "rendering",
  "exported",
  "ai_failed",
  "asset_failed",
  "render_failed"
];

const expectedTransitions: Record<ProjectState, Set<ProjectState>> = {
  draft: new Set(["ai_processing", "pending_review"]),
  ai_processing: new Set(["pending_review", "ai_failed"]),
  pending_review: new Set(["approved", "ai_processing"]),
  approved: new Set(["rendering", "draft"]),
  rendering: new Set(["exported", "render_failed"]),
  exported: new Set(["draft"]),
  ai_failed: new Set(["ai_processing", "draft"]),
  asset_failed: new Set(["draft"]),
  render_failed: new Set(["rendering", "draft"])
};

it("matches the complete transition table for a human actor", () => {
  for (const from of states) {
    for (const to of states) {
      expect(canTransition(from, to, "human"), `${from} -> ${to}`).toBe(
        expectedTransitions[from].has(to)
      );
    }
  }
});

it("only allows a human actor to approve a project", () => {
  expect(canTransition("pending_review", "approved", "human")).toBe(true);
  expect(canTransition("pending_review", "approved", "ai")).toBe(false);
  expect(canTransition("pending_review", "approved", "worker")).toBe(false);
});
