// scripts/check-db.mjs
// 作用：直接打开 SQLite 数据库文件，检查表结构和数据量。
// 运行：先进入项目根目录 D:\projects\survey-flow，再执行
//       node scripts/check-db.mjs

// 引入 Node 内置的 SQLite 类
import { DatabaseSync } from 'node:sqlite';

// 打开数据库文件（已存在就直接连上）
const db = new DatabaseSync('data/surveyflow.db');

// sqlite_master 是 SQLite 的系统表，记录所有表 / 索引的信息
// 这里查询“数据库里有哪些表”
const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
  .all();
console.log('数据库里的表：', tables);

// 统计 users 表目前有多少条记录（还没注册，应为 0）
const count = db.prepare('SELECT COUNT(*) AS n FROM users').get();
console.log('users 表记录数：', count.n);

// 关闭连接（好习惯）
db.close();
