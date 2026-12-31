import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Reservation } from "../entities";
@Injectable()
export class ReservationsService {
  constructor(private readonly db: DataSource) {}
  async reservations() {
    return this.db
      .getRepository(Reservation)
      .find({ order: { checkIn: "ASC", id: "ASC" } });
  }
}
