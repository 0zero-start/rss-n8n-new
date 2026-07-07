import { defaultTheme } from "../../templates/tokens";
import { templateRegistry } from "../../templates/registry";
import type { NewsContent } from "../../domain/news-content";
import type { TemplatePreset } from "../../templates/types";

type CanvasProps = {
  content: NewsContent;
  preset: TemplatePreset;
};

const previewImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800' viewBox='0 0 1200 800'%3E%3Crect width='1200' height='800' fill='%23171715'/%3E%3Cpath d='M120 610L480 190L690 470L820 330L1080 610Z' fill='%23ede8dd' fill-opacity='.92'/%3E%3Ccircle cx='910' cy='180' r='92' fill='%23ee4433'/%3E%3C/svg%3E";

export function Canvas({ content, preset }: CanvasProps) {
  const template = templateRegistry[preset];
  const Template = template.Component;
  const scale = Math.min(0.72, 760 / template.size.width, 760 / template.size.height);

  return (
    <section className="editor-canvas" aria-label="画布预览">
      <div className="canvas-shell">
        <div
          className="canvas-scale"
          style={{
            width: template.size.width * scale,
            height: template.size.height * scale
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top left"
            }}
          >
            <Template
              content={content}
              imageUrl={previewImage}
              size={template.size}
              theme={defaultTheme}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
