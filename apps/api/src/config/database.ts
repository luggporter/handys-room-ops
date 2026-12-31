import { TypeOrmModuleOptions } from "@nestjs/typeorm";
import {
  ActionEvent,
  Impact,
  Reservation,
  Room,
  RoomBlock,
  WorkOrder,
} from "../entities";

export const databaseOptions: TypeOrmModuleOptions = {
  type: "mysql",
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3317),
  username: process.env.DB_USER || "roomops",
  password: process.env.DB_PASSWORD || "roomops",
  database: process.env.DB_NAME || "room_ops",
  entities: [Room, Reservation, RoomBlock, Impact, ActionEvent, WorkOrder],
  synchronize: true,
  timezone: "Z",
  extra: { allowPublicKeyRetrieval: true },
};
