import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DataSource } from "typeorm";
import { AppModule } from "./app.module";
import { RoomBlocksService } from "./room-blocks/room-blocks.service";
import { ReservationActionsService } from "./reservation-actions/reservation-actions.service";
import { WorkOrdersService } from "./work-orders/work-orders.service";
import { addDemoData } from "./demo-data";

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const added = await addDemoData(
      app.get(DataSource),
      app.get(RoomBlocksService),
      app.get(WorkOrdersService),
      app.get(ReservationActionsService),
    );
    console.log(`데모 시나리오 ${added}건 추가 완료`);
  } finally {
    await app.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
