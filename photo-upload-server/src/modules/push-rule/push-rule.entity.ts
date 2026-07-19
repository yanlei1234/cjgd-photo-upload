import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('push_rules')
export class PushRule {
  @PrimaryGeneratedColumn()
  id: number;

  /** 来源用户ID列表：这些用户的检查记录会触发推送 */
  @Column({ type: 'simple-json' })
  sourceUserIds: number[];

  /** 目标用户ID列表：推送给这些用户 */
  @Column({ type: 'simple-json' })
  targetUserIds: number[];

  /** 是否启用：1=启用，0=禁用 */
  @Column({ default: 1 })
  enabled: number;

  /** 创建人ID */
  @Column({ name: 'created_by' })
  createdBy: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
