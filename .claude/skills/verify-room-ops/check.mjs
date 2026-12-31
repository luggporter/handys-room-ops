#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = process.env.BASE_URL;
const OUT_DIR = process.env.OUT_DIR;
const HAR_PATH = process.env.HAR_PATH || "";
const JOURNEY = process.env.JOURNEY || "smoke";
if (!BASE_URL || !OUT_DIR) {
  console.error("check.mjs: BASE_URL 과 OUT_DIR 환경변수가 필요하다");
  process.exit(2);
}

const here = path.dirname(fileURLToPath(import.meta.url));

let chromium;
try {
  ({ chromium } = await import("@playwright/test"));
} catch {
  console.error(
    "🚧 [check] BLOCKED — @playwright/test 미설치. npm install 필요.",
  );
  process.exit(2);
}

const byOp = new Map();
if (HAR_PATH && fs.existsSync(HAR_PATH)) {
  try {
    const har = JSON.parse(fs.readFileSync(HAR_PATH, "utf8"));
    for (const e of har.log.entries) {
      if (!/\/graphql/.test(e.request.url) || !e.request.postData) continue;
      try {
        byOp.set(JSON.parse(e.request.postData.text).operationName, e.response);
      } catch {}
    }
    console.log(`▶ [check] HAR 로드: ${byOp.size}개 operation`);
  } catch {
    console.warn("⚠️ [check] HAR 파싱 실패 — 무시하고 전부 abort.");
  }
}

const consoleLines = [];
const networkLines = [];

let browser;
try {
  const execPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  browser = await chromium.launch(execPath ? { executablePath: execPath } : {});
} catch (e) {
  console.error(
    "🚧 [check] BLOCKED — 브라우저 실행 불가(npx playwright install 필요): " +
      e.message,
  );
  process.exit(2);
}

const journeyMod = await import(path.join(here, "journeys", `${JOURNEY}.mjs`));
const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

let failed = 0;
const results = [];

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
  });

  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    networkLines.push(`${req.method()} ${url.href}`);
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") {
      return route.continue();
    }
    if (/\/graphql/.test(url.pathname) && req.method() === "POST") {
      const op = (() => {
        try {
          return JSON.parse(req.postData()).operationName;
        } catch {
          return null;
        }
      })();
      const rec = op && byOp.get(op);
      if (rec)
        return route.fulfill({
          status: rec.status,
          body: rec.content.text,
          contentType: "application/json",
        });
      return route.abort();
    }
    return route.abort();
  });

  const page = await context.newPage();
  page.on("console", (m) =>
    consoleLines.push(`[${vp.name}][${m.type()}] ${m.text()}`),
  );
  page.on("pageerror", (e) =>
    consoleLines.push(`[${vp.name}][pageerror] ${e.message}`),
  );

  const r = { viewport: vp.name, steps: [], ok: true };
  try {
    await journeyMod.drive(page, BASE_URL, {
      step: (s) => r.steps.push(s),
    });
  } catch (e) {
    r.ok = false;
    r.error = e.message;
    failed++;
  }
  const shot = path.join(OUT_DIR, `${JOURNEY}-${vp.name}.png`);
  await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
  r.screenshot = shot;
  results.push(r);
  console.log(`  ${r.ok ? "✅" : "❌"} viewport ${vp.name} → ${shot}`);
  if (!r.ok) console.log(`      ${r.error}`);
  await context.close();
}

await browser.close();

fs.writeFileSync(path.join(OUT_DIR, "console.log"), consoleLines.join("\n"));
fs.writeFileSync(path.join(OUT_DIR, "network.log"), networkLines.join("\n"));
fs.writeFileSync(
  path.join(OUT_DIR, "result.json"),
  JSON.stringify({ journey: JOURNEY, baseUrl: BASE_URL, results }, null, 2),
);

process.exit(failed ? 1 : 0);
