import type { CSSProperties } from "react";
import type { NewsTemplateProps } from "./types";

export function SecondaryCoverTemplate({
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
    gridTemplateRows: "220px 1fr",
    overflow: "hidden",
    background: theme.paper,
    border: `1px solid ${theme.ink}`,
    color: theme.ink,
    fontFamily: theme.bodyFont
  };

  return (
    <article
      aria-label={`${content.category}：${content.title}`}
      data-template="wechat-secondary"
      role="img"
      style={rootStyle}
    >
      <figure
        aria-label="新闻配图"
        style={{
          borderBottom: `1px solid ${theme.ink}`,
          margin: 0,
          overflow: "hidden"
        }}
      >
        <img
          alt=""
          src={imageUrl}
          style={{
            display: "block",
            height: "100%",
            objectFit: "cover",
            width: "100%"
          }}
        />
      </figure>

      <section
        aria-label="新闻文字"
        style={{
          display: "grid",
          gridTemplateRows: "auto 1fr auto",
          padding: 26
        }}
      >
        <div
          data-overflow-check="category"
          style={{
            color: theme.accent,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: 2,
            overflow: "hidden",
            textTransform: "uppercase",
            whiteSpace: "nowrap"
          }}
        >
          {content.category}
        </div>

        <h2
          data-overflow-check="title"
          style={{
            alignSelf: "center",
            fontFamily: theme.titleFont,
            fontSize: 38,
            fontWeight: 800,
            letterSpacing: "-0.055em",
            lineHeight: 1.04,
            margin: 0,
            maxHeight: 120,
            overflow: "hidden"
          }}
        >
          {content.title}
        </h2>

        <p
          data-overflow-check="summary"
          style={{
            color: theme.inkMuted,
            fontSize: 15,
            lineHeight: 1.35,
            margin: 0,
            maxHeight: 42,
            overflow: "hidden"
          }}
        >
          {content.summary}
        </p>
      </section>
    </article>
  );
}
