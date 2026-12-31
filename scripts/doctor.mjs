#!/usr/bin/env node

import { execSync } from "node:child_process";
import net from "node:net";
import fs from "node:fs";

const checks = [];
const rec = (name, state, detail) => checks.push({ name, state, detail });

function cmdVersion(cmd) {
  try {
    return execSync(cmd, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
      .trim()
      .split("\n")[0];
  } catch {
    return null;
  }
}

function portFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(port, "127.0.0.1");
  });
}

const node = cmdVersion("node -v");
rec("node", node ? "PASS" : "BLOCKED", node || "node 실행 불가 — 런타임 결함");

const npm = cmdVersion("npm -v");
rec("npm", npm ? "PASS" : "BLOCKED", npm || "npm 없음");

const hasNodeModules = fs.existsSync("node_modules");
rec(
  "node_modules",
  hasNodeModules ? "PASS" : "BLOCKED",
  hasNodeModules ? "설치됨" : "npm install 미실행 — verify 전제 미충족",
);

const docker = cmdVersion(
  "docker info --format '{{.ServerVersion}}' 2>/dev/null",
);
rec(
  "docker",
  docker ? "PASS" : "BLOCKED",
  docker
    ? `데몬 가동 ${docker}`
    : "docker 미설치/미가동 — 격리 DB 불가(SKIPPED≠PASS)",
);

const pwExec = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
let browserState = "BLOCKED";
let browserDetail =
  "브라우저 미설치 — npx playwright install chromium 필요(SKIPPED≠PASS)";
if (pwExec && fs.existsSync(pwExec)) {
  browserState = "PASS";
  browserDetail = `지정 크로미움 존재: ${pwExec}`;
} else {
  try {
    const { chromium } = await import("@playwright/test");
    const resolved = chromium.executablePath();
    if (resolved && fs.existsSync(resolved)) {
      browserState = "PASS";
      browserDetail = `크로미움 실행파일 존재: ${resolved}`;
    } else {
      browserDetail = `실행파일 미존재(${resolved}) — npx playwright install chromium 필요`;
    }
  } catch {
    browserDetail = "@playwright/test 미설치 또는 executablePath 해석 실패";
  }
}
rec("playwright-browser", browserState, browserDetail);

const port = 3301;
const free = await portFree(port);
rec(
  `port ${port}`,
  free ? "PASS" : "UNVERIFIED",
  free
    ? "비어있음"
    : "점유됨 — 이미 떠있을 수 있음(verify 는 빈 포트 자동 탐색)",
);

const icon = {
  PASS: "✅",
  FAIL: "❌",
  SKIPPED: "⏭️",
  BLOCKED: "🚧",
  UNVERIFIED: "❔",
};
console.log("doctor — 구동 전 read-only preflight (5-상태, SKIPPED≠PASS)\n");
for (const c of checks) {
  console.log(
    `  ${icon[c.state] || "?"} ${c.state.padEnd(10)} ${c.name} — ${c.detail}`,
  );
}

const blocked = checks.filter((c) => c.state === "BLOCKED");
const failed = checks.filter((c) => c.state === "FAIL");
console.log();
if (failed.length) {
  console.log(
    `🔴 doctor: FAIL — 제품/하네스 결함 ${failed.length}건. 코드 수정 필요.`,
  );
  process.exit(1);
}
if (blocked.length) {
  console.log(
    `🚧 doctor: BLOCKED — 환경 결함 ${blocked.length}건. verify 를 돌리지 않는다. ` +
      "이것은 FAIL 이 아니며 PASS 도 아니다(환경을 고쳐라, 코드로 덮지 마라).",
  );
  process.exit(1);
}
console.log("🟢 doctor: READY — 모든 preflight PASS. verify 구동 가능.");
process.exit(0);
