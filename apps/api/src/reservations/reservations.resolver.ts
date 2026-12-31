import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { ReservationsService } from "./reservations.service";
@Resolver()
export class ReservationsResolver {
  constructor(private readonly service: ReservationsService) {}
  @Query() reservations() {
    return this.service.reservations();
  }
}
