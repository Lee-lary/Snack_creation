const fs = require("fs");
const path = require("path");

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Usage: node scrape-jingdong-comments.cjs --url <jd-product-url> --count <number> --out <output.csv> [--port 9224]");
  process.exit(0);
}

function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_CORE_PATH,
    "playwright-core"
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch (_) {
      // Try next candidate.
    }
  }
  throw new Error("Cannot load playwright-core. Set PLAYWRIGHT_CORE_PATH or use the bundled Node runtime.");
}

const { chromium } = loadPlaywright();

const TEXT = {
  defaultFilters: "\u5dee\u8bc4,\u4e2d\u8bc4",
  allReviews: "\u5168\u90e8\u8bc4\u4ef7",
  reviewTitle: "\u5546\u54c1\u8bc4\u4ef7",
  maintenance: "\u9875\u9762\u6b63\u5728\u7ef4\u4fee\u4e2d",
  jdVerifyTitle: "\u4eac\u4e1c\u9a8c\u8bc1",
  quickVerify: "\u5feb\u901f\u9a8c\u8bc1"
};

const headers = [
  "source_product_id",
  "source_filter_name",
  "scrape_order",
  "source_dom_index",
  "info",
  "content",
  "reply_useful_text",
  "image_count"
];

let currentItemUrl = "";

function getArg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1 || index + 1 >= process.argv.length) return fallback;
  return process.argv[index + 1];
}

function numArg(name, fallback) {
  const value = Number(getArg(name, String(fallback)));
  return Number.isFinite(value) ? value : fallback;
}

function parseProductId(urlOrId) {
  const direct = String(urlOrId || "").match(/^\d+$/);
  if (direct) return direct[0];
  const match = String(urlOrId || "").match(/item\.jd\.com\/(\d+)\.html/) || String(urlOrId || "").match(/[?&](?:sku|productId|id)=(\d+)/);
  if (!match) throw new Error(`Cannot parse JD product id from: ${urlOrId}`);
  return match[1];
}

function normalize(value) {
  return value === null || value === undefined ? "" : String(value).replace(/\s+/g, " ").trim();
}

function csvEscape(value) {
  const text = normalize(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function uniqueRows(rows, totalTarget) {
  const unique = new Map();
  for (const row of rows) {
    const key = `${row.source_filter_name}|${row.info}|${row.content}`;
    if (!unique.has(key)) unique.set(key, { ...row, scrape_order: unique.size + 1 });
  }
  return [...unique.values()].slice(0, totalTarget);
}

function writeOutputs(out, rows, meta) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const csv = "\ufeff" + headers.join(",") + "\n" + rows.map((row) => headers.map((header) => csvEscape(row[header])).join(",")).join("\n");
  fs.writeFileSync(out, csv, "utf8");

  const metaPath = out.replace(/\.csv$/i, "_metadata.json");
  const perFilter = {};
  for (const filter of meta.filters) {
    perFilter[filter] = rows.filter((row) => row.source_filter_name === filter).length;
  }

  fs.writeFileSync(metaPath, JSON.stringify({
    ...meta,
    rowCount: rows.length,
    perFilter,
    outputCsv: out,
    outputMeta: metaPath,
    updatedAt: new Date().toISOString()
  }, null, 2), "utf8");
  return metaPath;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * Math.max(1, max - min + 1));
}

function classifyState(state) {
  const text = `${state.title || ""}\n${state.url || ""}\n${state.bodyText || ""}\n${state.overlayText || ""}`;
  if ((state.title || "").includes(TEXT.jdVerifyTitle) || text.includes(TEXT.quickVerify)) {
    return "verification_required";
  }
  if (text.includes(TEXT.maintenance)) return "maintenance";
  return "ok";
}

async function readState(page) {
  return page.evaluate((TEXT) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    return {
      title: document.title,
      url: location.href,
      overlayExists: !!overlay,
      overlayText: overlay ? String(overlay.innerText || "").slice(0, 3000) : "",
      bodyText: String(document.body ? document.body.innerText : "").slice(0, 3000),
      hasAllButton: !!document.querySelector("#comment-root .all-btn"),
      hasMaintenance: overlay ? String(overlay.innerText || "").includes(TEXT.maintenance) : false
    };
  }, TEXT);
}

async function assertUsableState(page) {
  const state = await readState(page);
  const kind = classifyState(state);
  if (kind === "verification_required") {
    const error = new Error("JD verification required. Complete 快速验证 in the visible Chrome window, then rerun.");
    error.code = "verification_required";
    error.state = state;
    throw error;
  }
  if (kind === "maintenance") {
    const error = new Error("JD comment area maintenance: 页面正在维修中，请稍后重试.");
    error.code = "maintenance";
    error.state = state;
    throw error;
  }
  return state;
}

