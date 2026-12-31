import { Module } from "@nestjs/common";
import { RoomBlocksService } from "./room-blocks.service";
import { RoomBlocksResolver } from "./room-blocks.resolver";
@Module({
  providers: [RoomBlocksService, RoomBlocksResolver],
  exports: [RoomBlocksService],
})
export class RoomBlocksModule {}
