import type { TemplatePreset } from "../../templates/types";

type AssetPanelProps = {
  selectedPreset: TemplatePreset;
  onSelectPreset(preset: TemplatePreset): void;
  overflowFields: string[];
};

const presetButtons: Array<{ preset: TemplatePreset; label: string }> = [
  { preset: "wechat-cover", label: "公众号封面" },
  { preset: "wechat-secondary", label: "次封面" },
  { preset: "article-card", label: "正文卡片" }
];

export function AssetPanel({
  selectedPreset,
  onSelectPreset,
  overflowFields
}: AssetPanelProps) {
  return (
    <aside className="editor-panel editor-panel-right" aria-label="资产与样式">
      <div className="panel-kicker">样式</div>
      <div className="preset-list" role="group" aria-label="模板选择">
        {presetButtons.map((item) => (
          <button
            aria-pressed={selectedPreset === item.preset}
            className="preset-button"
            key={item.preset}
            onClick={() => onSelectPreset(item.preset)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="asset-box">
        <span className="asset-label">图片</span>
        <p>当前使用默认编辑部占位图。正式版接入上传与远程导入。</p>
      </div>

      {overflowFields.length > 0 ? (
        <div className="overflow-warning" role="status">
          溢出字段：{overflowFields.join("、")}
        </div>
      ) : (
        <div className="overflow-ok" role="status">
          文本未检测到溢出
        </div>
      )}
    </aside>
  );
}
