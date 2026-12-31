export const labels: Record<string, string> = {
  NEEDS_ACTION: "확인 필요",
  IN_PROGRESS: "조치 중",
  DONE: "조치 완료",
};
export const pretty = (date: string) => date.replaceAll("-", ".");
