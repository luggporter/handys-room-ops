// PR8 (선택) — red-branch fix-forward + 자동 revert 디스패치.
// verify-system(통합 브랜치)이 머지 후 red 가 되면: fix 태스크만 머지 허용 → 상한 소진 시 범인 revert PR 자동 오픈(사람만 머지).
// 정지는 fail-closed(정지 파일 있으면 무조건 멈춤).
//
// ════════════════════════════════════════════════════════════════════════════
// 무인(unattended) 운영은 OFF 다. 이 파일은 어떤 러너/CI/루프에도 연결되어 있지 않다.
// 되돌리기 어려운 자동화(회사 §2) + 외부 쓰기이므로 두 단계 가드를 모두 통과해야만 실제 동작한다:
//   1) RUN_FIX_FORWARD=1  — fix 디스패치/실행 모드 진입 허용
//   2) ALLOW_AUTO_REVERT=1 — 자동 revert PR 오픈까지 허용(1번과 별개의 명시 승인)
// 둘 다 operator 가 수동으로 켜야 한다. 기본(env 없음)은 DRY_RUN: 판정 로직만 출력, 아무 것도 안 함.
// ════════════════════════════════════════════════════════════════════════════
//
// 하드 상한(operator 명시 요구 — 무한 루프/토큰 폭주 차단):
//   MAX_ROUNDS = 3      — fix 시도 라운드 상한. 초과하면 더 돌리지 않고 revert 경로로.
//   MAX_TOKENS_BUDGET   — 라운드당 토큰 예산(budget note). 실제 실행 모드 붙일 때 이 상한에서 중단.
//   라운드 상한을 넘기면 자동 머지는 영구 정지하고 사람 개입을 요구한다(fail-closed).

export const MAX_ROUNDS = 3; // fix 시도 라운드 하드 상한 (무인 루프 bound)
export const MAX_TOKENS_BUDGET = 200_000; // 라운드당 토큰 예산 상한(회사 §3 token 규율). 초과 시 중단.

// 순수 판정 함수. 외부 쓰기/네트워크 없음. 테스트 가능.
//   decideFixForward({ branchRed, fixRounds, stopFilePresent }) → { action, reason }
//   action ∈ "halt" | "none" | "dispatch-fix" | "open-revert"
export function decideFixForward({ branchRed, fixRounds, stopFilePresent }) {
  if (stopFilePresent)
    return {
      action: "halt",
      reason: "stop file present (fail-closed: 정지는 항상 작동)",
    };
  if (!branchRed) return { action: "none", reason: "branch green" };
  if (fixRounds < MAX_ROUNDS)
    return {
      action: "dispatch-fix",
      reason: `red: fix 태스크만 머지 허용 (round ${fixRounds + 1}/${MAX_ROUNDS})`,
    };
  return {
    action: "open-revert",
    reason: `fix ${MAX_ROUNDS}회 상한 소진 → 범인 revert PR 자동 오픈(ALLOW_AUTO_REVERT=1 + 사람만 머지)`,
  };
}

if (process.argv[1] && process.argv[1].endsWith("fix-forward.mjs")) {
  const runFix = process.env.RUN_FIX_FORWARD === "1";
  const allowRevert = process.env.ALLOW_AUTO_REVERT === "1";

  if (!runFix) {
    // 기본 경로: 아무 것도 안 하고 판정 로직만 보여준다(무인 OFF 증명).
    console.log(
      "DRY_RUN: RUN_FIX_FORWARD 미설정 — 실제 fix 디스패치/revert 안 함(🚩 operator 승인 필요).",
    );
    console.log(
      `  하드 상한: MAX_ROUNDS=${MAX_ROUNDS}, MAX_TOKENS_BUDGET=${MAX_TOKENS_BUDGET}`,
    );
    console.log(
      "  자동 revert 는 ALLOW_AUTO_REVERT=1 (RUN_FIX_FORWARD 와 별개 승인) 까지 있어야 동작.",
    );
    // 샘플 판정(상한 경계 포함) 출력 — 실제 부작용 없음.
    for (const rounds of [0, MAX_ROUNDS - 1, MAX_ROUNDS]) {
      const d = decideFixForward({
        branchRed: true,
        fixRounds: rounds,
        stopFilePresent: false,
      });
      console.log(`  round=${rounds}: ${d.action} — ${d.reason}`);
    }
    process.exit(0);
  }

  // 실행 모드(승인됨)라도 revert 는 별도 플래그가 없으면 거부 — fail-closed.
  if (!allowRevert) {
    console.error(
      "RUN_FIX_FORWARD=1 이지만 ALLOW_AUTO_REVERT 미설정 — 자동 revert 금지. fix 디스패치만 가능(미구현).",
    );
    process.exit(1);
  }
  console.error(
    "실행 모드 미구현(승인 후 GitHub API 연동 + MAX_TOKENS_BUDGET 중단 추가). 지금은 DRY_RUN 만 지원.",
  );
  process.exit(1);
}
