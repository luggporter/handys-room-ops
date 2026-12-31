import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { WorkOrdersService } from "./work-orders.service";
@Resolver()
export class WorkOrdersResolver {
  constructor(private readonly service: WorkOrdersService) {}
  @Query() works() {
    return this.service.works();
  }
  @Query() previewWork(
    @Args("roomIds") roomIds: number[],
    @Args("startDate") startDate: string,
    @Args("endDate") endDate: string,
  ) {
    return this.service.previewWork(roomIds, startDate, endDate);
  }
  @Mutation() createWork(
    @Args("roomIds") roomIds: number[],
    @Args("kind") kind: string,
    @Args("startDate") startDate: string,
    @Args("endDate") endDate: string,
    @Args("reason") reason: string,
  ) {
    return this.service.createWork(roomIds, kind, startDate, endDate, reason);
  }
  @Mutation() updateWorkStatus(
    @Args("id") id: number,
    @Args("version") version: number,
    @Args("status") status: string,
  ) {
    return this.service.setWorkStatus(id, version, status);
  }
}
