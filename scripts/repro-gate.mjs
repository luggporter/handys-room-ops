// PR3+ — reproduction gate (fail-without 테스트). repro-check.mjs 의 "변경 전 실패" 절반을 실제로 구현한다.
// 변경이 "진짜 의미 있나" 증명: 새 테스트가 merge-base(변경 전)에서 실패하고 head(변경 후)에서 통과해야 한다.
// 그냥 통과만 하는 "공허(vacuous)" 변경을 걸러낸다.
//
//   node scripts/repro-gate.mjs "<test command>" [baseRef]
//   예: node scripts/repro-gate.mjs "npm run test -w api" verify-system
//   기본 testCmd = "npm run test -w api", 기본 baseRef = "verify-system"
//
// repro-check.mjs 와의 관계: repro-check 는 done_when 계약(repro:true + named test 존재 + head green)을
//   검사하는 "계약 게이트"로 유지한다(AGENTS.md 문서화됨). 이 repro-gate 는 그 DRAFT 였던
//   "변경 전 실패"를 git worktree 로 실제 실행해 보강하는 "실행 게이트"다. 둘은 상호보완이며 중복 아님.
//
// ⚠️ git worktree 를 임시 생성/제거한다. 공유 브랜치에 쓰지 않고 detach 체크아웃만 한다(읽기 성격).
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const testCmd = process.argv[2] || "npm run test -w api";
const baseRef = process.argv[3] || "verify-system";

function sh(cmd, opts = {}) {
  return execSync(cmd, { stdio: "pipe", encoding: "utf8", ...opts });
}
function testPasses(cwd) {
  try {
    execSync(testCmd, { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

// 1) head(현재 트리)에서 통과?
const headPass = testPasses(process.cwd());

// 2) base 코드 + 현재 테스트 파일로 실패?  → git worktree 로 base 체크아웃 후, 변경된 테스트 파일만 덮어씀
let baseFail = null;
const wt = fs.mkdtempSync(path.join(os.tmpdir(), "repro-"));
try {
  const mergeBase = sh(`git merge-base ${baseRef} HEAD`).trim();
  sh(`git worktree add --detach "${wt}" ${mergeBase}`);
  // 변경된 테스트/스펙 파일을 head 버전으로 덮어써 "새 테스트 vs 옛 코드" 를 만든다
  const changed = sh(
    `git diff --name-only ${mergeBase} HEAD -- "*.test.*" "*.spec.*"`,
  )
    .split("\n")
    .filter(Boolean);
  for (const f of changed) {
    const content = sh(`git show HEAD:${f}`);
    fs.mkdirSync(path.join(wt, path.dirname(f)), { recursive: true });
    fs.writeFileSync(path.join(wt, f), content);
  }
  baseFail = !testPasses(wt); // base 코드에서 새 테스트가 실패해야 true
} catch (e) {
  console.error("repro-gate 실행 오류:", e.message);
} finally {
  try {
    sh(`git worktree remove --force "${wt}"`);
  } catch {}
}

console.log(`head 통과: ${headPass} / base 실패(fail-without): ${baseFail}`);
if (headPass && baseFail) {
  console.log("✅ repro 통과 — 변경이 load-bearing");
  process.exit(0);
}
console.error(
  "❌ repro 미통과 — head 통과 && base 실패 여야 함(공허한 변경 의심)",
);
process.exit(1);
