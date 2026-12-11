import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

/** responses 表一行的类型 */
export interface ResponseRecord {
  id: number;
  survey_id: number;
  answers: string; // JSON 字符串
  created_at: string;
}

/** 仓储层：只负责 responses 表的增查 */
@Injectable()
export class ResponsesRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  /** 插入一份答卷 */
  create(surveyId: number, answers: string): ResponseRecord {
    const stmt = this.databaseService.db.prepare(
      'INSERT INTO responses (survey_id, answers) VALUES (?, ?)',
    );
    const result = stmt.run(surveyId, answers);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): ResponseRecord | undefined {
    const stmt = this.databaseService.db.prepare(
      'SELECT * FROM responses WHERE id = ?',
    );
    return stmt.get(id) as ResponseRecord | undefined;
  }

  /** 统计某问卷的答卷数 */
  countBySurvey(surveyId: number): number {
    const stmt = this.databaseService.db.prepare(
      'SELECT COUNT(*) AS n FROM responses WHERE survey_id = ?',
    );
    const row = stmt.get(surveyId) as { n: number };
    return row.n;
  }

  /** 某问卷的全部答卷 */
  listBySurvey(surveyId: number): ResponseRecord[] {
    const stmt = this.databaseService.db.prepare(
      'SELECT * FROM responses WHERE survey_id = ? ORDER BY id DESC',
    );
    return stmt.all(surveyId) as unknown as ResponseRecord[];
  }
}