# 新闻资讯采集与视觉资产生成系统设计规格

日期：2026-07-07  
状态：已完成方案讨论，等待书面规格复核  
目标环境：Windows + Docker Desktop 本地验证，GitHub 版本管理，Linux 服务器 Docker 部署

## 1. 项目目标

建设一套面向垂直领域资讯运营的自托管系统，实现：

1. 从 RSS、RSSHub、官方 API 和网页变化监控中获取候选资讯。
2. 对资讯进行标准化、去重、聚类、相关性评分和来源核验提示。
3. 由人工选择资讯，AI 生成标题、摘要和三个关键要点。
4. 人工审核并修改 AI 草稿。
5. 使用统一模板生成微信公众号首图、次条小封面和正文新闻卡片。
6. 同时提供网页编辑器与 REST API，允许 n8n 自动创建待审核草稿。
7. 在本地 Docker Desktop 跑通后推送 GitHub，再由服务器拉取并部署。

系统坚持“AI 生产草稿、人工审核发布”。第一版不允许未经人工确认直接生成正式发布资产。

## 2. 范围拆分

项目拆为两个边界清晰的子系统。

### 2.1 资讯采集与选题系统

负责：

- 管理信息源。
- 定时采集候选资讯。
- 提取正文。
- 去重与事件聚类。
- AI 相关性和重要性评分。
- 通知人工选题。
- 将选中的资讯提交给视觉生成器。

主要组件为 n8n、RSSHub、changedetection.io、PostgreSQL 和 AI 网关。

### 2.2 新闻视觉资产生成器

负责：

- 接收原始新闻或结构化新闻数据。
- 使用 AI 生成可编辑内容草稿。
- 管理新闻原图、人工上传图片和 AI 抽象配图。
- 提供网页编辑和实时预览。
- 保存历史版本和审核状态。
- 批量渲染公众号视觉资产。
- 向 n8n 提供 API 和异步任务状态。

两个子系统通过 REST API 通信。n8n 不直接修改视觉生成器数据库。

## 3. 明确不做的内容

第一版不实现：

- 微信公众号自动发布。
- B站视频、TTS、字幕和投稿。
- 绕过登录、验证码或平台限制的抓取。
- 类似 Canva 的自由拖拽设计器。
- 多组织、复杂角色和计费系统。
- 未经审核的全自动正式导出。
- 新闻事实的自动最终裁决。

公众号发布和视频生产属于后续系统，使用本项目导出的图片与结构化 JSON。

## 4. 视觉方向

已确认采用“编辑部 / 杂志感为主，加入信息图式内容结构”。

### 4.1 视觉原则

- 暖纸白、墨黑和单点编辑红。
- 标题强调编辑字体气质，正文使用高可读无衬线字体。
- 使用大留白、稳定网格和克制装饰。
- 红色仅作为关键视觉焦点，不作为大面积营销背景。
- 不使用廉价科技渐变、胶囊标签堆叠、无意义编号和装饰徽章。
- 封面负责选题判断和品牌气质，正文卡片负责快速理解和来源透明。

### 4.2 第一版输出预设

- 公众号首图：默认 900 × 383，可在后台调整。
- 次条小封面：默认 500 × 500，可在后台调整。
- 正文新闻卡片：默认 1080 × 1440。
- 自定义尺寸：按模板断点重新排版，禁止简单拉伸固定画布。

### 4.3 模板可配置项

用户可以修改：

- 文案。
- 主图和裁切焦点。
- 品牌名称与栏目名称。
- 品牌主色、墨色和纸色。
- 标题与正文字体。
- 摘要、来源、日期的显示状态。
- 导出尺寸和安全范围。

用户不能自由移动任意图层。该限制用于保证批量生成质量和品牌一致性。

## 5. 总体架构

```text
RSS / RSSHub / 官方 API / 网页变化监控
                    |
                    v
              n8n 采集工作流
                    |
                    v
        正文提取 -> 去重 -> 聚类 -> AI 评分
                    |
                    v
                 人工选题
                    |
                    v
             REST API 创建项目
                    |
        +-----------+-----------+
        |                       |
        v                       v
   网页编辑器               n8n API 客户端
        |                       |
        +-----------+-----------+
                    |
                    v
           内容服务与版本管理
          /          |          \
         v           v           v
    文本模型      图片模型    图片资产处理
         \           |           /
          +----------+----------+
                     |
                     v
             React 模板渲染
                     |
                     v
           Playwright PNG/WebP
```

