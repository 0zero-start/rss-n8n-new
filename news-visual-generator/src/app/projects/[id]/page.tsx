import { Editor, type EditorProject } from "../../../components/editor/editor";

const demoProject: EditorProject = {
  id: "preview",
  versionId: "preview-v1",
  state: "draft",
  content: {
    title: "平台正在重新定义 AI 购物入口",
    summary: "新一代产品开始替用户完成商品比较与行动执行。",
    points: [
      "产品转向执行购物任务",
      "流量分配可能变化",
      "商家需要补齐结构化数据"
    ],
    sourceName: "官方博客",
    sourceUrl: "https://example.com/article",
    publishedAt: "2026-07-07T08:00:00+08:00",
    category: "电商观察",
    needsReview: false
  }
};

export default function ProjectEditorPage() {
  return <Editor initialProject={demoProject} />;
}
