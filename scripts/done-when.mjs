#!/usr/bin/env node

import fs from "node:fs";

const TAGS = {
  command: (v) => typeof v === "string" && v.trim().length > 0,
  test: (v) => typeof v === "string" && v.trim().length > 0,
  suite: (v) => v === "changed" || v === "full",
  manual: (v) => typeof v === "string" && v.trim().length > 0,
  repro: (v) => typeof v === "boolean",
  browser: (v) => typeof v === "string" && v.trim().length > 0,
};
const TAG_KEYS = Object.keys(TAGS);

function isStringArray(x) {
  return Array.isArray(x) && x.every((s) => typeof s === "string");
}

export function validateTaskFile(obj) {
  const errs = [];
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return ["최상위는 객체여야 한다"];
  }
  if (typeof obj.id !== "string" || obj.id.trim() === "") {
    errs.push("id: 비어있지 않은 문자열이어야 한다");
  }
  if (!Array.isArray(obj.done_when)) {
    errs.push("done_when: 배열이어야 한다");
  } else if (obj.done_when.length < 1) {
    errs.push(
      "done_when: 최소 1개 필요 (0개면 영원히 ready 가 아니다 — fail-closed)",
    );
  } else {
    obj.done_when.forEach((dw, i) => {
      const at = `done_when[${i}]`;
      if (dw === null || typeof dw !== "object" || Array.isArray(dw)) {
        errs.push(`${at}: 객체여야 한다`);
        return;
      }
      const keys = Object.keys(dw);
      const tags = keys.filter((k) => TAG_KEYS.includes(k));
      const unknown = keys.filter((k) => !TAG_KEYS.includes(k));
      if (unknown.length) {
        errs.push(`${at}: 알 수 없는 키 ${JSON.stringify(unknown)}`);
      }
      if (tags.length === 0) {
        errs.push(
          `${at}: 태그 키 없음 (${TAG_KEYS.join("|")} 중 정확히 하나 필요)`,
        );
      } else if (tags.length > 1) {
        errs.push(
          `${at}: 태그 혼합 ${JSON.stringify(tags)} — 정확히 하나만 허용`,
        );
      } else {
        const tag = tags[0];
        if (!TAGS[tag](dw[tag])) {
          errs.push(
            `${at}.${tag}: 값이 스키마에 맞지 않는다 (${JSON.stringify(dw[tag])})`,
          );
        }
      }
    });
  }
  if ("frozen" in obj && !isStringArray(obj.frozen)) {
    errs.push("frozen: 문자열 배열이어야 한다");
  }
  if ("hidden" in obj && !isStringArray(obj.hidden)) {
    errs.push("hidden: 문자열 배열이어야 한다");
  }
  return errs;
}

function validateFile(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch {
    console.error(`❌ [done-when] 파일을 읽을 수 없다: ${file}`);
    return 1;
  }
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    console.error(`❌ [done-when] JSON 파싱 실패: ${e.message}`);
    return 1;
  }
  const errs = validateTaskFile(obj);
  if (errs.length) {
    console.error(`❌ [done-when] 계약 위반 (${file}):`);
    for (const e of errs) console.error(`    - ${e}`);
    return 1;
  }
  console.log(
    `✅ [done-when] 계약 유효: id="${obj.id}", done_when ${obj.done_when.length}개`,
  );
  return 0;
}

function selftest() {
  let fail = 0;
  const expect = (name, obj, wantOk) => {
    const errs = validateTaskFile(obj);
    const ok = errs.length === 0;
    if (ok !== wantOk) {
      console.error(
        `❌ selftest [${name}]: ${wantOk ? "통과해야" : "거부해야"} 하는데 ${ok ? "통과" : "거부(" + errs.join("; ") + ")"}`,
      );
      fail = 1;
    } else {
      console.log(`  ✓ ${name} → ${ok ? "ACCEPT" : "REJECT"} (기대대로)`);
    }
  };

  expect(
    "valid-repro",
    {
      id: "t1",
      done_when: [{ repro: true }, { suite: "changed" }],
    },
    true,
  );
  expect(
    "valid-command",
    { id: "t2", done_when: [{ command: "npm test" }] },
    true,
  );

  expect("empty-done_when", { id: "t3", done_when: [] }, false);

  expect("missing-done_when", { id: "t4" }, false);

  expect("missing-id", { done_when: [{ repro: true }] }, false);

  expect("unknown-tag", { id: "t5", done_when: [{ bogus: 1 }] }, false);

  expect(
    "mixed-tags",
    { id: "t6", done_when: [{ repro: true, command: "x" }] },
    false,
  );

  expect("bad-suite", { id: "t7", done_when: [{ suite: "half" }] }, false);

  expect("bad-repro-type", { id: "t8", done_when: [{ repro: "yes" }] }, false);

  expect(
    "bad-frozen",
    { id: "t9", done_when: [{ repro: true }], frozen: "a" },
    false,
  );

  if (!fail)
    console.log(
      "✅ [done-when] selftest 통과 — ACCEPT/REJECT 전부 기대대로(fail-closed 증명)",
    );
  return fail;
}

import { fileURLToPath } from "node:url";
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = process.argv[2];
  let code;
  if (arg === "--selftest") code = selftest();
  else if (!arg) {
    console.error("사용: node scripts/done-when.mjs <task.json> | --selftest");
    code = 2;
  } else code = validateFile(arg);
  process.exit(code);
}
