import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const [url, engine, output] = process.argv.slice(2);
if (!url || !["chromium", "firefox", "webkit"].includes(engine) || !output) {
  console.error("Usage: node scripts/test-website.mjs BASE_URL BROWSER OUTPUT_DIR");
  process.exit(2);
}

const sizes = [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
];
// Exercise the actual entry documents, including the Pages project prefix.
const routes = [
  ["home", "", "#architecture"],
  ["intro-triton", "docs.html", "article .prose"],
  ["docs", "docs.html", ".doc-hub"],
  ["news", "blog-news.html", ".journal"],
  ["groups", "community.html", ".team-grid section"],
  ["calendar", "community.html", "#agenda"],
  ["ospp", "community.html", ".ospp"],
];
const schedulePath = "community/meetings/schedule.json";
const report = { engine, url, screenshots: 0, failures: [] };
const links = new Set();
const files = new Set();
const pages = new Set(routes.map(([key]) => key));
const failures = new Set();
let base;

function fail(test, error) {
  const message = (error.message || String(error)).split("\n").slice(0, 3).join(" ").trim();
  const detail = `${test}: ${message}`;
  if (!failures.has(detail)) console.error(detail);
  failures.add(detail);
}

async function readData(request, path) {
  const response = await request.get(new URL(path, base).href, { timeout: 15000 });
  assert(response.ok(), `${path}: HTTP ${response.status()}`);
  return response.json();
}

async function schedule(request) {
  const data = await readData(request, schedulePath);
  const meetings = Array.isArray(data) ? data : data?.version === 1 && data.meetings;
  assert(Array.isArray(meetings), "Invalid meeting schedule");
  if (process.env.EXPECTED_SCHEDULE) {
    const expected = JSON.parse(await readFile(process.env.EXPECTED_SCHEDULE, "utf8"));
    assert.deepEqual(data, expected, "Published schedule.json differs from EXPECTED_SCHEDULE");
  }
  return meetings;
}

function monitor(page, test) {
  const local = (url) => new URL(url).origin === base.origin;
  page.on("pageerror", (error) => fail(test, error));
  page.on("console", (msg) => {
    const source = msg.location().url;
    if (msg.type() === "error" && (!source || local(source))) fail(test, msg.text());
  });
  page.on("response", (r) => {
    if (local(r.url()) && r.status() >= 400) fail(test, `HTTP ${r.status()} ${r.url()}`);
  });
  page.on("requestfailed", (r) => {
    const reason = r.failure()?.errorText || "request failed";
    if (local(r.url()) && !/abort|cancel/i.test(reason)) fail(test, `${reason} ${r.url()}`);
  });
}

// Hash routes share a small set of HTML files. A successful HTTP response alone
// would miss a misspelled article ID (the router falls back to the entry page).
function collectLinks(test, hrefs) {
  for (const href of hrefs) {
    if (links.has(href)) continue;
    const target = new URL(href);
    if (target.origin !== base.origin) continue;
    links.add(href);
    const key = new URLSearchParams(target.hash.slice(1)).get("page");
    if (!target.pathname.startsWith(base.pathname) || (key !== null && !pages.has(key))) {
      fail(test, `Invalid internal link ${href}`);
    }
    target.hash = "";
    files.add(target.href);
  }
}

async function inspect(page, test) {
  await page.waitForFunction(
    () => document.fonts.status === "loaded" && [...document.images].every((img) => img.complete),
  );
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const errors = [];
    if (root.scrollWidth > root.clientWidth + 1) {
      errors.push(`Horizontal overflow: ${root.scrollWidth} > ${root.clientWidth}`);
    }
    const text = document.querySelector("main").innerText.trim();
    if (text.length < 60 || /\bundefined\b|\[object Object\]/.test(text)) errors.push("Invalid main content");
    for (const img of document.images) {
      if (img.complete && !img.naturalWidth && new URL(img.src).origin === location.origin) {
        errors.push(`Broken image ${img.src}`);
      }
    }
    const links = [];
    for (const a of document.links) {
      const raw = a.getAttribute("href");
      if (
        !raw ||
        (raw.startsWith("#") && !raw.startsWith("#page=") && !document.getElementById(raw.slice(1)))
      ) {
        errors.push(`Broken anchor ${raw}`);
      }
      links.push(a.href);
    }
    return { errors, links };
  });
  for (const error of result.errors) fail(test, error);
  collectLinks(test, result.links);
}

async function navigate(page, lang) {
  const other = lang === "zh" ? "en" : "zh";
  await page.locator("[data-lang]").click();
  await page.locator(`html[lang|=${other}] .logo[href*='lang=${other}']`).waitFor();
  const toggle = page.locator(".nav-toggle");
  if (await toggle.isVisible()) await toggle.click();
  await page.locator("[aria-controls=menu-community]").click();
  await page.locator("#menu-community a[href*='page=groups']").click();
  await page.locator(".team-grid").waitFor();
  await page.locator("[data-search]").click();
  await page.locator("dialog input").fill("RuyiAI Overview");
  await page.locator("dialog section > p").waitFor({ state: "hidden", timeout: 20000 });
  await page.locator("dialog a[href*='page=overview']").first().click();
  await page.locator("article #docsTitle").waitFor();
  assert.match(page.url(), /#page=overview&/);
}

async function calendar(page, lang, meetings) {
  const month = page.locator(".month h2");
  const initial = await month.innerText();
  const selected = page.locator('.dates [aria-current="date"]');
  const date = (await selected.getAttribute("aria-label")).slice(0, 10);
  if (meetings?.length) {
    const row = meetings[0];
    assert.equal(date, row.date);
    const agenda = page.locator("#agenda");
    await agenda
      .getByText(row.title[lang === "zh" ? 0 : 1])
      .first()
      .waitFor();
    if (row.time) {
      for (const time of row.time.split("–")) await agenda.getByText(time).first().waitFor();
    }
  } else if (meetings) {
    await page.locator("#agenda .no-meeting").waitFor();
  }
  await page.locator(".month-next").click();
  await page.waitForFunction((before) => document.querySelector(".month h2")?.innerText !== before, initial);
  await page.locator(".month-prev").click();
  await month.filter({ hasText: initial }).waitFor();
  const day = page.locator(`.dates a:not([aria-label^="${date}"])`).first();
  const next = (await day.getAttribute("aria-label")).slice(0, 10);
  await day.click();
  await page.locator(`.dates [aria-current=date][aria-label^="${next}"]`).waitFor();
  assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get("date"), next);
}

