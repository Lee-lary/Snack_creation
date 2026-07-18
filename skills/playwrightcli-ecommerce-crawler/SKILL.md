---
name: playwrightcli-ecommerce-crawler
description: Use when coordinating PlaywrightCLI ecommerce review/comment crawling across Taobao/Tmall and JD, including sample selection, checkpointed scraping, anti-fraud interruptions, and final CSV database consolidation.
---

# PlaywrightCLI E-commerce Crawler

## Overview

Use this skill as the orchestration layer for ecommerce review collection projects. It coordinates platform-specific scraping skills, product/sample manifests, conservative crawl pacing, diagnostics, and handoff into an analysis-ready comment database.

Use the platform skills for the actual collection step:

- `playwrightcli-taobao-save-comments` for Taobao/Tmall product comments.
- `playwrightcli-jingdong-save-comments` for JD.com product comments.

Core rule: never export or persist cookies, tokens, signed request parameters, `h5st`, `x-api-eid-token`, or account credentials. Save only public review fields, metadata, diagnostics, and non-sensitive logs.

## When To Use

Use this skill when the user asks to:

- Crawl ecommerce product comments across more than one product or platform.
- Build a comment evidence database for consumer insight, pain points, or PPT/report work.
- Recover or improve a partially failed crawl affected by Taobao RGV, slider verification, JD frequency control, or JD comment-area maintenance.
- Organize raw crawler outputs, scripts, metadata, summaries, and reusable knowledge into a clean project folder.

## Standard Workflow

1. Define the research question and output schema before crawling. Tag each product with a project-neutral sample type such as `core_product`, `adjacent_product`, `ingredient_analogy`, or `competitor`.
2. Create one canonical output folder, for example `crawler_outputs/<project_slug>_<yyyymmdd>`, with `raw`, `processed`, `summary`, `reports`, `supporting_scripts`, `legacy_root_runs`, and `knowledge_snapshot`.
3. Build or update a product manifest in `summary`. Include platform, item id/SKU, product name, sample type, URL, target count, filter strategy, and priority.
4. Start visible persistent Chrome sessions so the user can log in and manually verify:

```powershell
Start-Process -FilePath "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  "--remote-debugging-port=9223",
  "--user-data-dir=<workspace>\.taobao-chrome-profile",
  "--no-first-run",
  "--new-window",
  "<taobao-or-tmall-url>"
)

Start-Process -FilePath "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  "--remote-debugging-port=9224",
  "--user-data-dir=<workspace>\.jd-chrome-profile",
  "--no-first-run",
  "--new-window",
  "<jd-url>"
)
```

If using `playwright-cli`, include `--headed` and `--persistent`.

5. Run platform-specific scrapers with checkpointing and conservative pacing. Prefer 100-200 rows per batch, then rest 60-90 seconds when risk control is frequent.
6. Save every raw CSV with adjacent metadata JSON. Never overwrite a non-empty raw file without confirming it is a deliberate rerun.
7. Diagnose failures before bulk retries. Do not repeatedly hammer items that return the same platform-control response.
8. Build the final database from raw CSVs, de-duplicate by stable review id where available, and add source/platform/product/sample fields.
9. Write a run log and summary: row counts, unique counts, sample-type distribution, failed/backlog items, and reasons for incompleteness.
10. Snapshot relevant skills and scripts into the project archive so future analysis can reproduce collection assumptions.

## Recommended Defaults

Resolve the installed user-level scraper paths first:

```powershell
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE ".codex" }
$taobaoScript = Join-Path $codexHome "skills\playwrightcli-taobao-save-comments\scripts\scrape-taobao-comments.cjs"
$jdScript = Join-Path $codexHome "skills\playwrightcli-jingdong-save-comments\scripts\scrape-jingdong-comments.cjs"
if (-not (Test-Path $taobaoScript) -or -not (Test-Path $jdScript)) {
  throw "Install both platform-specific skills before using the orchestrator."
}
```

Single Taobao/Tmall product:

```powershell
node $taobaoScript `
  --url "<product-url>" `
  --count 300 `
  --port 9223 `
  --out ".\crawler_outputs\<project>\raw\taobao_<item_id>_<label>_all_<date>.csv" `
  --pageDelayMs 2500 `
  --batchSize 100 `
  --restMs 45000 `
  --validateRetries 3 `
  --validateRetryMs 60000
```

JD product, prioritizing low-satisfaction comments:

```powershell
node $jdScript `
  --url "<jd-product-url>" `
  --count 1000 `
  --port 9224 `
  --filters "差评,中评" `
  --batchSize 100 `
  --restMs 90000 `
  --allocation equal `
  --out ".\crawler_outputs\<project>\raw\jd_<sku>_negative_mid_<date>.csv"
```

## Failure Policy

- Taobao `FAIL_SYS_USER_VALIDATE`, `RGV587_ERROR`, or a slider page means the current session is controlled. Pause bulk crawling, ask the user to verify if a slider is visible, restart the 9223 Chrome session if needed, then retry only a small batch.
- A Taobao/Tmall page that visually shows an overseas/error page is not automatically fatal. If `window.lib.mtop.H5Request` exists and returns `SUCCESS`, the comment API may still work from that page context.
- JD `页面正在维修中，请稍后重试` is a platform/comment-area maintenance state, not risk verification.
- JD `京东验证`, `快速验证`, or `PC频控页` requires manual verification or a cooldown. Stop product discovery/crawling and resume later rather than looping.
- Old JD `club.jd.com/comment/productPageComments.action` endpoints frequently return `系统繁忙`; prefer the real logged-in review overlay UI.
- Always preserve partial output and metadata. The best recovery path is checkpoint resume, not a clean restart.

## References

- Read `references/platform-playbook.md` for platform-specific tactics and diagnostics.
- Read `references/file-organization.md` for archive layout, naming, and cleanup rules.

