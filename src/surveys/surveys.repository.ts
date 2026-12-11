import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

/** surveys 表一行的类型 */
export interface SurveyRecord {
  id: number;
  owner_id: number;
  title: string;
  description: string | null;
  schema: string;
  status: string;
  created_at: string;
  updated_at: string;
}

/** 仓储层：只负责对 surveys 表的增删改查 */
@Injectable()
export class SurveysRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  create(data: {
    ownerId: number;
    title: string;
    description: string | null;
    schema: string;
  }): SurveyRecord {
    const stmt = this.databaseService.db.prepare(
      'INSERT INTO surveys (owner_id, title, description, schema) VALUES (?, ?, ?, ?)',
    );
    const result = stmt.run(data.ownerId, data.title, data.description, data.schema);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): SurveyRecord | undefined {
    const stmt = this.databaseService.db.prepare('SELECT * FROM surveys WHERE id = ?');
    return stmt.get(id) as SurveyRecord | undefined;
  }

  listByOwner(ownerId: number): SurveyRecord[] {
    const stmt = this.databaseService.db.prepare(
      'SELECT * FROM surveys WHERE owner_id = ? ORDER BY id DESC',
    );
    return stmt.all(ownerId) as unknown as SurveyRecord[];
  }

  /** 更新标题/描述/schema，并刷新 updated_at */
  update(
    id: number,
    data: { title: string; description: string | null; schema: string },
  ): void {
    const stmt = this.databaseService.db.prepare(
      `UPDATE surveys
       SET title = ?, description = ?, schema = ?, updated_at = datetime('now')
       WHERE id = ?`,
    );
    stmt.run(data.title, data.description, data.schema, id);
  }

  /** 只更新状态（draft / published / closed） */
  updateStatus(id: number, status: string): void {
    const stmt = this.databaseService.db.prepare(
      `UPDATE surveys SET status = ?, updated_at = datetime('now') WHERE id = ?`,
    );
    stmt.run(status, id);
  }

  /** 删除问卷 */
  remove(id: number): void {
    const stmt = this.databaseService.db.prepare('DELETE FROM surveys WHERE id = ?');
    stmt.run(id);
  }
}