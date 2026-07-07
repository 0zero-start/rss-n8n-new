import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { validContent } from "../fixtures/news";
import { Editor, type EditorProject } from "../../src/components/editor/editor";

const projectFixture: EditorProject = {
  id: "project-1",
  versionId: "version-1",
  content: validContent,
  state: "draft"
};

describe("news visual editor", () => {
  it("preserves human edits when switching presets", async () => {
    const user = userEvent.setup();
    render(<Editor initialProject={projectFixture} />);

    const titleInput = screen.getByLabelText("标题") as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, "人工修改标题");
    await user.click(screen.getByRole("button", { name: "正文卡片" }));

    expect((screen.getByLabelText("标题") as HTMLInputElement).value).toBe(
      "人工修改标题"
    );
  });
});
