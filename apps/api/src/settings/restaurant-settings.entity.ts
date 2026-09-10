import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
} from 'typeorm';

@Entity('restaurant_settings')
export class RestaurantSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'رستوران من' })
  restaurantName: string;

  @Column({ nullable: true })
  logo: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true, type: 'text' })
  address: string;

  @Column({ type: 'jsonb', default: [] })
  workingHours: { day: number; open: string; close: string; isClosed: boolean }[];

  @Column({ default: true })
  orderingEnabled: boolean;

  @Column({ default: true })
  onlinePaymentEnabled: boolean;

  @Column({ default: true })
  posPaymentEnabled: boolean;

  @UpdateDateColumn()
  updatedAt: Date;
}
