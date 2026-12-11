import { Injectable, NotFoundException } from '@nestjs/common';
import { ResponsesRepository } from './responses.repository.js';
import { SurveysRepository } from './surveys.repository.js';

/** CSV 单元格转义：含逗号/引号/换行时用双引号包起来 */
function csvCell(value: string): string {
  const text = String(value ?? '');
  if (
    text.includes(',') ||
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r')
  ) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * 统计服务：把答卷按题目聚合，产出图表数据；并支持导出 CSV。
 */
@Injectable()
export class StatsService {
  constructor(
    private readonly surveysRepository: SurveysRepository,
    private readonly responsesRepository: ResponsesRepository,
  ) {}

  /** 某问卷的统计结果（只有 owner 能看） */
  getStats(surveyId: number, ownerId: number) {
    const survey = this.surveysRepository.findById(surveyId);
    if (!survey || survey.owner_id !== ownerId) {
      throw new NotFoundException('问卷不存在');
    }

    const schema = JSON.parse(survey.schema) as { questions: unknown[] };
    const responses = this.responsesRepository.listBySurvey(surveyId);
    const answerList = responses.map(
      (r) => JSON.parse(r.answers) as Record<string, unknown>,
    );

    return {
      surveyId: survey.id,
      title: survey.title,
      status: survey.status,
      totalResponses: responses.length,
      questions: schema.questions.map((q) =>
        this.buildQuestionStats(q as Record<string, unknown>, answerList),
      ),
    };
  }

  /** 导出全部答卷为 CSV 文本 */
  exportCsv(surveyId: number, ownerId: number): string {
    const survey = this.surveysRepository.findById(surveyId);
    if (!survey || survey.owner_id !== ownerId) {
      throw new NotFoundException('问卷不存在');
    }

    const schema = JSON.parse(survey.schema) as { questions: unknown[] };
    const questions = schema.questions.map(
      (q) => q as Record<string, unknown>,
    );
    const responses = this.responsesRepository.listBySurvey(surveyId);

    // 表头：提交时间 + 每题标题
    const header = ['提交时间', ...questions.map((q) => String(q.title))];

    // 每行：提交时间 + 每题答案
    const rows = responses.map((r) => {
      const answers = JSON.parse(r.answers) as Record<string, unknown>;
      return [
        r.created_at,
        ...questions.map((q) => this.formatAnswer(answers[String(q.id)], q)),
      ];
    });

    return [header, ...rows]
      .map((row) => row.map((cell) => csvCell(cell)).join(','))
      .join('\r\n');
  }

  /** 把答案格式化成可读文本（选项 id → 选项文字） */
  private formatAnswer(
    value: unknown,
    question: Record<string, unknown>,
  ): string {
    if (value === undefined || value === null) {
      return '';
    }
    const labels = new Map(
      this.optionList(question).map((o) => [o.id, o.label]),
    );
    if (Array.isArray(value)) {
      // 多选：id 转文字后用 | 连接
      return value
        .map((v) => labels.get(String(v)) ?? String(v))
        .join('|');
    }
    // 单选：id 转文字
    return labels.get(String(value)) ?? String(value);
  }

  /** 单题统计 */
  private buildQuestionStats(
    question: Record<string, unknown>,
    answers: Record<string, unknown>[],
  ) {
    const id = String(question.id);
    const type = String(question.type);
    const title = String(question.title);
    const total = answers.length;
    const values = answers
      .map((a) => a[id])
      .filter((v) => v !== undefined && v !== null && v !== '');

    const base = { id, type, title, total, answered: values.length };

    if (type === 'single' || type === 'multiple') {
      const counts = new Map<string, number>();
      for (const v of values) {
        const picks = Array.isArray(v) ? v : [v];
        for (const p of picks) {
          const key = String(p);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
      const options = this.optionList(question).map((opt) => {
        const count = counts.get(opt.id) ?? 0;
        return {
          id: opt.id,
          label: opt.label,
          count,
          percent:
            values.length === 0
              ? 0
              : Math.round((count / values.length) * 100),
        };
      });
      return { ...base, options };
    }

    if (type === 'rating') {
      const nums = values.filter((v): v is number => typeof v === 'number');
      const max = typeof question.max === 'number' ? question.max : 5;
      const distribution: { value: number; count: number }[] = [];
      for (let i = 1; i <= max; i++) {
        distribution.push({
          value: i,
          count: nums.filter((n) => n === i).length,
        });
      }
      const average =
        nums.length === 0
          ? 0
          : Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) /
            100;
      return { ...base, average, distribution };
    }

    const samples = values
      .filter((v): v is string => typeof v === 'string')
      .slice(0, 20);
    return { ...base, samples };
  }

  /** 取出选择题的选项列表 */
  private optionList(question: Record<string, unknown>): {
    id: string;
    label: string;
  }[] {
    const options = question.options;
    if (!Array.isArray(options)) {
      return [];
    }
    return options
      .filter((o) => typeof o === 'object' && o !== null)
      .map((o) => {
        const obj = o as Record<string, unknown>;
        return { id: String(obj.id), label: String(obj.label ?? '') };
      });
  }
}