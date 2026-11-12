import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Category } from '../categories/category.entity';

@Entity('menu_items')
@Index('idx_menu_items_is_available', ['isAvailable'])
@Index('idx_menu_items_category_id', ['categoryId'])
export class MenuItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ nullable: true, type: 'text' })
  ingredients: string;

  @Column({ type: 'decimal', precision: 12, scale: 0 })
  price: number;

  @Column({ nullable: true })
  image: string;

  @Column({ nullable: true })
  imagePublicId: string;

  @Column()
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.menuItems, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