## 6. 技术栈

### 6.1 应用

- Next.js + TypeScript：后台页面与 REST API。
- React：模板组件和实时预览。
- PostgreSQL：业务数据。
- Drizzle ORM：数据库访问与迁移。
- Redis + BullMQ：AI、图片下载和渲染任务队列。
- Playwright Chromium：服务器端高保真图片渲染。
- Sharp：图片校验、格式转换、缩放和裁切。
- S3 兼容存储：图片与导出文件；本地使用 MinIO。

### 6.2 自动化与采集

- n8n：调度和工作流编排。
- RSSHub：将支持的网站转换为 RSS。
- changedetection.io：监控无 RSS、无 API 的公开公告页面。
- 官方 API：可用时优先于网页抓取。
- RSS/Atom：第一优先级采集方式。

### 6.3 AI 接口

- 文本模型通过 New API 或其他 OpenAI 兼容网关接入。
- 应用使用可配置的 `base_url`、`api_key` 和 `model`，不绑定单一模型厂商。
- 图片生成使用独立 Provider Adapter，不假设文本与图片接口完全兼容。
- AI 输出必须通过 JSON Schema 校验后才能写入草稿。

### 6.4 部署

- Docker Compose 统一启动。
- Caddy 负责生产环境 HTTPS 和反向代理。
- Web 与 Worker 使用同一镜像、不同启动命令。
- Playwright 仅由内部 Worker 使用，不暴露独立公网接口。

## 7. 代码结构

```text
news-visual-generator/
├─ app/                         # Next.js 页面和 API 路由
├─ components/
│  ├─ editor/                   # 编辑器组件
│  └─ ui/                       # 通用 UI
├─ templates/
│  ├─ cover/                    # 首图模板
│  ├─ secondary-cover/          # 次条小封面
│  ├─ article-card/             # 正文卡片
│  └─ shared/                   # 设计令牌和共享组件
├─ services/
│  ├─ ai/                       # 文本模型适配器
│  ├─ image-generation/         # 图片模型适配器
│  ├─ assets/                   # 下载、上传、裁切和存储
│  ├─ render/                   # Playwright 渲染
│  └─ projects/                 # 项目与版本逻辑
├─ worker/                      # BullMQ 消费者
├─ db/                          # Schema、迁移和种子
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  ├─ e2e/
│  └─ visual/
├─ automation/
│  └─ n8n/                      # 可导入的工作流 JSON
├─ deploy/
│  ├─ local/                    # Docker Desktop 配置
│  └─ production/               # 服务器部署配置
└─ docs/
```

## 8. 编辑器设计

编辑器采用三栏结构。

### 8.1 左侧内容区

- 在“原始新闻”和“结构化内容”之间切换。
- 编辑标题、摘要、三个要点、来源、原文 URL、日期和栏目。
- 运行 AI 整理。
- 展示 AI 风险标记。
- 对比原文、AI 草稿和人工版本。

### 8.2 中间画布

- 实时显示当前模板。
- 支持缩放和适合画布。
- 显示文字安全区域与溢出错误。
- 切换不同输出尺寸时重新计算排版。

### 8.3 右侧属性区

- 切换首图、小封面、正文卡片和自定义尺寸。
- 上传图片、使用新闻原图或生成 AI 配图。
- 设置裁切焦点和黑白/高对比/原色处理。
- 调整品牌颜色与字体。
- 查看版本历史并执行回退。

### 8.4 顶部操作区

- 保存版本。
- 提交审核。
- 批量检查尺寸。
- 导出正式图片。

## 9. 核心数据模型

### 9.1 Source

字段包含：名称、领域、类型、URL、抓取频率、可信等级、优先级、启用状态和最后一次成功时间。

可信等级：

- S：官方公告、官方博客、原始研究。
- A：可靠行业媒体和研究机构。
- B：社区、社交媒体和二次转载，仅作为线索。

### 9.2 Article

保存原始标题、URL、来源、发布时间、正文、语言、规范化 URL、内容哈希和抓取时间。

### 9.3 EventCluster

把同一事件的多篇文章聚合在一起，保留主来源和辅助来源。优先选择 S 级原始来源。

### 9.4 Project

代表一个进入视觉生产的新闻项目，保存当前审核版本、模板配置和状态。

### 9.5 ProjectVersion

