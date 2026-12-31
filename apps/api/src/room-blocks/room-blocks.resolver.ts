import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { RoomBlocksService } from "./room-blocks.service";
@Resolver()
export class RoomBlocksResolver {
  constructor(private readonly service: RoomBlocksService) {}
  @Query() blocks() {
    return this.service.blocks();
  }
  @Mutation() createBlock(
    @Args("roomId") roomId: number,
    @Args("startDate") startDate: string,
    @Args("endDate") endDate: string,
    @Args("reason") reason: string,
  ) {
    return this.service.create(roomId, startDate, endDate, reason);
  }
  @Mutation() updateBlock(
    @Args("id") id: number,
    @Args("version") version: number,
    @Args("startDate") startDate: string,
    @Args("endDate") endDate: string,
    @Args("reason") reason: string,
  ) {
    return this.service.update(id, version, startDate, endDate, reason);
  }
  @Mutation() updateBlockStatus(
    @Args("id") id: number,
    @Args("version") version: number,
    @Args("status") status: string,
  ) {
    return this.service.setBlockStatus(id, version, status);
  }
}
