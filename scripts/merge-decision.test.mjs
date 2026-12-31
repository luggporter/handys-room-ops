// PR6 머지 판정 진리표 테스트.  node --test scripts/merge-decision.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mergeDecision } from "./merge-decision.mjs";

const okChecks = [
  { name: "type-check", status: "pass" },
  { name: "verify", status: "pass" },
];
const okVerdict = {
  patch_correct: true,
  test_correct: true,
  confidence: "high",
  unread: [],
};
const allGood = {
  requiredChecks: okChecks,
  repro: "pass",
  verdict: okVerdict,
  risk: "normal",
};

test("전부 양호 → 머지", () => {
  assert.equal(mergeDecision(allGood).merge, true);
});

test("필수 체크 0개 → 영원히 보류(fail-closed)", () => {
  const r = mergeDecision({ ...allGood, requiredChecks: [] });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join("|"), /never ready/);
});

test("체크 하나 실패 → 보류", () => {
  const r = mergeDecision({
    ...allGood,
    requiredChecks: [{ name: "verify", status: "fail" }],
  });
  assert.equal(r.merge, false);
});

test("verdict 없음 → 보류(fail-closed)", () => {
  const r = mergeDecision({ ...allGood, verdict: null });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join("|"), /no evaluator verdict/);
});

test("confidence high 아님 → 보류", () => {
  const r = mergeDecision({
    ...allGood,
    verdict: { ...okVerdict, confidence: "medium" },
  });
  assert.equal(r.merge, false);
});

test("평가자 안 읽은 파일 → 보류", () => {
  const r = mergeDecision({
    ...allGood,
    verdict: { ...okVerdict, unread: ["apps/api/src/x.ts"] },
  });
  assert.equal(r.merge, false);
});

test("repro 미통과 → 보류", () => {
  assert.equal(mergeDecision({ ...allGood, repro: "none" }).merge, false);
});

test("고위험(money/auth/secrets) → 사람 대기(보류)", () => {
  const r = mergeDecision({ ...allGood, risk: "high" });
  assert.equal(r.merge, false);
  assert.match(r.reasons.join("|"), /human approval/);
});
