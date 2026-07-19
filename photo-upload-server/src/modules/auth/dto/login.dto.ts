import { IsString, IsNotEmpty, IsOptional, MinLength } from 'class-validator';

/**
 * 统一登录 DTO
 * - 普通用户：只传 phone
 * - 管理员：传 phone + password
 */
export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: '手机号不能为空' })
  phone: string;

  @IsOptional()
  @IsString()
  @MinLength(6, { message: '密码至少6位' })
  password?: string;
}
