#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: node scrape-taobao-comments.cjs --url <taobao-or-tmall-product-url> --count <number> --out <output.csv> [--port 9223]');
  process.exit(0);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    const value = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
    args[name] = value;
  }
  return args;
}

function requirePlaywrightCore() {
  const candidates = [
    process.env.PLAYWRIGHT_CORE_PATH,
    'playwright-core',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error('Cannot find playwright-core. Run via the Node runtime that has @playwright/cli installed.');
}

function itemIdFromUrl(rawUrl) {
  const url = new URL(rawUrl);
  const id = url.searchParams.get('id') || url.searchParams.get('itemId') || url.searchParams.get('num_iid');
  if (!id) throw new Error('Cannot find item id in URL. Expected query parameter id, itemId, or num_iid.');
  return id;
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function collectTagTitles(list) {
  if (!Array.isArray(list)) return '';
  return list
    .map(item => item && (item.title || item.tagDesc || item.tagCode || item.label || item.text))
    .filter(Boolean)
    .join(' | ');
}

function normalizeRate(item, sourceItemId, pageNo, indexInPage, scrapeOrder) {
  const interact = item.interactInfo || {};
  const appended = item.appendedFeed || {};
  return {
    source_item_id: sourceItemId,
    api_auction_num_id: item.auctionNumId || '',
    source_page_no: pageNo || '',
    source_index_in_page: indexInPage + 1,
    scrape_order: scrapeOrder,
    rate_id: item.id || '',
    feedback_date: item.feedbackDate || '',
    create_time: item.createTime || '',
    create_time_interval: item.createTimeInterval || '',
    sku_id: item.skuId || '',
    sku_value: item.skuValueStr || (item.skuMap ? Object.values(item.skuMap).join(' | ') : ''),
    feedback: item.feedback || '',
    appended_feedback: appended.appendedFeedback || '',
    appended_interval_day: appended.intervalDay || '',
    rate_type: item.rateType || '',
    like_count: interact.likeCount || '',
    comment_count: interact.commentCount || '',
    read_count: interact.readCount || '',
    repeat_business: item.repeatBusiness || '',
    has_detail: item.hasDetail || '',
    pic_count: Array.isArray(item.feedPicPathList) ? item.feedPicPathList.length : '',
    tag_titles: collectTagTitles(item.rateTagList),
  };
}

function writeCsv(outputCsv, rows) {
  const headers = [
    'source_item_id',
    'api_auction_num_id',
    'source_page_no',
    'source_index_in_page',
    'scrape_order',
    'rate_id',
    'feedback_date',
    'create_time',
    'create_time_interval',
    'sku_id',
    'sku_value',
    'feedback',
    'appended_feedback',
    'appended_interval_day',
    'rate_type',
    'like_count',
    'comment_count',
    'read_count',
    'repeat_business',
    'has_detail',
    'pic_count',
    'tag_titles',
  ];
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map(header => csvEscape(row[header])).join(','));
  }
  fs.writeFileSync(outputCsv, `\uFEFF${lines.join('\n')}`, 'utf8');
}

function writeMetadata(outputMeta, metadata) {
  fs.writeFileSync(outputMeta, JSON.stringify(metadata, null, 2), 'utf8');
}

function isValidationRet(retText) {
  return /USER_VALIDATE|RGV|验证码|校验|验证/.test(retText);
}

async function requestRatePage(page, itemId, pageNo) {
  return await page.evaluate(async ({ itemId, pageNo }) => {
    const data = {
      showTrueCount: false,
      auctionNumId: itemId,
      pageNo,
      pageSize: 20,
      orderType: '',
      searchImpr: '-8',
      expression: '',
      skuVids: '',
      rateSrc: 'pc_rate_list',
      rateType: '',
      foldFlag: '0',
    };
    const request = {
      api: 'mtop.taobao.rate.detaillist.get',
      v: '6.0',
      ecode: 1,
      dataType: 'jsonp',
      type: 'get',
      valueType: 'string',
      timeout: 20000,
      data,
    };
    return await new Promise(resolve => {
      window.lib.mtop.H5Request(request, resolve, resolve);
    });
  }, { itemId, pageNo });
}

