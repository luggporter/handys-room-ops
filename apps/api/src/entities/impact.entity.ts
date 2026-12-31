import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
@Index(["blockId", "reservationId"], { unique: true })
export class Impact {
  @PrimaryGeneratedColumn() id!: number;
  @Column() blockId!: number;
  @Column() reservationId!: number;
  @Column({ default: "NEEDS_ACTION" }) status!: string;
  @Column({ default: 1 }) version!: number;
}