async function ensureProductPage(page, itemUrl, productId) {
  const state = await readState(page);
  if (!state.url.includes(`item.jd.com/${productId}`)) {
    await page.goto(itemUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(8000);
  }
  await assertUsableState(page);
}

async function ensureOverlay(page) {
  const state = await assertUsableState(page);
  if (state.overlayExists && state.overlayText.includes(TEXT.reviewTitle)) return;

  try {
    await page.evaluate(() => {
      const target = document.querySelector("#comment-root .all-btn");
      if (!target) throw new Error("Cannot find comment all button");
      target.scrollIntoView({ block: "center" });
      target.click();
    });
  } catch (error) {
    await page.goto(currentItemUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(8000);
    await page.evaluate(() => {
      const target = document.querySelector("#comment-root .all-btn");
      if (!target) throw new Error("Cannot find comment all button after reload");
      target.scrollIntoView({ block: "center" });
      target.click();
    });
  }

  await page.waitForFunction((TEXT) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    return !!overlay && String(overlay.innerText || "").includes(TEXT.reviewTitle);
  }, TEXT, { timeout: 20000 });
  await assertUsableState(page);
}

async function clickFilter(page, filterText) {
  await ensureOverlay(page);
  await page.waitForFunction(({ filterText, TEXT }) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    const text = overlay ? String(overlay.innerText || "") : "";
    if (text.includes(TEXT.maintenance)) return true;
    return text.includes(filterText);
  }, { filterText, TEXT }, { timeout: 20000 });

  await assertUsableState(page);

  const result = await page.evaluate((filterText) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    const nodes = [...overlay.querySelectorAll("div,span,button")];
    const normalizeText = (text) => String(text || "").replace(/\s+/g, "");
    const label = nodes.find((node) => normalizeText(node.textContent) === filterText);
    const target = (label && label.closest("._tag_rgt47_12")) || label ||
      nodes.find((node) => normalizeText(node.textContent).startsWith(filterText));
    if (!target) return { ok: false, message: `filter not found: ${filterText}` };

    target.scrollIntoView({ block: "center" });
    target.click();

    const scrollables = [overlay, ...overlay.querySelectorAll("div")].filter((node) => node.scrollHeight > node.clientHeight);
    for (const node of scrollables) node.scrollTop = 0;
    return { ok: true, text: normalizeText(target.textContent) };
  }, filterText);

  if (!result.ok) throw new Error(result.message);
  await page.waitForTimeout(3000);
  await assertUsableState(page);
}

async function extractCards(page, filterName, productId) {
  await assertUsableState(page);
  return page.evaluate(({ filterName, productId }) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    if (!overlay) return [];

    return [...overlay.querySelectorAll(".jdc-pc-rate-card")].map((card, index) => {
      const text = (selector) => {
        const node = card.querySelector(selector);
        return String(node ? node.textContent : "").replace(/\s+/g, " ").trim();
      };
      const infoLeft = [...card.querySelectorAll(".jdc-pc-rate-card-info.top .jdc-pc-rate-card-info-left, .jdc-pc-rate-card-info.top")]
        .map((node) => String(node.textContent || "").replace(/\s+/g, " ").trim())
        .find(Boolean) || "";
      const images = [...card.querySelectorAll("img")].map((img) => img.currentSrc || img.src).filter(Boolean);
      const content = text(".jdc-pc-rate-card-main-desc") || text(".jdc-pc-rate-card-main");
      return {
        source_product_id: productId,
        source_filter_name: filterName,
        source_dom_index: index,
        info: infoLeft,
        content,
        reply_useful_text: [...card.querySelectorAll(".jdc-pc-rate-card-info-right")].map((node) => String(node.textContent || "").replace(/\s+/g, " ").trim()).join(" | "),
        image_count: images.length
      };
    }).filter((row) => row.content);
  }, { filterName, productId });
}

async function scrollOverlay(page) {
  await assertUsableState(page);
  return page.evaluate((TEXT) => {
    const overlay = document.querySelector(".jdc-page-overlay._rateListBox_1ygkr_1");
    if (!overlay) throw new Error("review overlay missing");

    const candidates = [
      overlay,
      overlay.querySelector("._rateListContainer_1ygkr_45"),
      ...[...overlay.querySelectorAll("div")].filter((node) => node.scrollHeight > node.clientHeight && String(node.textContent || "").includes(TEXT.reviewTitle))
    ].filter(Boolean);
    const target = candidates.find((node) => node.scrollHeight > node.clientHeight) || overlay;
    const before = { scrollTop: target.scrollTop, scrollHeight: target.scrollHeight, clientHeight: target.clientHeight };
    target.scrollTop = target.scrollTop + Math.floor(target.clientHeight * 0.75);
    return { before, after: { scrollTop: target.scrollTop, scrollHeight: target.scrollHeight, clientHeight: target.clientHeight } };
  }, TEXT);
}

