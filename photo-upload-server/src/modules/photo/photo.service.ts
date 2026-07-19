import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PhotoRecord } from './photo.entity';
import { CreatePhotoDto, UpdatePhotoDto } from './dto/create-photo.dto';
import { WechatService } from '../wechat/wechat.service';
import { UserService } from '../user/user.service';
import { PushRuleService } from '../push-rule/push-rule.service';

@Injectable()
export class PhotoService {
  private readonly logger = new Logger(PhotoService.name);

  constructor(
    @InjectRepository(PhotoRecord)
    private photoRepository: Repository<PhotoRecord>,
    private readonly wechatService: WechatService,
    private readonly userService: UserService,
    private readonly pushRuleService: PushRuleService,
  ) {}

  /** 截断字符串，微信 thing 类型限制 20 字符 */
  private truncate(str: string, max: number): string {
    if (!str || str.length <= max) return str || '';
    return str.substring(0, max - 1) + '…';
  }

  /** 格式化日期为微信 time 字段格式 */
  private formatTime(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${y}年${m}月${d}日 ${hh}:${mm}`;
  }

  /** 从 imageUrl JSON 中解析步骤1的作业地点和检修项目步骤 */
  private parseStep1Info(imageUrl: string): { location: string; steps: string } {
    try {
      const data = JSON.parse(imageUrl);
      return {
        location: data?.step1?.location || '',
        steps: data?.step1?.steps || '',
      };
    } catch {
      return { location: '', steps: '' };
    }
  }

  /**
   * 异步发送订阅消息（失败不阻塞主流程）
   */
  private async sendSubscribeMessages(userId: number, photo: PhotoRecord) {
    try {
      // 1. 查找匹配的推送规则
      const rules = await this.pushRuleService.findMatchingRules(userId);
      if (rules.length === 0) {
        this.logger.log(`用户 ${userId} 无匹配推送规则，跳过`);
        return;
      }

      // 2. 收集目标用户ID（去重）
      const targetIds = [...new Set(rules.flatMap((r) => r.targetUserIds))];
      if (targetIds.length === 0) return;

      // 3. 获取来源用户名
      const sourceUser = await this.userService.findById(userId);

      // 4. 判断检查状态
      const isFinished = !!photo.step3Time;
      const checkStatus = isFinished ? '结束检查' : '开始检查';

      // 5. 获取检查内容（作业地点 + 检修项目步骤）
      const step1 = this.parseStep1Info(photo.imageUrl);
      const checkContent = [step1.location, step1.steps].filter(Boolean).join(' - ') || '检修记录';

      // 6. 构造模板数据
      const thing1Value = this.truncate(
        `${sourceUser?.name || '员工'} - ${checkStatus}`,
        20,
      );
      const thing3Value = this.truncate(checkContent, 20);
      const timeValue = this.formatTime(
        isFinished ? photo.step3Time : photo.createdAt,
      );

      const templateData = {
        thing1: { value: thing1Value },
        time2: { value: timeValue },
        thing3: { value: thing3Value },
      };

      // 5. 逐个发送订阅消息
      for (const uid of targetIds) {
        try {
          const user = await this.userService.findById(uid);
          if (!user?.openid) {
            this.logger.warn(`用户 ${uid} 未关联 openid，跳过推送`);
            continue;
          }
          await this.wechatService.sendSubscribeMessage({
            touser: user.openid,
            data: templateData,
            page: 'pages/index/index',
          });
          this.logger.log(
            `订阅消息已发送: fromUser=${userId} toUser=${uid}`,
          );
        } catch (err) {
          this.logger.warn(`订阅消息发送失败(userId=${uid}): ${err.message}`);
        }
      }
    } catch (err) {
      this.logger.error(`订阅消息处理异常: ${err.message}`);
    }
  }

  /**
   * 创建拍照记录（步骤2完成后调用）
   */
  async create(userId: number, dto: CreatePhotoDto) {
    const photo = this.photoRepository.create({
      userId,
      imageUrl: dto.imageUrl,
      thumbnailUrl: dto.thumbnailUrl,
      location: dto.location,
      step1Time: dto.step1Time ? new Date(dto.step1Time) : null,
      step2Time: dto.step2Time ? new Date(dto.step2Time) : null,
    });
    const saved = await this.photoRepository.save(photo);

    // 异步发送订阅消息（不阻塞返回）
    this.sendSubscribeMessages(userId, saved).catch((err) => {
      this.logger.error(`sendSubscribeMessages 异常: ${err.message}`);
    });

    return saved;
  }

  /**
   * 更新拍照记录（步骤3完成后调用）
   */
  async update(id: number, dto: UpdatePhotoDto) {
    const photo = await this.photoRepository.findOne({ where: { id } });
    if (!photo) {
      throw new NotFoundException('记录不存在');
    }
    const updateData: any = {};
    if (dto.imageUrl) updateData.imageUrl = dto.imageUrl;
    if (dto.thumbnailUrl) updateData.thumbnailUrl = dto.thumbnailUrl;
    if (dto.step3Time) updateData.step3Time = new Date(dto.step3Time);
    await this.photoRepository.update(id, updateData);

    // 步骤3完成时，发送"结束检查"订阅消息
    if (dto.step3Time) {
      const updated = { ...photo, ...updateData };
      this.sendSubscribeMessages(photo.userId, updated).catch((err) => {
        this.logger.error(`sendSubscribeMessages 异常: ${err.message}`);
      });
    }

    return { success: true };
  }

  /**
   * 获取用户的拍照记录（分页）
   */
  async findByUser(userId: number, page = 1, pageSize = 10) {
    const [list, total] = await this.photoRepository.findAndCount({
      where: { userId, status: 1 },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取单条记录
   */
  async findById(id: number): Promise<PhotoRecord | null> {
    return this.photoRepository.findOne({
      where: { id },
      relations: ['user'],
    });
  }

  /**
   * 软删除拍照记录
   */
  async softDelete(id: number) {
    await this.photoRepository.update(id, { status: 0 });
    return { success: true };
  }
}
