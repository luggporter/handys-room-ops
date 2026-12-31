import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { TypeOrmModule } from "@nestjs/typeorm";
import { join } from "path";
import { databaseOptions } from "./config/database";
import { RoomsModule } from "./rooms/rooms.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { RoomBlocksModule } from "./room-blocks/room-blocks.module";
import { WorkOrdersModule } from "./work-orders/work-orders.module";
import { ReservationActionsModule } from "./reservation-actions/reservation-actions.module";

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      typePaths: [join(__dirname, "schema.graphql")],
      sortSchema: true,
    }),
    TypeOrmModule.forRoot(databaseOptions),
    RoomsModule,
    ReservationsModule,
    RoomBlocksModule,
    WorkOrdersModule,
    ReservationActionsModule,
  ],
})
export class AppModule {}