// Exercise the public format even while the checked-in schedule contains samples.
async function publicCalendar(context) {
  const page = await context.newPage();
  monitor(page, "public calendar");
  const row = {
    source: "feishu",
    date: "2026-12-31",
    last: "2027-01-01",
    time: "23:00–02:00",
    durationMinutes: 180,
    title: ["跨年测试<img>", "CalendarTest<img>"],
    location: "A".repeat(120),
    meetingNumber: "123456789",
    meetingUrl: "https://vc.feishu.cn/j/123",
    appLink: "https://applink.feishu.cn/client",
    links: ["javascript:void(0)", "https://example.org/doc"],
  };
  const data = { version: 1, meetings: [row] };
  await page.route(new URL(schedulePath, base).href, (route) => route.fulfill({ json: data }));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(new URL("community.html#page=calendar&lang=en&date=2027-01-01&access=Invited", base).href);
  const agenda = page.locator("#agenda");
  await agenda.getByText(row.title[1]).waitFor();
  assert.match(await agenda.innerText(), /180 min/);
  assert.match(await agenda.innerText(), /2026-12-31 23:00 – 2027-01-01 02:00/);
  assert.equal(await page.locator("#agenda img, .month .access").count(), 0);
  assert.deepEqual(await agenda.locator("a").evaluateAll((anchors) => anchors.map((a) => a.href)), [
    row.meetingUrl,
    row.appLink,
    row.links[1],
  ]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.locator("[data-search]").click();
  await page.locator("dialog input").fill("CalendarTest");
  await page.locator('dialog a[href*="date=2026-12-31"]').click();
  await page.locator('.dates [aria-current=date][aria-label^="2026-12-31"]').waitFor();
  data.meetings = [];
  await page.reload();
  await agenda.locator(".no-meeting").waitFor();
  assert.doesNotMatch(await page.locator("main").innerText(), /Sample schedule/);
  await page.close();
}

async function runRoute(context, [key, file, marker], lang, meetings) {
  const name = `${key}-${lang}`;
  const page = await context.newPage();
  monitor(page, name);
  const target = new URL(file, base);
  const params = new URLSearchParams({ page: key, lang });
  if (key === "calendar" && meetings?.length) params.set("date", meetings[0].date);
  target.hash = params.toString();
  try {
    await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.locator(`html[lang|=${lang}] main ${marker}`).first().waitFor();
    await page.locator("main h1").first().waitFor();
    await page.evaluate(() => {
      for (const img of document.images) img.loading = "eager";
    });
    for (const [width, height] of sizes) {
      const test = `${name}-${width}x${height}`;
      try {
        await page.setViewportSize({ width, height });
        await inspect(page, test);
        await page.screenshot({ path: join(output, `${test}.png`), animations: "disabled" });
        report.screenshots++;
      } catch (error) {
        fail(test, error);
      }
    }
    // Exercise both compact and desktop navigation without repeating full-text indexing.
    if (key !== "home" && key !== "calendar") return;
    await page.setViewportSize(lang === "zh" ? { width: 390, height: 844 } : { width: 1366, height: 768 });
    if (key === "home") await navigate(page, lang);
    if (key === "calendar") await calendar(page, lang, meetings);
  } catch (error) {
    fail(name, error);
    await page.screenshot({ path: join(output, `${name}-failure.png`) }).catch(() => {});
  } finally {
    await page.close();
  }
}

await mkdir(output, { recursive: true });
let browser;
try {
  base = new URL(url);
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const require = createRequire(import.meta.url);
  const playwright = require("playwright-core");
  browser = await playwright[engine].launch({
    executablePath: engine === "chromium" ? process.env.CHROME : undefined,
  });
  const context = await browser.newContext({ reducedMotion: "reduce" });
  context.setDefaultTimeout(8000);
  // Keep analytics and optional CDNs out of the run. Markdown has an offline renderer.
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === base.origin ? route.continue() : route.fulfill({ status: 204 }),
  );
  const { request } = context;
  for (const item of await readData(request, "search.json")) pages.add(item.id);
  const meetings = await schedule(request).catch((error) => fail(schedulePath, error));
  for (const lang of ["zh", "en"]) {
    for (const route of routes) await runRoute(context, route, lang, meetings);
  }
  await publicCalendar(context).catch((error) => fail("public calendar", error));
  for (const href of files) {
    try {
      const response = await request.get(href);
      assert(response.ok(), `HTTP ${response.status()}`);
      await response.dispose();
    } catch (error) {
      fail(href, error);
    }
  }
} catch (error) {
  fail(engine, error);
} finally {
  await browser?.close().catch((error) => fail(engine, error));
  report.links = links.size;
  report.failures = [...failures];
  await writeFile(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(
    `${engine}: ${report.screenshots} screenshots, ${report.links} internal links, ${failures.size} failures`,
  );
  if (failures.size) process.exitCode = 1;
}
