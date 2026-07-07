import type { CSSProperties } from "react";
import type { NewsTemplateProps } from "./types";

export function CoverTemplate({
  content,
  imageUrl,
  theme,
  size
}: NewsTemplateProps) {
  const rootStyle: CSSProperties = {
    width: size.width,
    height: size.height,
    boxSizing: "border-box",
    display: "grid",
    gridTemplateColumns: "1.18fr 0.82fr",
    gap: 28,
    padding: "34px 38px",
    overflow: "hidden",
    background: theme.paper,
    color: theme.ink,
    fontFamily: theme.bodyFont
  };

  const imageStyle: CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    filter: "saturate(0.92) contrast(1.04)"
  };

  return (
    <article
      aria-label={`${content.category}：${content.title}`}
      data-template="wechat-cover"
      role="img"
      style={rootStyle}
    >
      <section
        aria-label="新闻文字"
        style={{
          display: "grid",
          gridTemplateRows: "auto 1fr auto",
          minWidth: 0
        }}
      >
        <div
          style={{
            alignItems: "center",
            display: "flex",
            gap: 12,
            letterSpacing: 2,
            textTransform: "uppercase"
          }}
        >
          <span
            aria-hidden="true"
            style={{
              background: theme.accent,
              display: "inline-block",
              height: 10,
              width: 10
            }}
          />
          <span
            data-overflow-check="category"
            style={{
              color: theme.inkMuted,
              fontSize: 18,
              fontWeight: 700,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {content.category}
          </span>
        </div>

        <div style={{ alignSelf: "center", minWidth: 0 }}>
          <h1
            data-overflow-check="title"
            style={{
              fontFamily: theme.titleFont,
              fontSize: 48,
              fontWeight: 800,
              letterSpacing: "-0.05em",
              lineHeight: 1.04,
              margin: 0,
              maxHeight: 152,
              overflow: "hidden"
            }}
          >
            {content.title}
          </h1>
          <p
            data-overflow-check="summary"
            style={{
              color: theme.inkMuted,
              fontSize: 19,
              lineHeight: 1.45,
              margin: "18px 0 0",
              maxHeight: 56,
              overflow: "hidden"
            }}
          >
            {content.summary}
          </p>
        </div>

        <footer
          style={{
            borderTop: `1px solid ${theme.ink}`,
            display: "flex",
            fontSize: 16,
            justifyContent: "space-between",
            paddingTop: 14
          }}
        >
          <span data-overflow-check="sourceName">{content.sourceName}</span>
          <span>{new Date(content.publishedAt).toLocaleDateString("zh-CN")}</span>
        </footer>
      </section>

      <figure
        aria-label="新闻配图"
        style={{
          border: `1px solid ${theme.ink}`,
          margin: 0,
          minHeight: 0,
          overflow: "hidden"
        }}
      >
        <img alt="" src={imageUrl} style={imageStyle} />
      </figure>
    </article>
  );
}
