export type ActionStatus = "NEEDS_ACTION" | "IN_PROGRESS" | "DONE";
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function validatePeriod(start: string, end: string): void {
  if (!validDate(start) || !validDate(end) || start >= end)
    throw new Error("종료일은 시작일보다 늦은 유효한 날짜여야 합니다.");
}
export function overlaps(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}
export function validateAction(
  status: string,
  note: string,
): asserts status is ActionStatus {
  if (!["NEEDS_ACTION", "IN_PROGRESS", "DONE"].includes(status))
    throw new Error("올바르지 않은 조치 상태입니다.");
  if (!note.trim() || note.trim().length > 500)
    throw new Error("조치 내용을 1자 이상 500자 이하로 입력해 주세요.");
}
