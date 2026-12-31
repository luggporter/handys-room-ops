import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { RoomsService } from "./rooms.service";
@Resolver()
export class RoomsResolver {
  constructor(private readonly service: RoomsService) {}
  @Query() rooms() {
    return this.service.rooms();
  }
}