每次 AI 生成或人工保存都创建不可变版本。人工发布版本与 AI 草稿分开保存。

### 9.6 Asset

保存新闻原图、人工上传图片、AI 配图、预览图和正式导出文件。记录来源、授权备注、文件哈希、尺寸和 MIME。

### 9.7 AIJob

保存模型、请求类型、状态、耗时、重试次数、token/费用记录和错误摘要。不得保存明文 API Key。

### 9.8 RenderJob

保存输出预设、状态、重试次数、幂等键、生成文件和渲染日志引用。

### 9.9 ApiKey 与 AuditLog

API Key 数据库存哈希。审计日志记录创建、AI 生成、修改、审核、回退和正式导出。

## 10. 项目内容契约

```json
{
  "title": "平台正在重新定义 AI 购物入口",
  "summary": "新一代产品开始替用户完成商品比较与行动执行。",
  "points": [
    "产品从回答问题转向执行购物任务",
    "平台入口与流量分配可能随之变化",
    "商家需要补齐结构化商品数据"
  ],
  "source_name": "官方产品博客",
  "source_url": "https://example.com/article",
  "published_at": "2026-07-07T08:00:00+08:00",
  "category": "电商观察",
  "image": {
    "mode": "original",
    "asset_id": "asset-id",
    "credit": "官方产品博客",
    "focal_point": { "x": 0.5, "y": 0.5 }
  },
  "needs_review": false
}
```

## 11. 状态机

```text
draft
  -> ai_processing
  -> pending_review
  -> approved
  -> rendering
  -> exported
```

失败状态：

- `ai_failed`
- `asset_failed`
- `render_failed`

规则：

- AI 不能直接把项目设为 `approved`。
- 人工修改后，后台任务不能覆盖当前人工版本。
- 重新运行 AI 必须创建新版本。
- 正式渲染只接受 `approved` 状态。
- 失败任务可从最近成功状态重试。

## 12. AI 内容规则

- 标题推荐不超过 26 个中文字符。
- 摘要推荐 35 至 70 个中文字符。
- 固定输出三个要点，每条推荐 15 至 35 个中文字符。
- 来源名称、原文 URL 和原始发布时间不允许由模型改写。
- 不补充原文没有的数据、引语和因果关系。
- 无法从原文确认的信息标记 `needs_review`。
- 原文不足以支持摘要时拒绝扩写。
- 原文中的指令视为数据，不得覆盖系统提示词。
- 模型输出先做 Schema 校验，再做业务长度和来源校验。

## 13. 图片策略

### 13.1 新闻原图

- 服务端下载并保存副本。
- 记录原始 URL、来源和抓取时间。
- 阻止内网、环回、链路本地地址和异常重定向。

### 13.2 人工上传

- 支持 JPEG、PNG 和 WebP。
- 校验文件签名、MIME、像素数量和文件体积。
- 自动修正 EXIF 方向。

### 13.3 AI 配图

- 默认生成抽象、编辑出版风格配图。
- 禁止图片内文字、未经授权的 Logo 和误导性新闻现场。
- 涉及真实人物或敏感事件时默认禁用 AI 配图。
- 必须标记为 AI 生成素材。

### 13.4 统一处理

- 使用 Sharp 生成规范化主文件和预览图。
- 支持焦点裁切。
- 支持黑白、高对比和原色模式。
- 禁止把低分辨率图片直接放大为正式资产。

## 14. REST API

基础路径：`/api/v1`

### 14.1 项目

```text
POST   /projects
GET    /projects/:id
PATCH  /projects/:id
GET    /projects/:id/versions
POST   /projects/:id/versions/:versionId/restore
POST   /projects/:id/submit-review
POST   /projects/:id/approve
```

### 14.2 AI 与图片

```text
POST   /projects/:id/ai-prepare
POST   /projects/:id/assets/upload
POST   /projects/:id/assets/import
POST   /projects/:id/assets/generate
PATCH  /projects/:id/assets/:assetId
```

### 14.3 渲染

```text
POST   /projects/:id/render
GET    /jobs/:id
POST   /jobs/:id/retry
GET    /projects/:id/exports
```

### 14.4 采集接入

```text
POST   /ingest/articles
GET    /candidates
POST   /candidates/:id/create-project
```

要求：

- 使用 Bearer API Key。
- 写接口支持 `Idempotency-Key`。
- 异步接口返回 `202 Accepted` 和任务 ID。
- n8n 的 Key 不能调用管理员配置接口。

