---
name: playwrightcli-jingdong-save-comments
description: Use when saving Jingdong/JD.com product comments to CSV, especially when the user provides a JD product URL and wants bad, neutral, or filtered reviews collected through a logged-in Chrome session.
---

# Playwright CLI Jingdong Comment Scraping

## Overview

Use this skill to collect JD.com product comments into CSV from a visible, persistent Chrome session. Prefer the real review overlay UI instead of replaying signed API URLs. Do not export cookies, tokens, `h5st`, or other session/signature material.

Core constraints:

- Use Chrome headed and persistent so the user can log in, verify, and keep session state.
- Default to bad reviews and neutral reviews: `差评,中评`.
- Treat `页面正在维修中，请稍后重试` as a JD comment-area maintenance/platform-state issue, not as risk verification.
- Treat `京东验证` / `快速验证` as manual verification required.
- Save checkpoint output every scroll round so interruptions do not lose collected data.
- Reduce verification frequency by batching: collect 100-200 rows, rest about 60 seconds, then continue.

## Required Workflow

1. Confirm the JD product URL and target count.
2. Start Chrome as headed and persistent. Prefer workspace profile:

```powershell
Start-Process -FilePath "C:\Program Files\Google\Chrome\Application\chrome.exe" -ArgumentList @(
  "--remote-debugging-port=9224",
  "--user-data-dir=<workspace>\.jd-chrome-profile",
  "--no-first-run",
  "--new-window",
  "<product-url>"
)
```

If using `playwright-cli`, include headed and persistent:

```powershell
playwright-cli -s=jd_comments open "<product-url>" --browser=chrome --headed --persistent
```

3. Ask the user to log in or complete JD verification in the visible Chrome window when needed.
4. Open the review overlay by clicking `全部评价`.
5. Run the bundled scraper with conservative batch defaults.
6. Validate CSV row count, per-filter counts, metadata status, and sample Chinese text before reporting results.

## Scraper Command

Use the bundled script:

```powershell
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE ".codex" }
$scraper = Join-Path $codexHome "skills\playwrightcli-jingdong-save-comments\scripts\scrape-jingdong-comments.cjs"
node $scraper `
  --url "<product-url>" `
  --count 1000 `
  --port 9224 `
  --filters "差评,中评" `
  --batchSize 150 `
  --restMs 60000 `
  --out ".\jd_comments_<sku>.csv"
```

The script writes:

- CSV with UTF-8 BOM for Excel-friendly Chinese text.
- Metadata JSON next to the CSV.
- Checkpoint updates after every scroll round.

## Recommended Defaults

- `--filters "差评,中评"`: prioritize low-satisfaction comments.
- `--batchSize 150`: pause after about 150 new unique comments.
- `--restMs 60000`: rest one minute between batches.
- `--roundDelayMinMs 1200 --roundDelayMaxMs 2800`: slow down scroll cadence.
- `--allocation equal`: split target count across filters to avoid collecting only one category.

For lower verification pressure, use `--batchSize 100 --restMs 90000`.

## Project Lessons

- JD verification is frequent. Preserve partial CSVs and metadata, then continue from checkpoints instead of restarting from zero.
- The JD search page can render modern product cards keyed by `data-sku`; product discovery scripts should inspect those cards, not only older selectors.
- If JD search or product pages show `PC频控页`, stop discovery/crawling and wait or ask the user to verify in the visible browser.
- Old `club.jd.com/comment/productPageComments.action` requests often return `系统繁忙`; treat them as diagnostic signals only, not as the primary collection route.

## Output Fields

The CSV includes:

- `source_product_id`
- `source_filter_name`
- `scrape_order`
- `source_dom_index`
- `info`
- `content`
- `reply_useful_text`
- `image_count`

Do not save account names, profile fields, media URLs, full card payloads, cookies, tokens, or signed request parameters.

## Failure Handling

- If Chrome shows `京东验证` / `快速验证`, stop and ask the user to complete verification in the visible window, then rerun. Keep the existing CSV; the script will checkpoint as it runs.
- If the overlay says `页面正在维修中，请稍后重试`, report it as JD comment-area maintenance. Do not label it as risk verification.
- If a filter returns zero rows, verify the overlay text and active tag before concluding the filter is empty.
- Do not print, save, or regenerate signed API parameters. Do not expose `h5st`, `x-api-eid-token`, cookies, or anti-bot tokens.

For details, read `references/troubleshooting.md`.

## Validation Checklist

Before claiming completion:

```powershell
$rows = Import-Csv -Encoding UTF8 .\jd_comments_<sku>.csv
[PSCustomObject]@{
  RowCount = $rows.Count
  PerFilter = ($rows.source_filter_name | Group-Object | ForEach-Object { "$($_.Name):$($_.Count)" }) -join "; "
  FirstContent = $rows[0].content
  LastContent = $rows[$rows.Count - 1].content
}
Get-Content -Encoding UTF8 -Raw .\jd_comments_<sku>_metadata.json
```

Report actual counts and any metadata errors. If fewer rows than requested were collected, state whether the cause was platform maintenance, manual verification, end of loaded results, or another explicit error.