async function scrapeFilter(page, options) {
  const {
    filterName,
    productId,
    targetCount,
    batchSize,
    restMs,
    maxRoundsPerFilter,
    stableRoundsToStop,
    roundDelayMinMs,
    roundDelayMaxMs,
    onProgress
  } = options;

  await clickFilter(page, filterName);
  const rowsByKey = new Map();
  let stableRounds = 0;
  let previousCount = 0;
  let nextPauseAt = Math.max(1, batchSize);

  for (let round = 0; round < maxRoundsPerFilter && rowsByKey.size < targetCount; round += 1) {
    const rows = await extractCards(page, filterName, productId);
    for (const row of rows) {
      const key = `${row.source_filter_name}|${row.info}|${row.content}`;
      if (!rowsByKey.has(key)) rowsByKey.set(key, row);
    }

    const size = rowsByKey.size;
    console.log(`${filterName} round ${round}: unique=${size}`);
    if (onProgress) onProgress([...rowsByKey.values()], { filterName, round, size, status: "checkpoint" });

    if (size === previousCount) stableRounds += 1;
    else stableRounds = 0;
    previousCount = size;

    if (stableRounds >= stableRoundsToStop) break;

    if (size >= nextPauseAt && size < targetCount && restMs > 0) {
      console.log(`${filterName}: batch checkpoint ${size}; resting ${restMs}ms`);
      if (onProgress) onProgress([...rowsByKey.values()], { filterName, round, size, status: "batch_rest" });
      await wait(restMs);
      nextPauseAt += Math.max(1, batchSize);
    }

    await scrollOverlay(page);
    await page.waitForTimeout(randomBetween(roundDelayMinMs, roundDelayMaxMs));
  }

  return [...rowsByKey.values()].slice(0, targetCount);
}

function targetForFilter(allocation, totalTarget, filters, index, collected) {
  const remaining = Math.max(0, totalTarget - collected);
  if (allocation === "sequential") return remaining;
  const remainingFilters = Math.max(1, filters.length - index);
  return Math.ceil(remaining / remainingFilters);
}

async function main() {
  const url = getArg("url");
  if (!url) throw new Error("Missing --url");

  currentItemUrl = url;
  const productId = parseProductId(url);
  const totalTarget = numArg("count", 1000);
  const port = getArg("port", "9224");
  const out = path.resolve(getArg("out", `.\\jd_comments_${productId}.csv`));
  const filters = getArg("filters", TEXT.defaultFilters).split(",").map((filter) => filter.trim()).filter(Boolean);
  const allocation = getArg("allocation", "equal");
  const batchSize = numArg("batchSize", 150);
  const restMs = numArg("restMs", 60000);
  const maxRoundsPerFilter = numArg("maxRoundsPerFilter", 500);
  const stableRoundsToStop = numArg("stableRoundsToStop", 10);
  const roundDelayMinMs = numArg("roundDelayMinMs", 1200);
  const roundDelayMaxMs = numArg("roundDelayMaxMs", 2800);

  const browser = await chromium.connectOverCDP(`http://localhost:${port}`);
  const contexts = browser.contexts();
  const pages = contexts.flatMap((context) => context.pages());
  const page = pages.find((candidate) => candidate.url().includes(`item.jd.com/${productId}`)) ||
    pages.find((candidate) => candidate.url().includes("jd.com")) ||
    pages[0];

  if (!page) throw new Error(`No page found on Chrome CDP port ${port}`);
  await page.bringToFront();
  await ensureProductPage(page, url, productId);
  await ensureOverlay(page);

  const allRows = [];
  const errors = [];
  const baseMeta = {
    productId,
    itemUrl: url,
    targetCount: totalTarget,
    filters,
    allocation,
    batchSize,
    restMs,
    errors,
    startedAt: new Date().toISOString()
  };

  for (let i = 0; i < filters.length && allRows.length < totalTarget; i += 1) {
    const filterName = filters[i];
    const filterTarget = targetForFilter(allocation, totalTarget, filters, i, allRows.length);
    try {
      const rows = await scrapeFilter(page, {
        filterName,
        productId,
        targetCount: filterTarget,
        batchSize,
        restMs,
        maxRoundsPerFilter,
        stableRoundsToStop,
        roundDelayMinMs,
        roundDelayMaxMs,
        onProgress: (partialRows, progress) => {
          const checkpointRows = uniqueRows([...allRows, ...partialRows], totalTarget);
          writeOutputs(out, checkpointRows, { ...baseMeta, status: progress.status, currentFilter: filterName, progress });
        }
      });
      allRows.push(...rows);
      writeOutputs(out, uniqueRows(allRows, totalTarget), { ...baseMeta, status: "checkpoint", currentFilter: filterName });
    } catch (error) {
      const state = error.state || await readState(page).catch(() => null);
      errors.push({
        filter: filterName,
        code: error.code || "error",
        message: error.message,
        state: state ? { title: state.title, url: state.url, overlayText: state.overlayText } : null
      });
      writeOutputs(out, uniqueRows(allRows, totalTarget), { ...baseMeta, status: error.code || "interrupted", currentFilter: filterName });
      if (error.code === "verification_required") break;
    }
  }

  const rows = uniqueRows(allRows, totalTarget);
  const status = errors.some((error) => error.code === "verification_required") ? "verification_required" :
    errors.some((error) => error.code === "maintenance") ? "maintenance" :
      rows.length >= totalTarget ? "finished" : "partial";
  const metaPath = writeOutputs(out, rows, { ...baseMeta, status, finishedAt: new Date().toISOString() });
  await browser.close();

  console.log(JSON.stringify({ outputCsv: out, outputMeta: metaPath, rowCount: rows.length, status, errors }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
