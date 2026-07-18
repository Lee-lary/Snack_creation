# Jingdong Comment Scraping Troubleshooting

## `页面正在维修中，请稍后重试`

Meaning: JD's comment overlay is currently unavailable or returning a maintenance state. The user confirmed this can happen in a normal browser too.

Action:

- Do not call it risk verification.
- Record it in metadata as maintenance/platform state.
- Keep the partial CSV checkpoint.
- Retry later or try a smaller batch after waiting.

## `京东验证` Or `快速验证`

Meaning: JD risk verification is required.

Action:

- Stop automated scraping.
- Ask the user to complete verification in the visible Chrome window.
- Keep Chrome open and rerun the scraper. Do not export cookies or tokens.

## Frequent Verification

JD verification can trigger more often than Taobao/Tmall.

Mitigation:

- Use `--headed` and `--persistent`.
- Use a workspace Chrome profile, usually `.jd-chrome-profile`.
- Keep default `--batchSize 150 --restMs 60000`.
- For sensitive sessions, use `--batchSize 100 --restMs 90000`.
- Use checkpoint writing every scroll round.
- Avoid replaying signed API URLs or generating signatures outside normal page behavior.

## Old `club.jd.com` Comment API

Symptom: `club.jd.com/comment/productPageComments.action` returns `系统繁忙`, `{}`, or no comments even when the page shows reviews.

Cause: New JD product pages often render comments through newer signed `api.m.jd.com` flows and a React review overlay.

Action:

- Use the visible product page and review overlay.
- Click `全部评价`, then click filter tags such as `差评` and `中评`.
- Extract visible `.jdc-pc-rate-card` nodes from the overlay.

## Signed API Parameters

JD pages may expose `h5st`, `x-api-eid-token`, `ParamsSign`, or similar objects.

Rule:

- Do not print or save signed parameters, cookies, or tokens.
- Do not build a scraper that depends on exposing these values in logs.
- Prefer UI-backed scraping from the logged-in page.

## Filter Tag Selection

Useful tags in the review overlay:

- `差评`
- `中评`
- `好评`
- `全部`
- `图/视频`
- `追评`

Implementation detail:

- The visible label may be a child `span`.
- Click the closest parent tag container, not only the label text node.
- Reset the overlay scroll position after changing filters.

## Checkpoint Expectations

Every scroll round should rewrite:

- CSV
- metadata JSON

This is intentional. If verification or maintenance interrupts the run, the last checkpoint is the deliverable partial dataset.

## Validation

Always verify:

- CSV exists.
- Row count is nonzero when scraping succeeded.
- Per-filter counts match the requested filters.
- Sample `content` text is readable Chinese.
- Metadata `status` and `errors` explain any shortfall.
