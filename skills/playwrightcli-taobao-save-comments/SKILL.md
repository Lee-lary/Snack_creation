---
name: playwrightcli-taobao-save-comments
description: Use when saving Taobao or Tmall product comments/reviews to CSV with Playwright CLI or a logged-in Chrome session, especially when the user provides a product URL and requested review count.
---

# Playwright CLI Taobao Comment Scraping

## Overview

Use this skill to collect Taobao/Tmall product comments into a CSV file when the user provides a product link and a desired comment count. Prefer Chrome with a persistent, visible profile so the user can manually log in and verify the page.

Core rule: do not export or persist cookies, tokens, or account credentials. Use the logged-in browser page to generate valid MTop requests, and save only public review fields.

## Required Workflow

1. Confirm the requested product URL and target count.
2. Start Chrome as headed and persistent. Prefer a workspace profile:

```powershell
Start-Process -FilePath "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  "--remote-debugging-port=9223",
  "--user-data-dir=<workspace>\.taobao-chrome-profile",
  "--no-first-run",
  "<product-url>"
)
```

If using `playwright-cli` for setup or manual validation, include `--headed` and `--persistent`:

```powershell
playwright-cli -s=taobao_comments open "<product-url>" --browser=chrome --headed --persistent
```

3. Ask the user to log in in the visible Chrome window if the page redirects to login.
4. Verify the product page is logged in by reading page text or snapshot. Do not read cookies.
5. Run `scripts/scrape-taobao-comments.cjs` with the product URL, target count, CDP port, and output path.
6. Validate the output row count, unique review IDs, page coverage, metadata errors, and sample rows before reporting success.

## Scraper Command

Use the bundled script:

```powershell
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE ".codex" }
$scraper = Join-Path $codexHome "skills\playwrightcli-taobao-save-comments\scripts\scrape-taobao-comments.cjs"
node $scraper `
  --url "<product-url>" `
  --count 1000 `
  --port 9223 `
  --out ".\taobao_comments.csv"
```

The script writes:

- CSV with UTF-8 BOM for Excel-friendly Chinese text.
- Metadata JSON next to the CSV with row count, unique count, pages seen, total pages, and errors.

## Conservative Batch Defaults

For multi-product research crawls, prefer checkpointed small batches instead of immediately requesting 1000 comments per item:

```powershell
node $scraper `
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

When recovering a backlog, diagnose first and then retry only items that still expose a usable MTop context.

## Implementation Notes

- Modern Tmall comments use `mtop.taobao.rate.detaillist.get/6.0`.
- Direct URL replay fails because the `sign` parameter is bound to `data`, including `pageNo`.
- The stable path is to execute `window.lib.mtop.H5Request` inside the logged-in product page.
- The request must use `type: "get"` and `dataType: "jsonp"`. Using `type: "jsonp"` causes `UNEXCEPT_REQUEST::错误的请求类型`.
- A page that visually shows an overseas/generic error state may still be usable if `window.lib.mtop.H5Request` exists and the diagnostic request returns `SUCCESS`.
- `FAIL_SYS_USER_VALIDATE`, `RGV587_ERROR`, `验证码拦截`, or a visible slider means the current session is controlled. Pause bulk crawling, ask the user to verify in the visible Chrome window, then resume with smaller batches.
- Request data should include:

```js
{
  showTrueCount: false,
  auctionNumId: itemId,
  pageNo,
  pageSize: 20,
  orderType: "",
  searchImpr: "-8",
  expression: "",
  skuVids: "",
  rateSrc: "pc_rate_list",
  rateType: "",
  foldFlag: "0"
}
```

## Output Fields

The CSV should include at least:

- `source_item_id`
- `api_auction_num_id`
- `source_page_no`
- `source_index_in_page`
- `scrape_order`
- `rate_id`
- `feedback_date`
- `create_time`
- `create_time_interval`
- `sku_id`
- `sku_value`
- `feedback`
- `appended_feedback`
- `appended_interval_day`
- `rate_type`
- `like_count`
- `comment_count`
- `read_count`
- `repeat_business`
- `has_detail`
- `pic_count`

Do not save account names, profile fields, media URLs, cookies, tokens, signed request parameters, or full API payloads.
- `tag_titles`

## Validation Checklist

Before claiming completion, run checks equivalent to:

```powershell
$rows = Import-Csv -Encoding UTF8 .\taobao_comments.csv
[PSCustomObject]@{
  RowCount = $rows.Count
  UniqueRateIds = ($rows.rate_id | Sort-Object -Unique).Count
  FirstDate = $rows[0].feedback_date
  LastDate = $rows[-1].feedback_date
  FirstPage = $rows[0].source_page_no
  LastPage = $rows[-1].source_page_no
}
Get-Content -Encoding UTF8 -Raw .\taobao_comments_metadata.json
```

Report the actual counts and any metadata errors. If fewer rows than requested were collected, state why.

## Troubleshooting

Read `references/troubleshooting.md` when:

- The page redirects to login.
- An API request returns `FAIL_SYS_ILLEGAL_ACCESS`.
- `window.lib.mtop.H5Request` is unavailable.
- Pagination stops early.
- PowerShell mangles URLs containing `&`.
- The CSV opens with garbled Chinese text.
