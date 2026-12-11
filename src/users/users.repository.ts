import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

/**
 * users 表里一行数据的类型。
 * 用它告诉 TypeScript：查询结果有哪些字段、分别是什么类型。
 */
export interface UserRecord {
  id: number; // 自增主键
  email: string; // 邮箱（唯一）
  password_hash: string; // 加密后的密码（绝不存明文）
  name: string | null; // 昵称，可能为空
  created_at: string; // 创建时间字符串
}

/**
 * Repository（仓储层）：专门负责“和数据库打交道”。
 * 好处：Service 只管业务逻辑、不写 SQL；以后换成 MySQL 只改这一层。
 */
@Injectable()
export class UsersRepository {
  // 注入 DatabaseService，拿到数据库连接
  constructor(private readonly databaseService: DatabaseService) {}

  /** 按邮箱查询用户；查不到返回 undefined */
  findByEmail(email: string): UserRecord | undefined {
    // prepare 预编译 SQL；? 占位符能防 SQL 注入
    const stmt = this.databaseService.db.prepare(
      'SELECT * FROM users WHERE email = ?',
    );
    return stmt.get(email) as UserRecord | undefined; // get() 只取一行
  }

  /** 按 id 查询用户 */
  findById(id: number): UserRecord | undefined {
    const stmt = this.databaseService.db.prepare(
      'SELECT * FROM users WHERE id = ?',
    );
    return stmt.get(id) as UserRecord | undefined;
  }

  /** 插入新用户，并返回插入后的完整记录 */
  create(data: {
    email: string;
    passwordHash: string;
    name: string;
  }): UserRecord {
    const stmt = this.databaseService.db.prepare(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
    );
    const result = stmt.run(data.email, data.passwordHash, data.name); // 执行插入
    // lastInsertRowid 可能是 bigint，转成 number 再查一次
    const inserted = this.findById(Number(result.lastInsertRowid));
    if (!inserted) {
      throw new Error('用户写入后查询失败');
    }
    return inserted;
  }
}