# 复现说明

## 环境

- Windows、macOS 或 Linux
- Python 3.11+
- 分析脚本仅使用 Python 标准库

## 快速复现

在仓库根目录运行：

```powershell
New-Item -ItemType Directory -Force work | Out-Null

python scripts/aggregate_social_signals.py `
  --input examples/synthetic_social_notes.csv `
  --output work/social_topic_summary.csv

python scripts/classify_review_signals.py `
  --input examples/synthetic_ecommerce_reviews.csv `
  --output work/ecommerce_theme_summary.csv
```

预期结果：

- `social_topic_summary.csv`：按主题汇总样本量、点赞、收藏、评论、分享、总互动和内部热度分。
- `ecommerce_theme_summary.csv`：按主题汇总命中评论数、占比和正负向分布。

## 使用自有数据

不要将真实用户数据复制到本仓库。可在仓库外准备同字段 CSV，并将输入路径传给脚本。

社媒输入字段：

```text
record_id,topic,likes,collects,comments,shares
```

电商输入字段：

```text
review_id,platform,rating,comment_text
```

脚本会在内存中处理文本并只输出聚合结果。真实文本输入和任何中间文件都应留在 Git 排除目录中。

## 可比性要求

- 同一批次使用相同关键词、时间窗口、排序方式和互动权重。
- 记录失败关键词、缺失字段和采集受限情况。
- 规则或词典变化后重新计算全部对比主题，避免新旧口径混用。
- 内部热度分只用于样本内排序，不与平台官方指数等同。

## 无法由公开仓库复现的部分

出于隐私、平台条款、版权和企业保密要求，公开仓库不能复现：

- 原始搜索结果的逐条内容；
- 登录后的页面状态与账号环境；
- 完整内部汇报和品牌视觉；
- 特定日期的算法排序结果。

因此，本仓库提供的是分析流程复现，不是原始数据集逐行复现。
