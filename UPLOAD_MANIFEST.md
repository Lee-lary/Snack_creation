# 上传白名单

本清单只适用于 `github_public_archive/`。不得从原工作区执行 `git add .`，也不得将本清单解释为对原目录的递归授权。

精确逐文件白名单见 `UPLOAD_FILELIST.txt`。

## A. 可直接上传

### 根目录治理文件

- `.gitignore`
- `README.md`
- `LICENSE`
- `DATA_POLICY.md`
- `REPRODUCIBILITY.md`
- `THIRD_PARTY_NOTICES.md`
- `UPLOAD_MANIFEST.md`
- `EXCLUDED_FILES.md`
- `RISK_REPORT.md`
- `LARGE_FILES.md`
- `SKILL_MIGRATION.md`
- `UPLOAD_FILELIST.txt`

### 公开研究摘要

- `docs/consumer-insights.md`
- `docs/product-opportunity.md`
- `docs/project-retrospective.md`
- `docs/methodology/xhs-public-content.md`
- `docs/methodology/ecommerce-reviews.md`

这些文件为重新撰写的公开摘要，不是内部报告副本，不含真实评论正文、内部 PPT 或品牌视觉。

### 可复现分析

- `scripts/aggregate_social_signals.py`
- `scripts/classify_review_signals.py`
- `tests/test_analysis_scripts.py`
- `tests/test_skill_distribution.py`
- `examples/config.example.json`
- `examples/synthetic_social_notes.csv`
- `examples/synthetic_ecommerce_reviews.csv`
- `requirements/README.md`

示例记录为合成数据，不对应真实用户或真实商品。

## B. 通用 Codex Skills

- `skills/README.md`
- `skills/playwrightcli-ecommerce-crawler/**`
- `skills/playwrightcli-jingdong-save-comments/**`
- `skills/playwrightcli-taobao-save-comments/**`

三个 Skill 已完成路径参数化和最小字段改造，并随仓库采用 Apache License 2.0。外部依赖和平台访问仍受各自许可证与服务条款约束。

## C. 本地存在但不上传

- `**/__pycache__/**`
- `*.pyc`
- 运行测试产生的 `work/`
- 任何后续生成的日志、截图、CSV 中间结果

这些文件已由 `.gitignore` 排除。它们不属于上传白名单。

## D. 上传方式

获得“确认上传”后，只在 `github_public_archive/` 内使用明确文件列表暂存。建议分组生成白名单命令，不使用 `git add .`、`git add -A` 或从原工作区根目录递归暂存。

## E. 已确认的发布参数

1. 仓库、自有脚本、文档和三个公开 Skill 采用 Apache License 2.0；
2. 默认分支为 `main`；
3. 远程仓库为项目所有者指定的 `Snack_creation`。
