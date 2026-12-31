// PR6 — 머지 판정 "순수 함수". 모델은 hold 만, 승인은 코드가 결정론적으로 한다.
// 입력(여러 소스)을 받아 머지 가부를 계산한다. verdict 없거나 필수체크 비면 fail-closed(보류).
//
//   import { mergeDecision } from "./merge-decision.mjs";
//   mergeDecision(input) → { merge: boolean, reasons: string[] }
//
// input = {
//   requiredChecks: [{ name, status: "pass"|"fail"|"pending" }],  // CI 필수체크(type-check/arch/verify/gitleaks)
//   repro: "pass"|"fail"|"none",                                  // PR3 repro 게이트 결과
//   verdict: { patch_correct, test_correct, confidence:"high"|"medium"|"low", unread?:string[] } | null,  // PR5 독립평가자
//   risk: "normal"|"high",                                        // money/auth/secrets 변경이면 "high"
// }
//
// 순수 함수 — 외부 쓰기/네트워크/토큰 비용 없음. 자동 머지에 쓰려면 호출부가 operator 승인 게이트를 별도로 둔다.

export function mergeDecision(input) {
  const i = input || {};
  const reasons = [];

  // 1) 필수 체크: 하나도 없으면 "영원히 ready 아님"(설정 실수로 무검증 머지 방지)
  const checks = Array.isArray(i.requiredChecks) ? i.requiredChecks : [];
  if (checks.length === 0)
    reasons.push("no required checks configured: never ready (fail-closed)");
  for (const c of checks) {
    if (!c || c.status !== "pass")
      reasons.push(
        `required check not green: ${c?.name ?? "?"}=${c?.status ?? "missing"}`,
      );
  }

  // 2) repro 게이트(변경이 load-bearing 임을 증명): pass 아니면 보류
  if (i.repro !== "pass")
    reasons.push(`repro gate not passed: ${i.repro ?? "none"}`);

  // 3) 평가자 verdict — hold only. 없으면 fail-closed.
  const v = i.verdict;
  if (!v) {
    reasons.push("no evaluator verdict (fail-closed)");
  } else {
    if (!v.patch_correct) reasons.push("evaluator did not approve the patch");
    if (!v.test_correct) reasons.push("evaluator doubts the test");
    if (v.confidence !== "high")
      reasons.push(`evaluator confidence ${v.confidence ?? "unknown"}`);
    if (Array.isArray(v.unread) && v.unread.length)
      reasons.push(`evaluator did not read ${v.unread.join(", ")}`);
  }

  // 4) 고위험(money/auth/secrets): risk 는 올릴 수만 있고, 높으면 항상 사람 대기
  if (i.risk === "high")
    reasons.push(
      "high-risk change (money/auth/secrets): human approval required",
    );

  return { merge: reasons.length === 0, reasons };
}
