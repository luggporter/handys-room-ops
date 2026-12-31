import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Room } from "../entities";
@Injectable()
export class RoomsService {
  constructor(private readonly db: DataSource) {}
  async rooms() {
    return this.db.getRepository(Room).find({ order: { number: "ASC" } });
  }
}
