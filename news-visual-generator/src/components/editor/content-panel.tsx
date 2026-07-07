import type { NewsContent } from "../../domain/news-content";

type ContentPanelProps = {
  content: NewsContent;
  onChange(field: keyof NewsContent, value: string): void;
};

export function ContentPanel({ content, onChange }: ContentPanelProps) {
  return (
    <aside className="editor-panel editor-panel-left" aria-label="内容编辑">
      <div className="panel-kicker">内容</div>
      <label className="field">
        <span>标题</span>
        <input
          aria-label="标题"
          value={content.title}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className="field">
        <span>摘要</span>
        <textarea
          aria-label="摘要"
          value={content.summary}
          onChange={(event) => onChange("summary", event.target.value)}
        />
      </label>
      <label className="field">
        <span>分类</span>
        <input
          aria-label="分类"
          value={content.category}
          onChange={(event) => onChange("category", event.target.value)}
        />
      </label>
      <label className="field">
        <span>来源</span>
        <input
          aria-label="来源"
          value={content.sourceName}
          onChange={(event) => onChange("sourceName", event.target.value)}
        />
      </label>
    </aside>
  );
}
