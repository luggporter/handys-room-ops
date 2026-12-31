#!/usr/bin/env node

// 커스텀 규칙: NEXT_PUBLIC_ 접두사에 시크릿형 이름(SECRET/KEY/TOKEN/...)을 붙이면
// 공개 클라이언트 번들로 새므로 금지. 세 가지 모드:
//   (기본)       node scripts/check-public-secrets.mjs            → apps/{web,api}/src 스캔 (allowlist 적용)
//   --selftest   node scripts/check-public-secrets.mjs --selftest → 실제 probes 디렉터리로 자가검증
//   --probe      node scripts/check-public-secrets.mjs --probe    → probes 디렉터리만 스캔(bad fail / good clean 단언)
//
// allowlist: scripts/check-public-secrets.allow.json 의 "allow": ["파일경로:매치"] 항목만 유예.
//   유예는 기존 부채 점진 상환용. 새 위반을 여기 추가하지 말 것.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FORBIDDEN =
  /NEXT_PUBLIC_[A-Z0-9_]*(SECRET|KEY|TOKEN|PASSWORD|PRIVATE|CREDENTIAL)/;

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROBES_DIR = path.join(SCRIPT_DIR, "check-public-secrets-probes");
const ALLOW_FILE = path.join(SCRIPT_DIR, "check-public-secrets.allow.json");

function loadAllow() {
  try {
    const obj = JSON.parse(fs.readFileSync(ALLOW_FILE, "utf8"));
    return new Set(Array.isArray(obj.allow) ? obj.allow : []);
  } catch {
    return new Set();
  }
}

function scan(dir) {
  const out = [];
  const skip = new Set(["node_modules", ".next", "dist", ".git", "generated"]);
  const walk = (d) => {
    let entries;
    try {
      entries = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (skip.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(e.name)) {
        const text = fs.readFileSync(p, "utf8");
        text.split("\n").forEach((line, i) => {
          const m = line.match(FORBIDDEN);
          if (m) out.push({ file: p, line: i + 1, match: m[0] });
        });
      }
    }
  };
  walk(dir);
  return out;
}

// allowlist 로 유예된 항목 제거. 키는 "파일경로:매치문자열"(파일경로는 cwd 상대).
function applyAllow(viol, allow) {
  if (!allow.size) return viol;
  return viol.filter((v) => {
    const rel = path.relative(process.cwd(), v.file);
    return (
      !allow.has(`${rel}:${v.match}`) && !allow.has(`${v.file}:${v.match}`)
    );
  });
}

function runScan(roots) {
  const allow = loadAllow();
  const raw = roots.flatMap((r) => (fs.existsSync(r) ? scan(r) : []));
  const viol = applyAllow(raw, allow);
  const grandfathered = raw.length - viol.length;
  if (viol.length) {
    console.error("❌ [public-secrets] NEXT_PUBLIC_ 에 시크릿형 이름 금지:");
    for (const v of viol) console.error(`    ${v.file}:${v.line}  ${v.match}`);
    return 1;
  }
  const extra = grandfathered
    ? ` (allowlist 유예 ${grandfathered}건 — 점진 상환 대상)`
    : "";
  console.log(
    `✅ [public-secrets] 통과 (공개 번들로 새는 시크릿 이름 없음)${extra}`,
  );
  return 0;
}

// probes 디렉터리로 검사기 자체를 검증: bad 는 반드시 잡고 good 은 절대 안 잡아야 한다.
function probe() {
  if (!fs.existsSync(PROBES_DIR)) {
    console.error(`❌ [probe] probes 디렉터리 없음: ${PROBES_DIR}`);
    return 1;
  }
  const all = scan(PROBES_DIR);
  const bad = all.filter((v) => v.file.endsWith("bad.ts"));
  const good = all.filter((v) => v.file.endsWith("good.ts"));

  let fail = 0;
  if (bad.length !== 2) {
    console.error(
      `❌ [probe] bad.ts 위반 2건을 잡아야 하는데 ${bad.length}건 (검사기가 안 잡는다)`,
    );
    fail = 1;
  }
  if (good.length !== 0) {
    console.error(
      `❌ [probe] good.ts 를 ${good.length}건 오탐 (false positive)`,
    );
    fail = 1;
  }
  if (!fail)
    console.log(
      "✅ [probe] bad.ts 2/2 잡고 good.ts 0 오탐 (검사기가 실제로 작동)",
    );
  return fail;
}

const mode = process.argv[2];
let code;
if (mode === "--selftest" || mode === "--probe") {
  code = probe(); // selftest 와 probe 는 동일 — 실제 probes 디렉터리가 단일 진실원천
} else {
  code = runScan(["apps/web/src", "apps/api/src"]);
}
process.exit(code);
