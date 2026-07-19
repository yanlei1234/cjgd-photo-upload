import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PushRule } from './push-rule.entity';

@Injectable()
export class PushRuleService {
  private readonly logger = new Logger(PushRuleService.name);

  constructor(
    @InjectRepository(PushRule)
    private readonly ruleRepo: Repository<PushRule>,
  ) {}

  /** 获取所有规则 */
  async findAll(): Promise<PushRule[]> {
    return this.ruleRepo.find({ order: { createdAt: 'DESC' } });
  }

  /** 根据来源用户ID查找匹配的规则 */
  async findMatchingRules(sourceUserId: number): Promise<PushRule[]> {
    return this.ruleRepo.find({
      where: { enabled: 1 },
      order: { createdAt: 'DESC' },
    }).then((rules) =>
      rules.filter((r) => r.sourceUserIds?.includes(sourceUserId)),
    );
  }

  /** 创建规则 */
  async create(dto: {
    sourceUserIds: number[];
    targetUserIds: number[];
    createdBy: number;
  }): Promise<PushRule> {
    const rule = this.ruleRepo.create(dto);
    return this.ruleRepo.save(rule);
  }

  /** 更新规则 */
  async update(
    id: number,
    dto: { sourceUserIds?: number[]; targetUserIds?: number[] },
  ): Promise<PushRule> {
    await this.ruleRepo.update(id, dto as any);
    return this.ruleRepo.findOneOrFail({ where: { id } });
  }

  /** 删除规则 */
  async remove(id: number): Promise<void> {
    await this.ruleRepo.delete(id);
  }
}
