import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Order } from '../orders/order.entity';

@Entity('tables')
@Index('idx_tables_code', ['code'], { unique: true })
@Index('idx_tables_is_active', ['isActive'])
@Index('idx_tables_allow_orders', ['allowOrders'])
export class Table {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  name: string;

  @Column({ type: 'varchar', length: 5, unique: true })
  code: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: true })
  allowOrders: boolean;

  @OneToMany(() => Order, (order) => order.table)
  orders: Order[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
