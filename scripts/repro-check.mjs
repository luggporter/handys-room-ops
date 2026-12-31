#!/usr/bin/env node

import fs from "node:fs";
import { execSync } from "node:child_process";
import { validateTaskFile } from "./done-when.mjs";

const API_TEST_FILE = "apps/api/src/domain.test.ts";

function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("사용: node scripts/repro-check.mjs <task.json>");
    process.exit(2);
  }
  const obj = JSON.parse(fs.readFileSync(file, "utf8"));
  const errs = validateTaskFile(obj);
  if (errs.length) {
    console.error("❌ [repro] 계약이 먼저 유효해야 한다:");
    for (const e of errs) console.error(`    - ${e}`);
    process.exit(1);
  }

  const wantsRepro = obj.done_when.some((d) => d.repro === true);
  const namedTests = obj.done_when
    .filter((d) => typeof d.test === "string")
    .map((d) => d.test);

  if (!wantsRepro) {
    console.log(
      "ℹ️ [repro] done_when 에 repro:true 가 없다 — repro 체크 생략.",
    );
    process.exit(0);
  }
  if (namedTests.length === 0) {
    console.error(
      "❌ [repro] repro:true 인데 가리킬 named test 가 없다(어느 테스트가 재현인가).",
    );
    process.exit(1);
  }

  if (!fs.existsSync(API_TEST_FILE)) {
    console.error(`🚧 [repro] BLOCKED — 테스트 파일 없음: ${API_TEST_FILE}`);
    process.exit(1);
  }
  const src = fs.readFileSync(API_TEST_FILE, "utf8");
  const missing = namedTests.filter((t) => !src.includes(t));
  if (missing.length) {
    console.error(
      `❌ [repro] named 테스트가 파일에 없다: ${JSON.stringify(missing)}`,
    );
    process.exit(1);
  }

  console.log(
    "▶ [repro] 변경 '후' 통과 확인 — api 단위 테스트 실행 (tsx --test)",
  );
  try {
    const out = execSync("npm run --silent test -w api", { encoding: "utf8" });
    const passLine = out.split("\n").find((l) => /# pass /.test(l)) || "";
    console.log("    " + passLine.trim());
  } catch (e) {
    console.error(
      "❌ [repro] api 테스트 실패 — 변경 후 통과를 증명하지 못했다:",
    );
    console.error((e.stdout || "").toString().split("\n").slice(-8).join("\n"));
    process.exit(1);
  }

  console.log(
    `✅ [repro] 절반 확인(변경 후 통과): named 테스트 ${namedTests.length}개 존재 + api 스위트 green.`,
  );
  console.log(
    "⚠️ [repro] DRAFT: '변경 전 실패'(merge-base 실행)는 실제 diff 가 생기면 붙인다 — 지금은 미실행.",
  );
  process.exit(0);
}

main();
