import { test } from "node:test";
import assert from "node:assert/strict";
import { overlaps, validateAction, validatePeriod } from "./domain";
test("숙박과 중지 기간이 겹치는 경우", () =>
  assert.equal(
    overlaps("2026-05-10", "2026-05-12", "2026-05-11", "2026-05-14"),
    true,
  ));
test("종료일과 시작일이 같으면 겹치지 않는다", () =>
  assert.equal(
    overlaps("2026-05-10", "2026-05-12", "2026-05-12", "2026-05-14"),
    false,
  ));
test("포함 관계와 같은 기간도 겹친다", () => {
  assert.equal(
    overlaps("2026-05-10", "2026-05-15", "2026-05-11", "2026-05-12"),
    true,
  );
  assert.equal(
    overlaps("2026-05-10", "2026-05-12", "2026-05-10", "2026-05-12"),
    true,
  );
});
test("유효하지 않은 날짜와 0박은 거부한다", () => {
  assert.throws(() => validatePeriod("2026-02-30", "2026-03-02"));
  assert.throws(() => validatePeriod("2026-05-10", "2026-05-10"));
});
test("알 수 없는 상태와 빈 조치 메모는 거부한다", () => {
  assert.throws(() => validateAction("OTHER", "메모"));
  assert.throws(() => validateAction("DONE", "  "));
});
