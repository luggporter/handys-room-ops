import { Module } from "@nestjs/common";
import { ReservationActionsService } from "./reservation-actions.service";
import { ReservationActionsResolver } from "./reservation-actions.resolver";
import { RoomBlocksModule } from "../room-blocks/room-blocks.module";
@Module({
  imports: [RoomBlocksModule],
  providers: [ReservationActionsService, ReservationActionsResolver],
  exports: [ReservationActionsService],
})
export class ReservationActionsModule {}