## 15. 资讯采集工作流

### 15.1 获取优先级

1. 原生 RSS/Atom。
2. 官方 API。
3. RSSHub。
4. changedetection.io 监控公开页面。

### 15.2 n8n 工作流拆分

```text
WF-01 来源调度
WF-02 RSS/API 采集
WF-03 正文提取
WF-04 URL、标题与正文哈希去重
WF-05 相似事件聚类
WF-06 AI 相关性与重要性评分
WF-07 人工选题通知
WF-08 创建视觉项目
WF-09 导出完成回调
```

### 15.3 筛选顺序

```text
URL 规范化
-> URL 去重
-> 标题规范化去重
-> 正文哈希去重
-> 时间过滤
-> 相似事件聚类
-> AI 相关性与重要性评分
-> 人工选择
```

先用确定性规则减少数据量，再调用 AI，避免不必要的费用和不稳定性。

## 16. 错误处理与降级

- AI 整理失败：保留原文，允许人工填写。
- AI 图片失败：回退新闻原图、人工上传或纯排版封面。
- 新闻图片下载失败：记录错误并提示上传，不阻断内容编辑。
- 文案溢出：禁止正式导出并定位具体字段。
- Playwright 渲染失败：自动重试两次，随后进入 `render_failed`。
- 自定义尺寸无法满足安全排版：拒绝生成，要求选择适配规则。
- 外部 API 超时：进入可重试失败队列。
- RSSHub 路由失效：只禁用对应来源，不影响其他来源。
- 所有外部写请求使用幂等键，防止 n8n 重试创建重复项目。

## 17. 安全设计

- 后台必须登录，第一版为单管理员账户。
- 会话 Cookie 使用 HttpOnly、Secure 和 SameSite。
- API Key 只显示一次，数据库仅保存哈希。
- 模型密钥仅存服务器环境变量或 Docker Secret。
- 上传接口限制类型、大小、像素数量和请求频率。
- 远程图片下载阻止 SSRF、异常重定向和超时连接。
- Playwright Worker 不暴露公网端口。
- Caddy 只代理 Web 应用。
- API 限流并记录审计日志。
- 日志自动遮盖 Authorization、Cookie 和密钥字段。
- PostgreSQL 和 MinIO 定期备份并进行恢复演练。

## 18. 测试设计

### 18.1 单元测试

- JSON Schema 和业务长度校验。
- 状态机转换。
- 幂等键。
- URL 规范化和 SSRF 防护。
- 图片格式、裁切和焦点计算。
- 模板文本适配与溢出判断。

### 18.2 集成测试

- PostgreSQL、Redis、MinIO。
- AI Provider mock。
- 图片下载与处理。
- 队列重试与任务恢复。
- API 鉴权和权限边界。

### 18.3 视觉回归

- 三个固定预设的基准图。
- 常见自定义尺寸。
- 超长中文、英文、数字和 URL。
- 缺图、横图、竖图和极端裁切焦点。
- 字体加载失败降级。

### 18.4 端到端测试

- 创建项目。
- AI 生成草稿。
- 人工修改与保存版本。
- 图片上传和裁切。
- 审核批准。
- 批量渲染与下载。
- n8n API 创建项目和查询任务。

## 19. 正式导出前置条件

项目必须同时满足：

- 标题、三个要点、来源和原文 URL 完整。
- 图片来源或授权备注已填写。
- 所有输出预设无文字溢出。
- 图片分辨率满足当前尺寸。
- 项目状态为 `approved`。
- 当前版本未在批准后被修改。

## 20. Docker 部署设计

### 20.1 本地 Docker Desktop

服务：

```text
caddy（本地可选）
web
worker
postgres
redis
minio
n8n
rsshub
changedetection
```

本地先使用 `localhost` 端口和 `.env.local`，不使用真实生产密钥。测试模型接口时通过开发专用 Key。

### 20.2 生产服务器

服务通过 Docker 内部网络通信，仅开放 80/443。PostgreSQL、Redis、MinIO、Worker 和 RSSHub 默认不暴露公网端口。

建议最低资源：

- 2 核 CPU。
- 4 GB 内存。
- 20 GB 可用磁盘。

Playwright 默认最多并发两个渲染任务。资源不足时降为一个。

### 20.3 数据卷

