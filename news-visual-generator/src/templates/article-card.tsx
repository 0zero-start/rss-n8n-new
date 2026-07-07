import type { CSSProperties } from "react";
import type { NewsTemplateProps } from "./types";

export function ArticleCardTemplate({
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
    gridTemplateRows: "520px 1fr",
    overflow: "hidden",
    background: theme.paper,
    color: theme.ink,
    fontFamily: theme.bodyFont
  };

  return (
    <article
      aria-label={`${content.category}：${content.title}`}
      data-template="article-card"
      role="img"
      style={rootStyle}
    >
      <figure
        aria-label="新闻配图"
        style={{
          borderBottom: `2px solid ${theme.ink}`,
          margin: 0,
          overflow: "hidden",
          position: "relative"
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
        aria-label="新闻结构"
        style={{
          display: "grid",
          gridTemplateRows: "auto auto 1fr auto",
          padding: "64px 78px 72px"
        }}
      >
        <header
          style={{
            alignItems: "center",
            display: "flex",
            gap: 18,
            marginBottom: 32
          }}
        >
          <span
            aria-hidden="true"
            style={{
              background: theme.accent,
              display: "inline-block",
              height: 18,
              width: 18
            }}
          />
          <span
            data-overflow-check="category"
            style={{
              color: theme.inkMuted,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: 3,
              overflow: "hidden",
              textTransform: "uppercase",
              whiteSpace: "nowrap"
            }}
          >
            {content.category}
          </span>
        </header>

        <h1
          data-overflow-check="title"
          style={{
            fontFamily: theme.titleFont,
            fontSize: 86,
            fontWeight: 900,
            letterSpacing: "-0.065em",
            lineHeight: 1.02,
            margin: 0,
            maxHeight: 270,
            overflow: "hidden"
          }}
        >
          {content.title}
        </h1>

        <div style={{ marginTop: 42 }}>
          <p
            data-overflow-check="summary"
            style={{
              color: theme.inkMuted,
              fontSize: 31,
              lineHeight: 1.42,
              margin: 0,
              maxHeight: 132,
              overflow: "hidden"
            }}
          >
            {content.summary}
          </p>

          <ol
            aria-label="三个要点"
            style={{
              display: "grid",
              gap: 20,
              listStyle: "none",
              margin: "46px 0 0",
              padding: 0
            }}
          >
            {content.points.map((point, index) => (
              <li
                data-overflow-check={`point-${index + 1}`}
                key={point}
                style={{
                  borderTop: `1px solid ${theme.paperMuted}`,
                  display: "grid",
                  fontSize: 26,
                  gridTemplateColumns: "56px 1fr",
                  lineHeight: 1.35,
                  maxHeight: 74,
                  overflow: "hidden",
                  paddingTop: 20
                }}
              >
                <span style={{ color: theme.accent, fontWeight: 900 }}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ol>
        </div>

        <footer
          style={{
            alignItems: "end",
            borderTop: `2px solid ${theme.ink}`,
            display: "flex",
            fontSize: 22,
            justifyContent: "space-between",
            paddingTop: 24
          }}
        >
          <span data-overflow-check="sourceName">{content.sourceName}</span>
          <span>{new Date(content.publishedAt).toLocaleDateString("zh-CN")}</span>
        </footer>
      </section>
    </article>
  );
}
