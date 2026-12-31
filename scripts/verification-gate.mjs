#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const MODE = (process.env.VERIFY_TRAILER_MODE || "observe").toLowerCase();
const STRIKE_LIMIT = 2;

function gitDir() {
  try {
    return execSync("git rev-parse --git-dir", { encoding: "utf8" }).trim();
  } catch {
    return ".git";
  }
}

function hasRequiredTrailer(msg) {
  const lines = msg
    .split("\n")
    .filter((l) => !l.startsWith("#"))
    .map((l) => l.trimEnd());
  const re = /^(Verified-By|Unverified-Reason):\s*(\S.*)$/i;
  return lines.some((l) => re.test(l));
}

function readStrikes(file) {
  try {
    return parseInt(fs.readFileSync(file, "utf8").trim(), 10) || 0;
  } catch {
    return 0;
  }
}

function main() {
  const msgPath = process.argv[2];
  if (!msgPath) {
    console.error("verification-gate: 커밋 메시지 파일 경로가 필요하다");
    process.exit(2);
  }
  if (MODE === "off") process.exit(0);

  const msg = fs.readFileSync(msgPath, "utf8");

  if (/^(Merge|Revert|fixup!|squash!)\b/m.test(msg.split("\n")[0] || "")) {
    process.exit(0);
  }

  const ok = hasRequiredTrailer(msg);
  const strikeFile = path.join(gitDir(), "verify-trailer-strikes");

  if (ok) {
    fs.rmSync(strikeFile, { force: true });
    if (MODE !== "off") console.log("✅ [commit-msg] 검증 트레일러 확인");
    process.exit(0);
  }

  const warn =
    "커밋 메시지에 검증 트레일러가 없다.\n" +
    "    다음 중 하나를 추가하라:\n" +
    "      Verified-By: <check|e2e|gate|verify|manual>\n" +
    "      Unverified-Reason: <아직 검증 못 한 이유>";

  if (MODE === "observe") {
    console.warn("⚠️ [commit-msg] (observe) " + warn);
    console.warn("    observe 모드라 통과시킨다. enforce 로 올리면 차단된다.");
    process.exit(0);
  }

  const strikes = readStrikes(strikeFile);
  if (strikes >= STRIKE_LIMIT) {
    fs.rmSync(strikeFile, { force: true });
    console.warn(
      `⚠️ [commit-msg] (enforce) 트레일러 없지만 ${STRIKE_LIMIT}회 차단 후 escape hatch 1회 허용 — 통과.\n` +
        "    (자동화가 영구히 끼이지 않게 하기 위함. 다음 커밋부터 다시 차단.)",
    );
    process.exit(0);
  }

  fs.writeFileSync(strikeFile, String(strikes + 1));
  console.error("❌ [commit-msg] (enforce) " + warn);
  console.error(
    `    차단 ${strikes + 1}/${STRIKE_LIMIT}. ${STRIKE_LIMIT}회 연속 차단되면 다음 1회는 escape hatch 로 통과한다.`,
  );
  process.exit(1);
}

main();
