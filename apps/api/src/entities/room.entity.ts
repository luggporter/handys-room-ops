import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
export class Room {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ unique: true }) number!: string;
  @Column() type!: string;
}
