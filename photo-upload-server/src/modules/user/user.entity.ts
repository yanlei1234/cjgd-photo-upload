import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { PhotoRecord } from '../photo/photo.entity';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 64 })
  openid: string;

  @Column({ nullable: true, length: 64 })
  unionid: string;

  @Column({ nullable: true, length: 64 })
  nickname: string;

  @Column({ nullable: true, length: 32 })
  name: string;

  @Column({ name: 'avatar_url', nullable: true, length: 512 })
  avatarUrl: string;

  @Column({ nullable: true, length: 20 })
  phone: string;

  /** 用户角色：user(普通用户) / admin(管理员) / super_admin(超级管理员) */
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  /** 密码哈希（仅管理员有，普通用户为 null） */
  @Column({ name: 'password_hash', length: 256, nullable: true })
  passwordHash: string;

  @OneToMany(() => PhotoRecord, (photo) => photo.user)
  photos: PhotoRecord[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
