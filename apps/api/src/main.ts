import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { RoomBlocksService } from "./room-blocks/room-blocks.service";
import { ReservationActionsService } from "./reservation-actions/reservation-actions.service";
import { WorkOrdersService } from "./work-orders/work-orders.service";
import { DataSource } from "typeorm";
import { Room, Reservation } from "./entities";
import { addDemoData } from "./demo-data";
async function main() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.WEB_ORIGIN || "http://localhost:3301" });
  const db = app.get(DataSource);
  if ((await db.getRepository(Room).count()) === 0) {
    const rooms = await db.getRepository(Room).save([
      { number: "801", type: "스탠다드 더블" },
      { number: "1203", type: "디럭스 더블" },
      { number: "1204", type: "디럭스 트윈" },
      { number: "1501", type: "스위트" },
    ]);
    const today = new Date();
    const day = (n: number) => {
      const d = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate() + n,
        ),
      );
      return d.toISOString().slice(0, 10);
    };
    await db.getRepository(Reservation).save([
      {
        roomId: rooms[1].id,
        guestName: "김지*",
        checkIn: day(0),
        checkOut: day(2),
        status: "CONFIRMED",
      },
      {
        roomId: rooms[1].id,
        guestName: "이서*",
        checkIn: day(2),
        checkOut: day(4),
        status: "CONFIRMED",
      },
      {
        roomId: rooms[1].id,
        guestName: "박민*",
        checkIn: day(4),
        checkOut: day(6),
        status: "CONFIRMED",
      },
      {
        roomId: rooms[1].id,
        guestName: "정하*",
        checkIn: day(0),
        checkOut: day(3),
        status: "CANCELLED",
      },
      {
        roomId: rooms[2].id,
        guestName: "최지*",
        checkIn: day(1),
        checkOut: day(3),
        status: "CONFIRMED",
      },
    ]);
    await app
      .get(RoomBlocksService)
      .create(
        rooms[1].id,
        day(1),
        day(4),
        "욕실 누수로 긴급 보수가 필요합니다.",
      );
    await addDemoData(
      db,
      app.get(RoomBlocksService),
      app.get(WorkOrdersService),
      app.get(ReservationActionsService),
    );
  }
  const port = Number(process.env.PORT || 4407);
  await app.listen(port);
  console.log(`GraphQL: http://localhost:${port}/graphql`);
}
main();