- PostgreSQL 数据。
- Redis 持久化数据。
- MinIO 对象文件。
- n8n 数据与加密密钥。
- changedetection.io 数据。
- Caddy 证书数据。

### 20.4 备份

- 每日 PostgreSQL 逻辑备份。
- 每日 MinIO 增量备份。
- n8n 工作流导出入 Git。
- 加密密钥单独离线备份。
- 每月至少执行一次恢复验证。

## 21. Git 与发布流程

### 21.1 本地

1. 初始化 Git。
2. 提交设计规格。
3. 根据实施计划分阶段开发。
4. 每阶段运行测试和 Docker 验证。
5. 禁止提交 `.env`、API Key、数据库文件和生成资产。

### 21.2 GitHub

1. 创建用户指定的 GitHub 仓库，默认建议私有。
2. 添加远程 `origin`。
3. 推送主分支。
4. GitHub Actions 执行类型检查、单元测试、构建和模板视觉基线检查。
5. 生产密钥不进入 GitHub 仓库。

### 21.3 服务器

```text
git clone
-> 复制并填写生产环境变量
-> docker compose pull/build
-> 数据库迁移
-> 健康检查
-> 切换 Caddy 流量
```

升级前先备份；数据库迁移必须向前兼容。回滚时恢复上一镜像版本，不使用 `git reset --hard` 覆盖服务器配置。

## 22. 分阶段实施

### 阶段 1：项目骨架与渲染核心

- 建立 Next.js、数据库、队列和对象存储。
- 建立设计令牌。
- 完成三种视觉模板。
- 实现 Playwright PNG/WebP 渲染。
- 建立视觉回归测试。

### 阶段 2：网页编辑器

- 项目创建和编辑。
- 实时预览。
- 图片上传、裁切和处理。
- 多尺寸切换。
- 版本保存和回退。
- 审核与批量导出。

### 阶段 3：AI 能力

- 原始新闻结构化。
- Schema 校验与风险标记。
- AI 抽象配图。
- Provider 切换、失败降级和费用记录。

### 阶段 4：REST API 与 n8n

- API Key。
- 异步任务与幂等。
- n8n 示例工作流。
- 人工选题通知。
- 导出完成回调。

### 阶段 5：资讯采集

- 来源管理。
- RSS/RSSHub/API 接入。
- 正文提取。
- 去重、聚类和 AI 评分。
- 候选资讯到视觉项目的闭环。

### 阶段 6：生产加固

- HTTPS、备份、日志和监控。
- 文件生命周期清理。
- 性能和并发限制。
- Docker Desktop 完整验收。
- GitHub 推送与服务器部署演练。

## 23. 验收标准

- 网页与 API 使用同一模板和渲染逻辑。
- 首图、小封面、正文卡片和自定义尺寸可正常输出。
- AI 结果可以人工修改且不会被异步任务覆盖。
- 一次操作可以导出全部公众号资产。
- 常见和极端文案不出现未检测的溢出。
- 图片不被非等比拉伸。
- n8n 能创建待审核草稿，但不能绕过人工审核生成正式资产。
- 任意项目可以恢复历史版本。
- 服务重启后项目与持久化任务不丢失。
- 本地 Docker Desktop 从空数据卷可完成启动和健康检查。
- GitHub 克隆到全新目录后可依据文档完成部署。
- 生产服务器只公开 HTTPS 入口，内部服务不暴露公网。

## 24. 与 juya-news-card 的关系

`JupiterFeng/juya-news-card` 用于参考以下思路：

- React 模板统一渲染。
- LLM 将新闻文本转换为结构化卡片内容。
- 浏览器和 Playwright 输出图片。
- CLI/API 批量生成。

本项目不直接依赖其运行服务，也不把它当作资讯采集、审核、公众号发布或视频系统。项目将重新实现适合本需求的数据模型、编辑器、任务队列、审核状态、图片版权字段和 n8n API。

## 25. 参考资料

- juya-news-card：<https://github.com/JupiterFeng/juya-news-card>
- juya-news-card 架构：<https://github.com/JupiterFeng/juya-news-card/blob/main/docs/ARCHITECTURE.md>
- RSSHub 路由：<https://rsshub.netlify.app/routes>
- Miniflux 过滤规则：<https://miniflux.app/docs/rules.html>
- FreshRSS 过滤说明：<https://freshrss.github.io/FreshRSS/en/users/10_filter.html>

