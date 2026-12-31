// PR5 — 독립 평가자. 두 가지를 강제한다:
//  (1) 작성자 ≠ 평가자: 코드 짠 모델과 평가한 모델이 달라야 한다(승인 편향 제거).
//  (2) 평가자는 done 을 "반증"하라: done_when 계약 대비 patch/test 정확성을 채점 → verdict.
//
// 멀티모델 정책 매핑(회사 memory): 작성=Claude → 평가=Codex(비-Anthropic). verdict 는 merge-decision.mjs 입력이 된다.
//
// ⚠️ 스캐폴드 + 🚩비용 게이트(회사 §3 토큰 규율): 실제 Codex 호출은 PR 당 토큰이 지속 발생하므로
//    RUN_EVALUATOR=1 일 때만 실호출. 기본은 드라이런(mock verdict 반환, 토큰 0). operator 승인 후 활성화.

export function assertJudgeDiffers(authorModel, judgeModel) {
  if (!authorModel || !judgeModel || authorModel === judgeModel) {
    throw new Error(
      `평가자는 작성자와 달라야 함(assertJudgeDiffers): author=${authorModel} judge=${judgeModel}`,
    );
  }
}

// verdict 스키마(merge-decision 의 verdict 입력과 일치):
//   { patch_correct: boolean, test_correct: boolean, confidence: "high"|"medium"|"low", unread?: string[] }
const EVAL_PROMPT = (
  diff,
  doneWhen,
) => `너는 독립 심판이다. 아래 변경이 "done" 이라는 주장을 반증하려 시도하라.
done_when 계약: ${JSON.stringify(doneWhen)}
변경 diff:
${diff}

각 done_when 조건이 실제로 충족됐는지 적대적으로 검토하고, 아래 JSON 만 출력하라:
{"patch_correct": <bool>, "test_correct": <bool>, "confidence": "high|medium|low", "unread": [<안 읽은 중요 파일>]}
확신 없으면 confidence 를 낮추고 patch_correct=false 로 보수적으로 판정하라.`;

export async function evaluate({
  diff,
  doneWhen,
  authorModel = "claude",
  judgeModel = "codex",
}) {
  assertJudgeDiffers(authorModel, judgeModel); // (1) 강제

  if (process.env.RUN_EVALUATOR !== "1") {
    // 드라이런: 토큰 0. merge-decision 이 fail-closed 되도록 보수적 mock(confidence:low, patch_correct:false).
    return {
      dryRun: true,
      note: "RUN_EVALUATOR=1 아니면 실호출 안 함(🚩Codex 토큰비용, operator 승인 필요)",
      prompt: EVAL_PROMPT(diff, doneWhen).slice(0, 120) + "…",
      verdict: {
        patch_correct: false,
        test_correct: false,
        confidence: "low",
        unread: [],
      },
    };
  }

  // 실호출: Codex CLI 로 심판(작성이 Claude 였으니 평가는 Codex).
  // TODO(승인 후): codex 실행 바이너리/플래그 확정. 아래는 예시 골격.
  const { execSync } = await import("node:child_process");
  const out = execSync(`codex exec --model gpt-5 -`, {
    input: EVAL_PROMPT(diff, doneWhen),
    encoding: "utf8",
  });
  const m = out.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("평가자 응답에서 verdict JSON 추출 실패");
  return JSON.parse(m[0]); // → merge-decision.mjs 의 verdict 입력
}

// CLI: env 없이 실행하면 드라이런 결과(mock verdict)만 출력하고 토큰을 쓰지 않음을 증명한다.
if (process.argv[1] && process.argv[1].endsWith("evaluate.mjs")) {
  const run = process.env.RUN_EVALUATOR === "1";
  evaluate({
    diff: "(no diff supplied — CLI smoke)",
    doneWhen: [{ test: "example" }],
  })
    .then((r) => {
      if (!run) {
        console.log(
          "DRY_RUN: RUN_EVALUATOR 미설정 — Codex 실호출 안 함(토큰 0). mock verdict:",
        );
      }
      console.log(JSON.stringify(r, null, 2));
      process.exit(0);
    })
    .catch((e) => {
      console.error("evaluate 오류:", e.message);
      process.exit(1);
    });
}
