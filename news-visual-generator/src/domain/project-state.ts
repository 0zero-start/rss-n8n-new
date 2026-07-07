export type ProjectState =
  | "draft"
  | "ai_processing"
  | "pending_review"
  | "approved"
  | "rendering"
  | "exported"
  | "ai_failed"
  | "asset_failed"
  | "render_failed";

export type Actor = "human" | "ai" | "worker";

const transitions: Record<ProjectState, ProjectState[]> = {
  draft: ["ai_processing", "pending_review"],
  ai_processing: ["pending_review", "ai_failed"],
  pending_review: ["approved", "ai_processing"],
  approved: ["rendering", "draft"],
  rendering: ["exported", "render_failed"],
  exported: ["draft"],
  ai_failed: ["ai_processing", "draft"],
  asset_failed: ["draft"],
  render_failed: ["rendering", "draft"]
};

export function canTransition(
  from: ProjectState,
  to: ProjectState,
  actor: Actor
) {
  if (to === "approved" && actor !== "human") return false;
  return transitions[from].includes(to);
}
