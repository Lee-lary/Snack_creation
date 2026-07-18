# Codex Skill 迁移表

本机实际 `$CODEX_HOME` 已通过环境检测解析。公开文档不记录本机用户名，统一表示为：

```text
<CODEX_HOME>
```

迁移只复制了经通用化和验证的副本；项目级原 Skill 均保留，未删除。

| 原 Skill | 是否全局化 | 主要修改 | 用户级目标路径 | 验证结果 | 项目原件可否删除 |
|---|---|---|---|---|---|
| `mediacrawler-xhs` | 否，暂缓 | 已识别固定项目路径、关键词和日期化脚本；依赖 MediaCrawler 非商业学习许可证 | 无 | 结构有效，但许可证阻断 | 否 |
| `playwright-cli` | 是，仅安装到用户级 | 与本机 `@playwright/cli` 上游副本核对；补充会话安全边界、`agents/openai.yaml` 和 Apache-2.0 LICENSE；不进入公开 Skill 分发目录 | `<CODEX_HOME>/skills/playwright-cli` | `quick_validate.py`、源/目标哈希和 CLI `--version` 通过 | 暂不删除，待用户确认 |
| `playwrightcli-ecommerce-crawler` | 是 | 移除品牌样本标签；改为项目中性分类；补齐 `agents/openai.yaml` | `<CODEX_HOME>/skills/playwrightcli-ecommerce-crawler` | `quick_validate.py` 通过；源/目标哈希一致 | 暂不删除，待用户确认 |
| `playwrightcli-jingdong-save-comments` | 是 | 移除固定 Node 路径、账号字段、媒体 URL 和完整卡片文本；补齐元数据 | `<CODEX_HOME>/skills/playwrightcli-jingdong-save-comments` | Skill 校验、Node 语法、隐私字段与 `--help` 测试通过；哈希一致 | 暂不删除，待用户确认 |
| `playwrightcli-taobao-save-comments` | 是 | 参数化 `playwright-core`；移除账号字段、媒体 URL 和用户标签；补齐元数据 | `<CODEX_HOME>/skills/playwrightcli-taobao-save-comments` | Skill 校验、Node 语法、隐私字段与 `--help` 测试通过；哈希一致 | 暂不删除，待用户确认 |

## 验证边界

- 已完成结构校验、UTF-8 校验、绝对路径扫描、隐私输出字段扫描和脚本语法检查。
- 未在真实平台执行最小采集测试，因为该测试需要已登录可见会话、平台当前状态和用户现场授权。
- 两个采集脚本依赖外部 `playwright-core`。迁移副本不打包 Node 依赖，运行前需要验证本机包解析。
- 用户级目录不是 Git 上传来源；公开副本只位于 `github_public_archive/skills/`。
- 同步后脚本变更先备份到用户级 `.backups/github_archive_20260718/`，再更新目标文件。
