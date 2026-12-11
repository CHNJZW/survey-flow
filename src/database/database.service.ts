import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  readonly db: DatabaseSync;

  constructor() {
    mkdirSync('data', { recursive: true });
    this.db = new DatabaseSync('data/surveyflow.db');

    // 用户表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        name TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    // 问卷表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS surveys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        schema TEXT NOT NULL DEFAULT '{"version":1,"questions":[]}',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (owner_id) REFERENCES users(id)
      );
    `);

    // 答卷表：answers 用 TEXT 存 JSON，形如 {"q1":"o1","q2":"138..."}
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS responses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        survey_id INTEGER NOT NULL,
        answers TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (survey_id) REFERENCES surveys(id)
      );
    `);

    const tables = this.db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    ).all();
    this.logger.log(`SQLite ready, tables: ${JSON.stringify(tables)}`);
  }

  onModuleDestroy() {
    this.db.close();
  }
}