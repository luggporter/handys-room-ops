import { Module } from "@nestjs/common";
import { WorkOrdersService } from "./work-orders.service";
import { WorkOrdersResolver } from "./work-orders.resolver";
import { RoomBlocksModule } from "../room-blocks/room-blocks.module";
@Module({
  imports: [RoomBlocksModule],
  providers: [WorkOrdersService, WorkOrdersResolver],
  exports: [WorkOrdersService],
})
export class WorkOrdersModule {}
