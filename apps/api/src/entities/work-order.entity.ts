import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
export class WorkOrder {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ length: 20 }) kind!: string;
  @Column({ length: 500 }) reason!: string;
  @Column({ type: "date" }) startDate!: string;
  @Column({ type: "date" }) endDate!: string;
  @Column({ default: "PLANNED" }) status!: string;
  @Column({ default: 1 }) version!: number;
  @CreateDateColumn() createdAt!: Date;
}
