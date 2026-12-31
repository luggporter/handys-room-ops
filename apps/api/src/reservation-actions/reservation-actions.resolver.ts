import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { ReservationActionsService } from "./reservation-actions.service";
@Resolver()
export class ReservationActionsResolver {
  constructor(private readonly service: ReservationActionsService) {}
  @Mutation() updateImpact(
    @Args("id") id: number,
    @Args("version") version: number,
    @Args("status") status: string,
    @Args("note") note: string,
    @Args("actor") actor: string,
  ) {
    return this.service.action(id, version, status, note, actor);
  }
}
