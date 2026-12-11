import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ResponsesRepository } from './responses.repository.js';
import { SurveysRepository } from './surveys.repository.js';

/** 取出一道选择题的所有选项 id */
function optionIdList(question: Record<string, unknown>): string[] {
  const options = question.options;
  if (!Array.isArray(options)) {
    return [];
  }
  return options
    .filter((o) => typeof o === 'object' && o !== null)
    .map((o) => String((o as Record<string, unknown>).id));
}

/**
 * 按 schema 校验答卷：
 * - 必填项不能空
 * - 单选/多选答案必须来自选项 id
 * - 评分不能超出 max
 */
function validateAnswers(
  schema: { questions: unknown[] },
  answers: unknown,
): Record<string, unknown> {
  if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) {
    throw new BadRequestException('answers 必须是对象');
  }
  const input = answers as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  for (const q of schema.questions) {
    const question = q as Record<string, unknown>;
    const qid = String(question.id);
    const required = question.required === true;
    const value = input[qid];

    const isEmpty =
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0);

    if (required && isEmpty) {
      throw new BadRequestException(`题目 ${qid} 为必填项`);
    }
    if (isEmpty) {
      continue;
    }

    const type = question.type;
    if (type === 'single') {
      if (typeof value !== 'string' || !optionIdList(question).includes(value)) {
        throw new BadRequestException(`题目 ${qid} 答案不合法`);
      }
      result[qid] = value;
    } else if (type === 'multiple') {
      const optionIds = optionIdList(question);
      if (
        !Array.isArray(value) ||
        !value.every((v) => typeof v === 'string' && optionIds.includes(v))
      ) {
        throw new BadRequestException(`题目 ${qid} 答案不合法`);
      }
      result[qid] = value;
    } else if (type === 'text') {
      if (typeof value !== 'string' || value.length > 500) {
        throw new BadRequestException(`题目 ${qid} 答案不合法`);
      }
      result[qid] = value;
    } else if (type === 'rating') {
      const max = typeof question.max === 'number' ? question.max : 5;
      if (typeof value !== 'number' || value < 1 || value > max) {
        throw new BadRequestException(`题目 ${qid} 评分不合法`);
      }
      result[qid] = value;
    } else {
      result[qid] = value; // 未知题型先原样存
    }
  }
  return result;
}

@Injectable()
export class ResponsesService {
  constructor(
    private readonly surveysRepository: SurveysRepository,
    private readonly responsesRepository: ResponsesRepository,
  ) {}

  /** 公开查看问卷（只返回已发布的，且不暴露 owner 信息） */
  getPublicSurvey(surveyId: number) {
    const survey = this.surveysRepository.findById(surveyId);
    if (!survey || survey.status !== 'published') {
      throw new NotFoundException('问卷不存在或未发布');
    }
    return {
      id: survey.id,
      title: survey.title,
      description: survey.description,
      schema: JSON.parse(survey.schema),
      status: survey.status,
    };
  }

  /** 提交答卷 */
  submit(surveyId: number, answers: unknown) {
    const survey = this.surveysRepository.findById(surveyId);
    if (!survey || survey.status !== 'published') {
      throw new NotFoundException('问卷不存在或未发布');
    }
    const schema = JSON.parse(survey.schema) as { questions: unknown[] };
    const normalized = validateAnswers(schema, answers);
    const record = this.responsesRepository.create(
      surveyId,
      JSON.stringify(normalized),
    );
    return {
      id: record.id,
      surveyId: record.survey_id,
      createdAt: record.created_at,
    };
  }
}