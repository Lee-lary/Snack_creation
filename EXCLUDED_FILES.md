# 排除清单

以下清单按原工作区路径分类。除非经过新的逐文件审查和权利确认，否则全部排除。

## 1. 登录状态与浏览器数据

明确排除：

- `.jd-chrome-profile/`
- `.taobao-chrome-profile/`
- `.tmall-browser-profile/`
- `.tmall-chrome-profile/`
- `MediaCrawler_chrome_profile_xhs/`
- `MediaCrawler_chrome_profile_xhs_9223/`
- `.playwright/`
- `.playwright-cli/`

六套主要浏览器 Profile 合计约 1.27GB，包含 Cookie、Login Data、History、会话、缓存和浏览器组件。禁止上传、压缩共享或复制到用户级 Skill。

## 2. 原始和逐条用户内容

明确排除：

- `crawler_outputs/**/raw/`
- `crawler_outputs/**/*.jsonl`
- `crawler_outputs/**/*comments*.csv`
- `crawler_outputs/**/*notes*.csv`
- `MediaCrawler_小红书爬虫资料归档/02_原始采集输出/`
- `MediaCrawler_小红书爬虫资料归档/03_脱敏汇总与报告/**/*raw_sanitized.csv`

即使文件名包含“sanitized/脱敏”，逐条笔记或评论仍可能包含正文、内容 ID、链接、精确时间或可关联字段。公开归档只保留聚合方法和合成样本。

## 3. 企业内部与品牌材料

明确排除：

- `现行方案/Group 5.pptx`
- `现行方案/*.pptx`
- `现行方案/*.inspect.ndjson`
- `现行方案/*Q&A*`
- `现行方案/*终版详细方案*`
- `活动详细说明/`
- `work/presentations/`
- 根目录所有亿滋、奥利奥、零食创造营完整方案、HTML 汇报和内部行动文件
- `China_for_China*.png`

原因：企业保密、未公开产品信息、品牌标识、内部评审内容、价格/渠道/供应链假设和未授权视觉资产。

## 4. 第三方源码与依赖

明确排除：

- `MediaCrawler-main/`
- `OpenCLI-main/`
- 其 `.venv*`、`.uv-cache/`、`node_modules/`、构建产物和字体

MediaCrawler 使用非商业学习许可证；OpenCLI 为 Apache-2.0 第三方项目。公开归档只链接并声明上游，不复制整个项目。

## 5. 第三方文章与图片

明确排除：

- `wechat_article_exporter/`
- 下载的文章全文、报告 PDF、网页快照和第三方图片
- PPT 提取图片、品牌 Logo、包装素材和来源不明字体

文章公开可读不等于可以全文镜像再发布。公开文档只保留事实性摘要和原始来源链接。

## 6. 本地脚本与诊断产物

现状不直接上传：

- `scripts/`
- `tools/`
- `crawler_outputs/**/supporting_scripts/`
- 运行日志、网络响应、失败快照、调试截图和本机路径配置

原因：固定绝对路径、项目关键词、登录会话依赖、平台内部接口、隐私字段和不可复现依赖。公开归档已另写参数化、最小化分析脚本。

## 7. 缓存、大文件和重复产物

明确排除：

- `__pycache__/`、`*.pyc`
- `.uv-cache/`、`.venv*/`、`node_modules/`
- 浏览器 Cache、Safe Browsing、模型、CRX 和扩展
- 所有重复 PPT、渲染 PNG、日志和临时文件

## 8. 权利或保密状态不明确

默认排除，等待所有者决定：

- 原工作区 `.codex/skills/playwright-cli/` 的公开再分发；
- 所有含品牌策略或公司内部引用的 Markdown；
- 阶段公开资料库中的长摘录和付费报告摘要；
- 来源不明的图片、字体、模板和产品渲染图；
- 任何未取得地方文化共创或权利确认的文化视觉表达。
