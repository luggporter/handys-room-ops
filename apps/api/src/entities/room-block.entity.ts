import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
export class RoomBlock {
  @PrimaryGeneratedColumn() id!: number;
  @Column() roomId!: number;
  @Column({ type: "int", nullable: true }) workId!: number | null;
  @Column({ type: "date" }) startDate!: string;
  @Column({ type: "date" }) endDate!: string;
  @Column({ length: 500 }) reason!: string;
  @Column({ default: "OPEN" }) status!: string;
  @Column({ default: 1 }) version!: number;
  @CreateDateColumn() createdAt!: Date;
}
