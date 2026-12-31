import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";
@Entity()
export class ActionEvent {
  @PrimaryGeneratedColumn() id!: number;
  @Column() impactId!: number;
  @Column() status!: string;
  @Column({ length: 500 }) note!: string;
  @Column() actor!: string;
  @CreateDateColumn() createdAt!: Date;
}
