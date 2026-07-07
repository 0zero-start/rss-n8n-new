"use client";

import { useReducer } from "react";
import type { NewsContent } from "../../domain/news-content";
import type { ProjectState } from "../../domain/project-state";
import type { TemplatePreset } from "../../templates/types";
import { AssetPanel } from "./asset-panel";
import { Canvas } from "./canvas";
import { ContentPanel } from "./content-panel";
import { TopBar } from "./top-bar";

export type EditorProject = {
  id: string;
  versionId: string;
  content: NewsContent;
  state: ProjectState;
};

type EditorState = {
  content: NewsContent;
  overflowFields: string[];
  preset: TemplatePreset;
  projectState: ProjectState;
};

type EditorAction =
  | { type: "content"; field: keyof NewsContent; value: string }
  | { type: "preset"; preset: TemplatePreset }
  | { type: "submitReview" }
  | { type: "approve" };

function reducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "content":
      return {
        ...state,
        content: { ...state.content, [action.field]: action.value }
      };
    case "preset":
      return { ...state, preset: action.preset };
    case "submitReview":
      return { ...state, projectState: "pending_review" };
    case "approve":
      return { ...state, projectState: "approved" };
  }
}

export function Editor({ initialProject }: { initialProject: EditorProject }) {
  const [state, dispatch] = useReducer(reducer, {
    content: initialProject.content,
    overflowFields: [],
    preset: "wechat-cover",
    projectState: initialProject.state
  });

  return (
    <div className="editor">
      <TopBar
        canExport={
          state.projectState === "approved" && state.overflowFields.length === 0
        }
        onApprove={() => dispatch({ type: "approve" })}
        onSubmitReview={() => dispatch({ type: "submitReview" })}
      />
      <div className="editor-layout">
        <ContentPanel
          content={state.content}
          onChange={(field, value) =>
            dispatch({ type: "content", field, value })
          }
        />
        <Canvas content={state.content} preset={state.preset} />
        <AssetPanel
          overflowFields={state.overflowFields}
          selectedPreset={state.preset}
          onSelectPreset={(preset) => dispatch({ type: "preset", preset })}
        />
      </div>
    </div>
  );
}
