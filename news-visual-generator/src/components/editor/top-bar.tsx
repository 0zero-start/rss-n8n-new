type TopBarProps = {
  canExport: boolean;
  onApprove(): void;
  onSubmitReview(): void;
};

export function TopBar({
  canExport,
  onApprove,
  onSubmitReview
}: TopBarProps) {
  return (
    <header className="editor-topbar">
      <div>
        <div className="panel-kicker">今日信号</div>
        <h1>新闻视觉资产生成器</h1>
      </div>
      <div className="topbar-actions">
        <button onClick={onSubmitReview} type="button">
          提交审核
        </button>
        <button onClick={onApprove} type="button">
          人工批准
        </button>
        <button aria-label="正式导出" disabled={!canExport} type="button">
          正式导出
        </button>
      </div>
    </header>
  );
}
