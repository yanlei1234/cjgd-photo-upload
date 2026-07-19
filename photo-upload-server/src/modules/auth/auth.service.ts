import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../user/user.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  /**
   * 根据手机号查询用户角色（前端用于判断是否需要密码登录）
   */
  async checkRole(phone: string) {
    const user = await this.userRepository.findOne({
      where: { phone },
      select: ['role', 'passwordHash'],
    });
    if (!user) {
      throw new BadRequestException('当前手机号未注册，请联系管理员');
    }
    // 只有超管需要密码，管理员和普通用户免密登录
    return {
      needsPassword: user.role === UserRole.SUPER_ADMIN,
      role: user.role,
    };
  }

  /**
   * 修改当前用户密码
   */
  async changePassword(userId: number, oldPassword: string, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('用户不存在');
    }
    if (!user.passwordHash) {
      throw new BadRequestException('当前账号未设置密码');
    }

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('原密码错误');
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await this.userRepository.save(user);
    return { success: true };
  }

  /**
   * 统一登录
   * - 只传 phone：普通用户/管理员登录（无需密码）
   * - 传 phone + password：超管登录（需验证密码）
   */
  async login(loginDto: LoginDto) {
    const user = await this.userRepository.findOne({
      where: { phone: loginDto.phone },
    });

    if (!user) {
      throw new BadRequestException('当前手机号未注册，请联系管理员');
    }

    // 只有超管需要密码验证
    if (user.role === UserRole.SUPER_ADMIN) {
      if (!loginDto.password) {
        throw new UnauthorizedException('该账号需要密码登录');
      }
      if (!user.passwordHash) {
        throw new UnauthorizedException('该账号未设置密码，请联系管理员初始化');
      }
      const isPasswordValid = await bcrypt.compare(
        loginDto.password,
        user.passwordHash,
      );
      if (!isPasswordValid) {
        throw new UnauthorizedException('密码错误');
      }
    }

    // 生成 JWT
    const token = this.jwtService.sign({
      sub: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
    });

    return {
      token,
      userInfo: {
        id: user.id,
        nickname: user.nickname,
        name: user.name,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        role: user.role,
      },
    };
  }

  /**
   * 初始化默认超管账号（仅升级已存在用户，不自动新建）
   * 同时为所有已有超管补充默认密码
   */
  async initSuperAdmin() {
    const adminPhone = process.env.ADMIN_PHONE || '13800000000';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    // 1. 确保 ADMIN_PHONE 对应的用户是超管
    const existing = await this.userRepository.findOne({
      where: { phone: adminPhone },
    });

    if (existing) {
      if (existing.role !== UserRole.SUPER_ADMIN) {
        existing.role = UserRole.SUPER_ADMIN;
        await this.userRepository.save(existing);
        console.log(`✅ 已将 ${adminPhone} 升级为超级管理员`);
      }
    }

    // 2. 为所有没有密码的超管设置默认密码 123456
    const superAdmins = await this.userRepository.find({
      where: { role: UserRole.SUPER_ADMIN },
    });

    let pwdCount = 0;
    for (const admin of superAdmins) {
      if (!admin.passwordHash) {
        const salt = await bcrypt.genSalt(10);
        admin.passwordHash = await bcrypt.hash('123456', salt);
        await this.userRepository.save(admin);
        pwdCount++;
        console.log(`✅ 已为超管 ${admin.phone} 设置默认密码`);
      }
    }

    if (pwdCount > 0) {
      console.log(`✅ 共为 ${pwdCount} 个超管设置了默认密码`);
    }
  }
}
