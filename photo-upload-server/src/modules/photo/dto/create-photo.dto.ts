import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';

export class CreatePhotoDto {
  @IsString()
  @IsNotEmpty({ message: '图片地址不能为空' })
  imageUrl: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  step1Time?: string;

  @IsOptional()
  @IsString()
  step2Time?: string;

  @IsOptional()
  @IsString()
  step3Time?: string;
}

export class UpdatePhotoDto {
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  step3Time?: string;
}
