export async function drive(page, baseUrl, { step }) {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
  step("홈 로드됨");

  await page
    .getByRole("heading", { name: "운영 현황" })
    .first()
    .waitFor({ state: "visible", timeout: 10000 });
  step("페이지 제목 '운영 현황' 렌더됨 (1440·390 공통)");

  const body = await page.locator("body").innerText();
  const crashMarkers = [
    "Application error",
    "Unhandled Runtime Error",
    "This page could not be found",
    "500",
  ];
  for (const m of crashMarkers) {
    if (body.includes(m)) {
      throw new Error(`crash 지표 발견: "${m}"`);
    }
  }
  step("crash 지표 없음 (Application error / 런타임 오버레이 부재)");

  const overlay = await page.locator("nextjs-portal").count();
  if (overlay > 0) throw new Error("Next.js 에러 오버레이(nextjs-portal) 존재");
  step("Next 에러 오버레이 DOM 부재");
}
