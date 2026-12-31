import { expect, test } from "@playwright/test";

const rooms = [
  { id: 1, number: "1201", type: "디럭스 더블" },
  { id: 2, number: "1202", type: "디럭스 더블" },
  { id: 3, number: "1301", type: "스탠다드 더블" },
];
const reservation = {
  id: 11,
  roomId: 1,
  guestName: "김고객",
  checkIn: "2027-01-01",
  checkOut: "2027-01-03",
  status: "CONFIRMED",
};
const cancelled = {
  id: 12,
  roomId: 2,
  guestName: "이취소",
  checkIn: "2027-01-01",
  checkOut: "2027-01-03",
  status: "CANCELLED",
};

test.beforeEach(async ({ page }) => {
  const impact = {
    id: 21,
    status: "NEEDS_ACTION",
    version: 1,
    active: true,
    reservation,
    events: [] as {
      id: number;
      status: string;
      note: string;
      actor: string;
      createdAt: string;
    }[],
  };
  const block = {
    id: 31,
    roomId: 1,
    workId: null,
    startDate: "2027-01-01",
    endDate: "2027-01-03",
    reason: "온수 점검",
    status: "OPEN",
    version: 1,
    createdAt: "2026-12-30",
    room: rooms[0],
    impacts: [impact],
  };
  await page.route("**/graphql", async (route) => {
    const { query, variables = {} } = route.request().postDataJSON();
    if (/query\s+Dashboard/.test(query)) {
      return route.fulfill({
        json: {
          data: {
            rooms,
            reservations: [reservation, cancelled],
            works: [],
            blocks: [block],
          },
        },
      });
    }
    if (/query\s+PreviewWork/.test(query)) {
      const selected = rooms.filter((room) =>
        variables.roomIds.includes(room.id),
      );
      return route.fulfill({
        json: {
          data: {
            previewWork: selected.map((room) => ({
              room,
              reservations: room.id === 1 ? [reservation] : [],
            })),
          },
        },
      });
    }
    if (/mutation\s+UpdateImpact/.test(query)) {
      impact.status = variables.status;
      impact.version++;
      impact.events.unshift({
        id: 1,
        status: variables.status,
        note: variables.note,
        actor: variables.actor,
        createdAt: "2026-12-30",
      });
      return route.fulfill({
        json: { data: { updateImpact: { id: impact.id } } },
      });
    }
    return route.fulfill({
      status: 400,
      json: { errors: [{ message: "Unexpected GraphQL operation" }] },
    });
  });
});

test("작업 등록에서 층 전체를 선택하고 영향 예약을 확인한다", async ({
  page,
}) => {
  await page.goto("/#works");
  await page
    .getByRole("button", { name: /작업 등록/ })
    .first()
    .click();
  const floor = page
    .locator(".room-floor")
    .filter({ has: page.getByText("12층", { exact: true }) });
  await floor.getByRole("button", { name: "이 층 선택" }).click();
  await expect(floor.locator("input:checked")).toHaveCount(2);
  await page.getByLabel("작업 시작일").fill("2027-01-01");
  await page.getByLabel("작업 종료일").fill("2027-01-03");
  await expect(page.locator(".preview-total")).toContainText("선택 객실 2개");
  await expect(page.locator(".preview-total")).toContainText("영향 예약 1건");
  await expect(page.locator(".preview-panel")).toContainText("김고객");
  await expect(page.locator(".preview-panel")).not.toContainText("이취소");
  await floor.getByRole("button", { name: "선택 해제" }).click();
  await expect(floor.locator("input:checked")).toHaveCount(0);
});

test("예약 목록을 검색하고 영향받는 예약만 필터링한다", async ({ page }) => {
  await page.goto("/#reservations");
  await expect(page.getByText("김고객")).toBeVisible();
  await page.getByLabel("예약 목록 필터").selectOption("affected");
  await expect(page.getByText("김고객")).toBeVisible();
  await expect(page.getByText("이취소")).toHaveCount(0);
  await page.getByLabel("예약 검색").fill("없는 예약");
  await expect(page.getByText("조건에 맞는 예약이 없습니다.")).toBeVisible();
});

test("객실 상세 모달에서 조치를 기록하고 결과를 확인한다", async ({ page }) => {
  await page.goto("/#blocks");
  await page.getByRole("button", { name: "상세 보기" }).click();
  const detail = page.getByRole("dialog", { name: "객실 사용 중지 상세" });
  await expect(detail).toContainText("1201호");
  await expect(detail).toContainText("김고객");
  await detail.getByRole("button", { name: "조치 기록" }).click();
  const action = page.getByRole("dialog", { name: "예약 조치 기록" });
  await action
    .getByPlaceholder("예: 고객에게 대체 객실 안내 완료")
    .fill("고객에게 연락 완료");
  await action.getByRole("button", { name: "기록 저장" }).click();
  await expect(action).toBeHidden();
  await expect(detail).toContainText("고객에게 연락 완료");
  await detail.getByRole("button", { name: "상세 닫기" }).click();
  await expect(detail).toBeHidden();
});
