import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SurveysRepository, type SurveyRecord } from './surveys.repository.js';

export interface CreateSurveyInput {
  title: string;
  description?: string;
  schema?: unknown;
}

export interface UpdateSurveyInput {
  title?: string;
  description?: string;
  schema?: unknown;
}

/** 校验并规范化 schema */
function validateAndNormalizeSchema(input: unknown): {
  version: number;
  questions: unknown[];
} {
  if (input === undefined || input === null) {
    return { version: 1, questions: [] };
  }
  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new BadRequestException('schema 必须是对象');
  }
  const obj = input as { version?: unknown; questions?: unknown };
  if (!Array.isArray(obj.questions)) {
    throw new BadRequestException('schema.questions 必须是数组');
  }
  for (const q of obj.questions) {
    if (typeof q !== 'object' || q === null) {
      throw new BadRequestException('每个题目必须是对象');
    }
    const question = q as Record<string, unknown>;
    if (typeof question.id !== 'string' || question.id.length === 0) {
      throw new BadRequestException('题目缺少 id');
    }
    if (typeof question.type !== 'string') {
      throw new BadRequestException('题目缺少 type');
    }
    if (typeof question.title !== 'string') {
      throw new BadRequestException('题目缺少 title');
    }
    if (question.type === 'single' || question.type === 'multiple') {
      if (!Array.isArray(question.options) || question.options.length === 0) {
        throw new BadRequestException(`选择题 ${question.id} 必须至少有一个选项`);
      }
    }
  }
  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    questions: obj.questions,
  };
}

@Injectable()
export class SurveysService {
  constructor(private readonly surveysRepository: SurveysRepository) {}

  create(input: CreateSurveyInput, ownerId: number) {
    if (typeof input.title !== 'string' || input.title.trim().length === 0) {
      throw new BadRequestException('标题不能为空');
    }
    if (input.title.length > 100) {
      throw new BadRequestException('标题最多 100 字');
    }
    const schema = validateAndNormalizeSchema(input.schema);
    const survey = this.surveysRepository.create({
      ownerId,
      title: input.title.trim(),
      description:
        typeof input.description === 'string' ? input.description.trim() : null,
      schema: JSON.stringify(schema),
    });
    return this.toDto(survey);
  }

  list(ownerId: number) {
    return this.surveysRepository.listByOwner(ownerId).map((s) => this.toDto(s));
  }

  findOne(id: number, ownerId: number) {
    return this.toDto(this.findOwned(id, ownerId));
  }

  /** 部分更新：只改传了的字段，其余保持原值 */
  update(id: number, input: UpdateSurveyInput, ownerId: number) {
    const existing = this.findOwned(id, ownerId);

    const title = input.title !== undefined ? input.title : existing.title;
    if (typeof title !== 'string' || title.trim().length === 0) {
      throw new BadRequestException('标题不能为空');
    }
    if (title.length > 100) {
      throw new BadRequestException('标题最多 100 字');
    }

    const description =
      input.description !== undefined ? input.description.trim() : existing.description;

    const schema =
      input.schema !== undefined
        ? JSON.stringify(validateAndNormalizeSchema(input.schema))
        : existing.schema;

    this.surveysRepository.update(id, { title: title.trim(), description, schema });
    return this.toDto(this.surveysRepository.findById(id)!);
  }

  /** 发布问卷（draft → published） */
  publish(id: number, ownerId: number) {
    this.findOwned(id, ownerId);
    this.surveysRepository.updateStatus(id, 'published');
    return this.toDto(this.surveysRepository.findById(id)!);
  }

  /** 删除问卷 */
  remove(id: number, ownerId: number) {
    this.findOwned(id, ownerId);
    this.surveysRepository.remove(id);
    return { deleted: true };
  }

  /** 统一越权校验：不存在或不属于当前用户 → 404 */
  private findOwned(id: number, ownerId: number): SurveyRecord {
    const survey = this.surveysRepository.findById(id);
    if (!survey || survey.owner_id !== ownerId) {
      throw new NotFoundException('问卷不存在');
    }
    return survey;
  }

  /** 数据库记录 → 返回给前端的结构 */
  private toDto(survey: SurveyRecord) {
    return {
      id: survey.id,
      title: survey.title,
      description: survey.description,
      schema: JSON.parse(survey.schema),
      status: survey.status,
      createdAt: survey.created_at,
      updatedAt: survey.updated_at,
    };
  }
}