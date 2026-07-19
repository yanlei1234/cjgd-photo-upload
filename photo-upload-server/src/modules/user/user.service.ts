import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findByOpenid(openid: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { openid } });
  }

  /** 获取所有用户（id + 名称），供推送规则页面选择 */
  async findAll(): Promise<{ id: number; name: string; nickname: string }[]> {
    const users = await this.userRepository.find({
      select: ['id', 'name', 'nickname'],
      order: { createdAt: 'DESC' },
    });
    return users;
  }

  async updateUserInfo(
    id: number,
    data: Partial<Pick<User, 'nickname' | 'avatarUrl' | 'phone' | 'name' | 'openid' | 'unionid'>>,
  ) {
    await this.userRepository.update(id, data as any);
    return this.findById(id);
  }
}
