# Platform Playbook

## Taobao and Tmall

Use `playwrightcli-taobao-save-comments` for the actual scraper. It calls `window.lib.mtop.H5Request` from a logged-in product page and saves only public review fields.

Important lessons:

- Modern Tmall comments use `mtop.taobao.rate.detaillist.get/6.0` with page-level `data` signing. Do not replay captured signed URLs across pages.
- The stable request path is in-page `H5Request` with `type: "get"` and `dataType: "jsonp"`.
- `FAIL_SYS_USER_VALIDATE`, `RGV587_ERROR`, `验证码拦截`, and slider verification are platform-control states. Stop bulk retries, let the user verify in the headed persistent browser, then resume with smaller batches.
- Some Tmall/Taobao pages render an overseas or generic error screen while still exposing `window.lib.mtop.H5Request`. If a diagnostic request returns `SUCCESS`, comments can still be collected.
- Use per-item caps when recovering from failures. A broad retry with 300 rows per item is usually safer than aiming for 1000 immediately.
- Save adjacent metadata JSON for every raw CSV. Metadata should record requested count, collected row count, unique ids, pages seen, total pages if available, errors, and finish status.

For diagnosis, use the visible browser and the platform-specific Skill. Record the page title, URL category, visible verification state, requested count, collected count, and last successful checkpoint. Do not save network signatures or session material.

## Jingdong

Use `playwrightcli-jingdong-save-comments` for the actual scraper. Prefer the visible review overlay UI because JD signed APIs and old comment endpoints are unstable.

Important lessons:

- Prioritize `差评,中评` when the research question is pain points. Use `--allocation equal` if both filters matter.
- `页面正在维修中，请稍后重试` is a real comment-area maintenance/platform-state issue. Do not misclassify it as risk verification.
- `京东验证`, `快速验证`, or `PC频控页` means manual verification/cooldown is required. Preserve checkpoints and do not loop.
- Product discovery from JD search should inspect current DOM cards with `data-sku`; older selectors may miss modern search results.
- The old `club.jd.com/comment/productPageComments.action` path often returns `系统繁忙`; use it only as a diagnostic fallback, not as the primary collection method.
- JD verification appears more frequently than Taobao in this project. Use 100-200 rows per batch and 60-90 seconds rest by default.

## Cross-platform Database Handoff

After raw collection, use a project-owned analysis script to build one database from the documented CSV schema. Keep that script with the research project rather than in this global orchestration Skill.

Minimum database checks:

- Total rows and non-empty content rows.
- Unique review ids or fallback de-duplication keys.
- Row counts by platform, sample type, product, and filter.
- Backlog items with explicit failure reason.
- No sensitive session data in CSV, metadata, or logs.
