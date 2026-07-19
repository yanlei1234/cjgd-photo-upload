import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../user/user.entity';

@Entity('photo_records')
export class PhotoRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User, (user) => user.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'image_url', type: 'longtext' })
  imageUrl: string;

  @Column({ name: 'thumbnail_url', type: 'longtext', nullable: true })
  thumbnailUrl: string;

  @Column({ type: 'text', nullable: true })
  remark: string;

  @Column({ nullable: true, length: 256 })
  location: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: number;

  @Column({ name: 'step1_time', type: 'datetime', nullable: true, comment: '步骤1完成时间' })
  step1Time: Date;

  @Column({ name: 'step2_time', type: 'datetime', nullable: true, comment: '步骤2完成时间' })
  step2Time: Date;

  @Column({ name: 'step3_time', type: 'datetime', nullable: true, comment: '步骤3完成时间' })
  step3Time: Date;

  @Column({ type: 'tinyint', default: 1, comment: '1-正常, 0-已删除' })
  status: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
