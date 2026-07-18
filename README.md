# Snack Creation Research Archive

这是一个经过脱敏和精简的零食创新研究案例归档。项目以“中国消费者需求 × 本土文化 × 地方风味”为主线，展示如何从宏观趋势、公开社媒样本和电商评论中推导产品机会，并将机会转译为可测试的产品概念。

本仓库不是原工作区镜像，不包含企业内部材料、完整汇报文件、品牌视觉资产、真实用户评论、账号状态或第三方源码。

## 项目解决的问题

研究围绕一个方法问题展开：如何避免只给成熟零食更换包装，而是从消费者的心理矛盾和真实场景出发，找到既有文化出处、又符合现代口味与负担预期的创新方向。

案例最终形成两类互补的风味假设：

- 浓郁乳香方向：地方奶食带来文化识别和味觉记忆，但需要控制甜腻。
- 酸甜清爽方向：地方果味带来新鲜感和地域识别，但需要降低陌生感并保持干净尾调。

这些是由洞察推导出的产品机会，不是已经完成市场验证或商业化承诺的成品结论。

## 洞察与产品推导

证据链分为四层：

1. **宏观趋势**：健康化逐渐成为尝鲜门槛；新风味需要明确感官记忆；文化出处提升限定产品的意义。
2. **社媒信号**：民族美食、地方特产和具体食材在公开样本中具有可见讨论热度，但内部热度分不是平台官方指数。
3. **电商评论**：消费者同时表达尝新、便携、礼赠和口味边界需求；物流破损只用于包装改进，不被包装成风味机会。
4. **机会转译**：低甜是底线，新风味是入口，地方食材提供真实性，系列化叙事提供长期延展空间。

详见：

- [消费者洞察摘要](docs/consumer-insights.md)
- [产品机会与概念边界](docs/product-opportunity.md)
- [小红书公开样本方法](docs/methodology/xhs-public-content.md)
- [电商评论方法](docs/methodology/ecommerce-reviews.md)

## 数据采集与分析方法

原项目使用 MediaCrawler、Playwright CLI 和可见的已登录浏览器会话采集公开页面中的有限样本。公开归档不提供任何登录状态、Cookie、Token、签名参数、真实评论正文或用户标识。

仓库仅提供：

- 字段说明和统计口径；
- 可参数化的聚合与分类脚本；
- 不对应真实用户的合成小样；
- 平台条款、隐私和研究限制说明。

运行示例：

```powershell
python scripts/aggregate_social_signals.py `
  --input examples/synthetic_social_notes.csv `
  --output work/social_topic_summary.csv

python scripts/classify_review_signals.py `
  --input examples/synthetic_ecommerce_reviews.csv `
  --output work/ecommerce_theme_summary.csv
```

脚本仅依赖 Python 3.11+ 标准库。输出目录 `work/` 默认不会进入 Git。

## 研究限制

- 公开搜索样本不等于平台总体，更不等于全国市场规模。
- 搜索结果会受关键词、时间、排序算法和账号环境影响。
- 评论主题采用可复核的规则匹配，一条评论可命中多个主题，因此比例不能相加为 100%。
- 互动量反映内容可见度，不直接等于购买意愿。
- 产品概念仍需配方、感官、法规、文化共创、供应链和商业测试。

## 未公开内容

以下内容只保留在本地原工作区：

- 小红书、电商平台的原始笔记、评论和用户字段；
- 浏览器 Profile、登录二维码、Cookie、Storage State、HAR、缓存和调试截图；
- 企业内部活动说明、完整 PPT、内部标识和未授权品牌素材；
- 第三方文章全文、下载图片、MediaCrawler/OpenCLI 源码及其本地依赖；
- 本机绝对路径、日志、缓存、重复渲染产物和临时文件。

完整边界见 [数据政策](DATA_POLICY.md)、[排除清单](EXCLUDED_FILES.md) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。

## AI 使用与人工审核

AI 用于资料整理、搜索策略、文本分类规则、可视化草图、概念发散和文档结构化。所有对外结论必须由人类复核原始来源、统计口径、文化表达、食品法规和品牌合规。AI 输出不替代消费者测试、法律审查、营养声称验证或商业决策。

## 目录

```text
.
├─ docs/                    公开研究摘要与方法
├─ examples/                合成数据和配置示例
├─ requirements/            运行环境说明
├─ scripts/                 脱敏、参数化的分析脚本
├─ skills/                  Apache-2.0 通用 Codex Skill 分发副本
├─ DATA_POLICY.md
├─ REPRODUCIBILITY.md
├─ THIRD_PARTY_NOTICES.md
├─ UPLOAD_MANIFEST.md
└─ EXCLUDED_FILES.md
```

## 许可证

本仓库中的自有文档、脚本和通用 Codex Skills 采用 [Apache License 2.0](LICENSE)。

第三方项目、平台内容、品牌名称和商标继续适用各自权利与许可证；Apache-2.0 不会重新授权第三方材料。
