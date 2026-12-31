#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const FORBIDDEN =
  /NEXT_PUBLIC_[A-Z0-9_]*(SECRET|KEY|TOKEN|PASSWORD|PRIVATE|CREDENTIAL)/;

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

function runScan(roots) {
  const viol = roots.flatMap((r) => (fs.existsSync(r) ? scan(r) : []));
  if (viol.length) {
    console.error("❌ [public-secrets] NEXT_PUBLIC_ 에 시크릿형 이름 금지:");
    for (const v of viol) console.error(`    ${v.file}:${v.line}  ${v.match}`);
    return 1;
  }
  console.log("✅ [public-secrets] 통과 (공개 번들로 새는 시크릿 이름 없음)");
  return 0;
}

function selftest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "probe-"));
  try {
    const bad = path.join(tmp, "bad");
    const good = path.join(tmp, "good");
    fs.mkdirSync(bad);
    fs.mkdirSync(good);

    fs.writeFileSync(
      path.join(bad, "a.ts"),
      "const k = process.env.NEXT_PUBLIC_API_SECRET;\n",
    );
    fs.writeFileSync(
      path.join(bad, "b.tsx"),
      "const t = process.env.NEXT_PUBLIC_AUTH_TOKEN;\n",
    );

    fs.writeFileSync(
      path.join(good, "c.ts"),
      "const u = process.env.NEXT_PUBLIC_GRAPHQL_URL;\n",
    );

    const caughtBad = scan(bad).length;
    const caughtGood = scan(good).length;

    let fail = 0;
    if (caughtBad !== 2) {
      console.error(
        `❌ selftest: 위반 2건을 잡아야 하는데 ${caughtBad}건 잡음 (검사기가 안 잡는다)`,
      );
      fail = 1;
    }
    if (caughtGood !== 0) {
      console.error(
        `❌ selftest: 정상을 ${caughtGood}건 오탐 (false positive)`,
      );
      fail = 1;
    }
    if (!fail)
      console.log(
        "✅ [probe] selftest 통과 — 위반 2/2 잡고 정상 0 오탐 (검사기가 실제로 작동)",
      );
    return fail;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const mode = process.argv[2];
const code =
  mode === "--selftest"
    ? selftest()
    : runScan(["apps/web/src", "apps/api/src"]);
process.exit(code);
