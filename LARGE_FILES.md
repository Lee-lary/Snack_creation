# 大文件清单

## 汇总

- 工作区文件数：44,202
- 大于等于 5MB：67 个
- 大于等于 10MB：48 个
- 大于 50MB：3 个

完整逐文件 CSV 仅保存在本地审计目录：

```text
work/github_archive_audit_20260718/reports/large_files_5mb.csv
```

该 CSV 含本机路径，不进入公开白名单。

## 主要体积来源

| 类别 | 约占用 | 处置 |
|---|---:|---|
| MediaCrawler `.uv-cache` | 485.6MB | 排除，可重建 |
| MediaCrawler 本地虚拟环境 | 470.2MB | 排除，可重建 |
| OpenCLI `node_modules` | 187.0MB | 排除，可重建 |
| 六套浏览器 Profile | 1.27GB | 严格排除，含登录状态 |
| 4 份相同完整 PPT | 约 144.1MB | 全部不上传；原件本地保留 |

## 最大文件类型

- OpenCV/Playwright 等二进制依赖：约 66-71MB；
- 浏览器 Cache 数据：最高约 48MB；
- 完整汇报 PPT：单份约 36.03MB；
- 浏览器模型、Safe Browsing 和扩展：约 10-35MB；
- 第三方字体：最高约 11.57MB。

公开候选目录本身不需要 Git LFS。任何新增大于 5MB 文件都应默认阻止，直到逐项确认必要性和权利状态。
