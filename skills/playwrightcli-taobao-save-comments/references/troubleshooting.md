# Taobao/Tmall Comment Scraping Troubleshooting

## Login Redirect

Symptom: the product page or old `rate.tmall.com/list_detail_rate.htm` endpoint opens a Taobao login page.

Fix:

- Use a visible Chrome profile and ask the user to scan-login.
- Keep the browser open.
- Do not extract cookies. Reuse the logged-in page context.

## Old Rate Endpoint Returns Login Or Personal Page

Symptom: `https://rate.tmall.com/list_detail_rate.htm?...` returns login HTML or a Taobao account page instead of comments.

Fix: modern Tmall pages use MTop. Locate `mtop.taobao.rate.detaillist.get/6.0` by clicking "查看全部评价" and listening to network responses.

## Direct URL Replay Fails

Symptom: modifying `pageNo` in a captured MTop URL returns `FAIL_SYS_ILLEGAL_ACCESS::非法请求`.

Cause: the `sign` parameter is bound to the request `data`, including `pageNo`.

Fix: do not replay modified URLs. Execute `window.lib.mtop.H5Request` inside the logged-in product page so the page library signs each request.

## Wrong Request Type

Symptom: `UNEXCEPT_REQUEST::错误的请求类型`.

Cause: `lib.mtop` expects request method `type: "get"` with `dataType: "jsonp"`. The network URL may contain `type=jsonp`, but that is not the client parameter.

Fix:

```js
{
  api: "mtop.taobao.rate.detaillist.get",
  v: "6.0",
  ecode: 1,
  dataType: "jsonp",
  type: "get",
  valueType: "string",
  timeout: 20000,
  data
}
```

## Pagination Stops While UI Scrolling

Symptom: manually setting `scrollTop` loads only a few pages, then stops while `hasNext=true`.

Fix: do not depend on UI infinite scroll. After confirming the endpoint, request each page with `lib.mtop.H5Request`.

## `window.lib.mtop.H5Request` Is Missing

Likely causes:

- The page is still on login.
- The product page did not finish loading.
- The user opened a non-detail page.

Fix:

- Verify `document.title` and `location.href`.
- Wait for `window.lib && window.lib.mtop && window.lib.mtop.H5Request`.
- Reload the product page after login.

## PowerShell URL Problems

PowerShell treats `&` as a command separator. Wrap URLs in quotes. For raw `playwright-cli goto` commands with complex URLs, use `--%` or avoid passing the full query string through the shell.

## Garbled Chinese In CSV

Write CSV as UTF-8 with BOM. The bundled script does this with `\uFEFF`.

## Validation

Always verify:

- CSV row count equals requested count or explain the shortfall.
- Unique `rate_id` count equals row count.
- Metadata `errors` is empty.
- `pagesSeen` covers the expected page range.
- Sample rows contain readable Chinese in `feedback`.
