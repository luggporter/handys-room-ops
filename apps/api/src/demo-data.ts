import { DataSource } from "typeorm";
import { RoomBlocksService } from "./room-blocks/room-blocks.service";
import { ReservationActionsService } from "./reservation-actions/reservation-actions.service";
import { WorkOrdersService } from "./work-orders/work-orders.service";
import { Reservation, Room, RoomBlock, WorkOrder } from "./entities";

export async function addDemoData(
  db: DataSource,
  blocks: RoomBlocksService,
  works: WorkOrdersService,
  actions: ReservationActionsService,
) {
  const day = (offset: number) => {
    const dateInKorea = new Date(Date.now() + 9 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const [year, month, date] = dateInKorea.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, date + offset))
      .toISOString()
      .slice(0, 10);
  };
  const cases = [
    {
      room: "1102",
      type: "스탠다드 트윈",
      start: 0,
      end: 3,
      reason: "에어컨 냉방 불량으로 부품 교체가 필요합니다.",
      guests: [
        {
          name: "한서*",
          start: 0,
          end: 2,
          steps: [
            {
              status: "IN_PROGRESS",
              note: "시설팀에 점검 요청하고 고객에게 확인 중이라고 안내했습니다.",
              actor: "김지은",
            },
          ],
        },
        { name: "박도*", start: 2, end: 4, steps: [] },
      ],
    },
    {
      room: "801",
      type: "스탠다드 더블",
      start: 1,
      end: 4,
      reason: "도어락 오류로 출입이 어려워 점검 중입니다.",
      guests: [
        {
          name: "윤하*",
          start: 1,
          end: 3,
          steps: [
            {
              status: "IN_PROGRESS",
              note: "대체 객실 가능 여부를 확인하고 있습니다.",
              actor: "이민준",
            },
          ],
        },
        { name: "서준*", start: 3, end: 5, steps: [] },
        { name: "홍수*", start: 1, end: 2, steps: [], cancelled: true },
      ],
    },
    {
      room: "1204",
      type: "디럭스 트윈",
      start: 2,
      end: 5,
      reason: "온수 설비 정기 점검으로 객실 사용을 중지합니다.",
      guests: [
        {
          name: "최다*",
          start: 2,
          end: 4,
          steps: [
            {
              status: "IN_PROGRESS",
              note: "고객에게 점검 상황을 안내했습니다.",
              actor: "박서연",
            },
            {
              status: "DONE",
              note: "동일 유형 대체 객실로 안내를 마쳤습니다.",
              actor: "박서연",
            },
          ],
        },
        {
          name: "정유*",
          start: 4,
          end: 6,
          steps: [
            {
              status: "IN_PROGRESS",
              note: "체크인 전 고객 연락을 시도하고 있습니다.",
              actor: "박서연",
            },
          ],
        },
      ],
    },
    {
      room: "1501",
      type: "스위트",
      start: -3,
      end: 1,
      reason: "욕실 배수 점검을 완료하고 객실 상태를 확인했습니다.",
      resolved: true,
      guests: [
        {
          name: "오세*",
          start: -2,
          end: 1,
          steps: [
            {
              status: "DONE",
              note: "수리 완료 후 고객에게 정상 이용 가능함을 안내했습니다.",
              actor: "김지은",
            },
          ],
        },
      ],
    },
    {
      room: "1005",
      type: "스탠다드 더블",
      start: 4,
      end: 6,
      reason: "창문 잠금장치 파손으로 안전 점검이 예정되어 있습니다.",
      guests: [
        { name: "배지*", start: 4, end: 5, steps: [] },
        { name: "문채*", start: 5, end: 7, steps: [] },
      ],
    },
    {
      room: "1402",
      type: "디럭스 더블",
      start: 5,
      end: 7,
      reason: "퇴실 후 벽면 보수 예정입니다. 해당 기간 예약은 없습니다.",
      guests: [],
    },
  ];
  let added = 0;
  for (const scenario of cases) {
    if (
      await db.getRepository(RoomBlock).findOneBy({ reason: scenario.reason })
    )
      continue;
    let room = await db
      .getRepository(Room)
      .findOneBy({ number: scenario.room });
    if (!room)
      room = await db
        .getRepository(Room)
        .save({ number: scenario.room, type: scenario.type });
    const reservations: Reservation[] = [];
    for (const guest of scenario.guests) {
      reservations.push(
        await db.getRepository(Reservation).save({
          roomId: room.id,
          guestName: guest.name,
          checkIn: day(guest.start),
          checkOut: day(guest.end),
          status:
            "cancelled" in guest && guest.cancelled ? "CANCELLED" : "CONFIRMED",
        }),
      );
    }
    const block = await blocks.create(
      room.id,
      day(scenario.start),
      day(scenario.end),
      scenario.reason,
    );
    for (let index = 0; index < scenario.guests.length; index++) {
      const impact = block.impacts.find(
        (i) => i.reservationId === reservations[index].id,
      );
      if (!impact) continue;
      let version = impact.version;
      for (const step of scenario.guests[index].steps) {
        const result = await actions.action(
          impact.id,
          version,
          step.status,
          step.note,
          step.actor,
        );
        version = result.version;
      }
    }
    if ("resolved" in scenario && scenario.resolved)
      await blocks.setBlockStatus(block.id, block.version, "RESOLVED");
    added++;
  }
  const workReason = "12층 공용 온수 배관 정기 점검";
  if (!(await db.getRepository(WorkOrder).findOneBy({ reason: workReason }))) {
    const workRooms: Room[] = [];
    for (const number of ["1201", "1202"]) {
      let room = await db.getRepository(Room).findOneBy({ number });
      if (!room)
        room = await db
          .getRepository(Room)
          .save({ number, type: "디럭스 더블" });
      workRooms.push(room);
    }
    await db.getRepository(Reservation).save([
      {
        roomId: workRooms[0].id,
        guestName: "김나*",
        checkIn: day(1),
        checkOut: day(3),
        status: "CONFIRMED",
      },
      {
        roomId: workRooms[1].id,
        guestName: "이주*",
        checkIn: day(3),
        checkOut: day(5),
        status: "CONFIRMED",
      },
      {
        roomId: workRooms[1].id,
        guestName: "최하*",
        checkIn: day(4),
        checkOut: day(6),
        status: "CONFIRMED",
      },
      {
        roomId: workRooms[0].id,
        guestName: "서유*",
        checkIn: day(2),
        checkOut: day(3),
        status: "CANCELLED",
      },
    ]);
    await works.createWork(
      workRooms.map((r) => r.id),
      "INSPECTION",
      day(2),
      day(4),
      workReason,
    );
    added++;
  }

  const existing = new Set(
    (await db.getRepository(Room).find()).map((room) => room.number),
  );
  const missing: { number: string; type: string }[] = [];
  for (let floor = 8; floor <= 15; floor++) {
    for (let unit = 1; unit <= 10; unit++) {
      const number = `${floor}${String(unit).padStart(2, "0")}`;
      if (!existing.has(number))
        missing.push({
          number,
          type:
            floor === 15
              ? "스위트"
              : floor >= 12
                ? "디럭스 더블"
                : "스탠다드 더블",
        });
    }
  }
  if (missing.length) await db.getRepository(Room).save(missing);
  return added;
}
