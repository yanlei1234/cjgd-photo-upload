import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { PhotoRecord } from '../photo/photo.entity';
import { User, UserRole } from '../user/user.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(PhotoRecord)
    private photoRepository: Repository<PhotoRecord>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  // ==================== 照片管理（管理员/超管共享） ====================

  async getAllPhotos(params: {
    page: number;
    pageSize: number;
    keyword?: string;
    startDate?: string;
    endDate?: string;
    userId?: number;
  }) {
    const { page, pageSize, keyword, startDate, endDate, userId } = params;

    const queryBuilder = this.photoRepository
      .createQueryBuilder('photo')
      .leftJoinAndSelect('photo.user', 'user')
      .where('photo.status = 1');

    if (userId) {
      queryBuilder.andWhere('photo.userId = :userId', { userId });
    }

    if (keyword) {
      queryBuilder.andWhere(
        '(photo.remark LIKE :keyword OR user.nickname LIKE :keyword OR user.name LIKE :keyword OR photo.location LIKE :keyword)',
        { keyword: `%${keyword}%` },
      );
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('photo.createdAt BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate + ' 23:59:59'),
      });
    } else if (startDate) {
      queryBuilder.andWhere('photo.createdAt >= :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      queryBuilder.andWhere('photo.createdAt <= :endDate', {
        endDate: new Date(endDate + ' 23:59:59'),
      });
    }

    queryBuilder
      .orderBy('photo.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [list, total] = await queryBuilder.getManyAndCount();

    return { list, total, page, pageSize };
  }

  /**
   * 按人员维度统计照片数量（支持时间筛选）
   */
  async getPhotoStats(params: { startDate?: string; endDate?: string }) {
    const { startDate, endDate } = params;

    const queryBuilder = this.photoRepository
      .createQueryBuilder('photo')
      .leftJoin('photo.user', 'user')
      .select('photo.userId', 'userId')
      .addSelect('user.name', 'userName')
      .addSelect('user.phone', 'userPhone')
      .addSelect('user.nickname', 'userNickname')
      .addSelect('COUNT(photo.id)', 'count')
      .where('photo.status = 1');

    if (startDate && endDate) {
      queryBuilder.andWhere('photo.createdAt BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate + ' 23:59:59'),
      });
    } else if (startDate) {
      queryBuilder.andWhere('photo.createdAt >= :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      queryBuilder.andWhere('photo.createdAt <= :endDate', {
        endDate: new Date(endDate + ' 23:59:59'),
      });
    }

    queryBuilder
      .groupBy('photo.userId')
      .orderBy('count', 'DESC');

    const raw = await queryBuilder.getRawMany();

    return {
      list: raw.map((r) => ({
        userId: r.userId,
        userName: r.userName || r.userNickname || '未命名',
        userPhone: r.userPhone || '',
        count: Number(r.count),
      })),
    };
  }

  async getPhotoDetail(id: number) {
    return this.photoRepository.findOne({
      where: { id },
      relations: ['user'],
    });
  }

  async deletePhoto(id: number) {
    await this.photoRepository.update(id, { status: 0 });
    return { message: '删除成功' };
  }

  // ==================== 用户管理 ====================

  /**
   * 获取所有用户（支持分页 + 搜索 + 角色筛选）
   */
  async getUsers(params: {
    page: number;
    pageSize: number;
    keyword?: string;
    role?: string;
  }) {
    const { page, pageSize, keyword, role } = params;

    const queryBuilder = this.userRepository.createQueryBuilder('user');

    if (keyword) {
      queryBuilder.andWhere(
        'user.name LIKE :keyword OR user.phone LIKE :keyword OR user.nickname LIKE :keyword',
        { keyword: `%${keyword}%` },
      );
    }

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [list, total] = await queryBuilder.getManyAndCount();

    return {
      list: list.map((u) => ({
        id: u.id,
        name: u.name,
        phone: u.phone,
        nickname: u.nickname,
        role: u.role,
        createdAt: u.createdAt,
      })),
      total,
      page,
      pageSize,
    };
  }

  /**
   * 创建用户（超管）
   * role='user' → 普通用户，role='admin' → 管理员
   */
  async createUser(dto: {
    name: string;
    phone: string;
    role?: string;
    password?: string;
  }) {
    if (!dto.name || !dto.phone) {
      throw new BadRequestException('姓名和手机号不能为空');
    }

    // 检查手机号是否已存在
    const existing = await this.userRepository.findOne({
      where: { phone: dto.phone },
    });
    if (existing) {
      throw new BadRequestException('该手机号已注册');
    }

    const targetRole = (dto.role === 'admin' || dto.role === 'super_admin')
      ? dto.role as UserRole
      : UserRole.USER;

    let passwordHash: string | null = null;
    if (targetRole !== UserRole.USER && dto.password) {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(dto.password, salt);
    }

    const user = this.userRepository.create({
      openid: `created_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: dto.name,
      phone: dto.phone,
      role: targetRole,
      passwordHash,
    });

    await this.userRepository.save(user);
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
    };
  }

  /**
   * 删除用户（超管，不可删除超管）
   */
  async deleteUser(id: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    if (user.role === UserRole.SUPER_ADMIN) {
      throw new BadRequestException('不能删除超级管理员');
    }
    await this.userRepository.remove(user);
    return { message: '删除成功' };
  }

  /**
   * 获取所有管理员（超管用）
   */
  async getAdmins() {
    const admins = await this.userRepository.find({
      where: [{ role: UserRole.ADMIN }, { role: UserRole.SUPER_ADMIN }],
      select: ['id', 'name', 'phone', 'role', 'createdAt'],
      order: { createdAt: 'DESC' },
    });
    return { list: admins };
  }

  /**
   * 重置管理员密码（超管用）
   */
  async resetAdminPassword(id: number, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    if (user.role === UserRole.USER) {
      throw new BadRequestException('仅可重置管理员密码');
    }
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await this.userRepository.save(user);
    return { message: '密码重置成功' };
  }
}