(async () => {
  const args = parseArgs(process.argv);
  if (!args.url) throw new Error('Missing --url <taobao-or-tmall-product-url>');

  const productUrl = args.url;
  const itemId = itemIdFromUrl(productUrl);
  const targetCount = Math.max(1, Number(args.count || 1000));
  const port = Number(args.port || 9223);
  const outputCsv = path.resolve(args.out || `taobao_comments_${itemId}.csv`);
  const outputMeta = path.resolve(args.meta || outputCsv.replace(/\.csv$/i, '_metadata.json'));
  const cdpUrl = `http://localhost:${port}`;
  const pageDelayMs = Math.max(0, Number(args.pageDelayMs || 350));
  const validateRetries = Math.max(1, Number(args.validateRetries || 3));
  const validateRetryMs = Math.max(0, Number(args.validateRetryMs || 700));
  const batchSize = Math.max(0, Number(args.batchSize || 0));
  const restMs = Math.max(0, Number(args.restMs || 0));

  const { chromium } = requirePlaywrightCore();
  const startedAt = new Date().toISOString();
  console.log(`connecting to Chrome CDP: ${cdpUrl}`);
  const browser = await chromium.connectOverCDP(cdpUrl);
  const context = browser.contexts()[0];

  let page = context.pages().find(candidate => candidate.url().includes(itemId));
  if (!page) {
    page = await context.newPage();
    await page.goto(productUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  }

  await page.waitForFunction(
    () => window.lib && window.lib.mtop && window.lib.mtop.H5Request,
    null,
    { timeout: 30000 }
  );

  const rows = [];
  const seenRateIds = new Set();
  const seenPages = new Set();
  const errors = [];
  let hasNext = true;
  let totalPage = null;
  let total = null;
  let lastResponseAt = null;
  const maxPages = Math.ceil(targetCount / 20);

  for (let pageNo = 1; pageNo <= maxPages && rows.length < targetCount && hasNext; pageNo += 1) {
    let result = null;
    let lastError = null;
    for (let attempt = 1; attempt <= validateRetries; attempt += 1) {
      try {
        result = await requestRatePage(page, itemId, pageNo);
        const retText = Array.isArray(result.ret) ? result.ret.join(',') : String(result.ret || '');
        if (retText.includes('SUCCESS')) break;
        lastError = new Error(retText || 'unknown mtop error');
        if (isValidationRet(retText) && attempt < validateRetries) {
          console.log(`page ${pageNo}: validation/limit response, retry ${attempt}/${validateRetries - 1} after ${validateRetryMs}ms`);
          await page.waitForTimeout(validateRetryMs);
          continue;
        }
      } catch (error) {
        lastError = error;
      }
      await page.waitForTimeout(validateRetryMs || 700 * attempt);
    }

    if (!result) {
      errors.push({ pageNo, message: lastError ? lastError.message : 'request failed without result' });
      break;
    }

    const retText = Array.isArray(result.ret) ? result.ret.join(',') : String(result.ret || '');
    if (!retText.includes('SUCCESS')) {
      errors.push({ pageNo, ret: result.ret || null, message: 'mtop request did not return SUCCESS' });
      break;
    }

    const data = result.data || {};
    const list = Array.isArray(data.rateList) ? data.rateList : [];
    seenPages.add(pageNo);
    hasNext = data.hasNext === true || data.hasNext === 'true';
    totalPage = data.totalPage || totalPage;
    total = data.total || data.feedAllCount || total;
    lastResponseAt = Date.now();

    for (let index = 0; index < list.length; index += 1) {
      const item = list[index];
      const id = item.id || `${pageNo}-${index}-${item.feedback || ''}`;
      if (seenRateIds.has(id)) continue;
      seenRateIds.add(id);
      rows.push(normalizeRate(item, itemId, pageNo, index, rows.length + 1));
    }

    console.log(`page ${pageNo}: +${list.length}, unique=${rows.length}, hasNext=${hasNext}`);
    writeCsv(outputCsv, rows.slice(0, targetCount));
    writeMetadata(outputMeta, {
      itemId,
      itemUrl: productUrl,
      targetCount,
      rowCount: Math.min(rows.length, targetCount),
      rawUniqueCount: rows.length,
      pagesSeen: [...seenPages].sort((a, b) => a - b),
      minPageSeen: seenPages.size ? Math.min(...seenPages) : null,
      maxPageSeen: seenPages.size ? Math.max(...seenPages) : null,
      hasNextAtStop: hasNext,
      total,
      totalPage,
      lastResponseAt: lastResponseAt ? new Date(lastResponseAt).toISOString() : null,
      startedAt,
      updatedAt: new Date().toISOString(),
      outputCsv,
      errors,
      checkpoint: true,
    });
    if (batchSize > 0 && restMs > 0 && rows.length > 0 && rows.length % batchSize === 0 && rows.length < targetCount && hasNext) {
      console.log(`batch checkpoint ${rows.length}; resting ${restMs}ms`);
      await page.waitForTimeout(restMs);
    }
    await page.waitForTimeout(pageDelayMs);
  }

  const finalRows = rows.slice(0, targetCount);
  writeCsv(outputCsv, finalRows);
  const finishedAt = new Date().toISOString();
  writeMetadata(outputMeta, {
    itemId,
    itemUrl: productUrl,
    targetCount,
    rowCount: finalRows.length,
    rawUniqueCount: rows.length,
    pagesSeen: [...seenPages].sort((a, b) => a - b),
    minPageSeen: seenPages.size ? Math.min(...seenPages) : null,
    maxPageSeen: seenPages.size ? Math.max(...seenPages) : null,
    hasNextAtStop: hasNext,
    total,
    totalPage,
    lastResponseAt: lastResponseAt ? new Date(lastResponseAt).toISOString() : null,
    startedAt,
    finishedAt,
    outputCsv,
    errors,
    checkpoint: false,
  });

  await browser.close().catch(() => {});
  console.log(JSON.stringify({ outputCsv, outputMeta, rowCount: finalRows.length, errors }, null, 2));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
