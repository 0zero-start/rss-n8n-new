type TopBarProps = {
  canExport: boolean;
};

export function TopBar({ canExport }: TopBarProps) {
  return (
    <header className="editor-topbar">
      <div>
        <div className="panel-kicker">今日信号</div>
        <h1>新闻视觉资产生成器</h1>
      </div>
      <div className="topbar-actions">
        <button type="button">提交审核</button>
        <button disabled={!canExport} type="button">
          正式导出
        </button>
      </div>
    </header>
  );
}
