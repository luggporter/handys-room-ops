import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
export class Reservation {
  @PrimaryGeneratedColumn() id!: number;
  @Column() roomId!: number;
  @Column() guestName!: string;
  @Column({ type: "date" }) checkIn!: string;
  @Column({ type: "date" }) checkOut!: string;
  @Column() status!: string;
}
