# SurveyFlow · 低代码问卷与数据洞察平台

> 一个面向「轻量数据采集」场景的全栈项目：可视化设计问卷 → 发布分享 → 公开填写 → 实时统计 → 导出 CSV。

## ✨ 功能

- **账号体系**：注册 / 登录 / JWT 鉴权 / 越权校验
- **低代码表单设计器**：可视化添加单选、多选、填空、评分题，编辑标题、选项、必填、排序
- **问卷管理**：创建、编辑、发布、删除、列表
- **公开填写**：无需登录，按 schema 动态渲染表单，服务端二次校验
- **数据统计**：按题聚合，单选/多选饼图，评分平均分 + 柱状图
- **数据导出**：一键导出 CSV（选项 id 自动转文字，Excel 中文不乱码）

## 🧱 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + TypeScript + Vite + Vue Router + Pinia + Element Plus + ECharts + Axios |
| 后端 | NestJS 12 + TypeScript（ESM） |
| 鉴权 | JWT + 自定义 Guard + scrypt 密码哈希 |
| 数据库 | SQLite（Node 内置 `node:sqlite`） |
| 部署 | 前端构建后由 Nest 静态托管，单端口运行 |

## 🏗️ 架构

```
Vue3 (Element Plus + ECharts)
        │  axios /api
        ▼
NestJS  Controller → Service → Repository
        │
        ▼
SQLite (users / surveys / responses)
```

- `surveys.schema` 以 JSON 存储整张表单结构（低代码核心）
- `responses.answers` 以 JSON 存储每题答案
- Repository 层隔离 SQL，便于后续迁移 MySQL

## 🚀 本地运行

### 1. 后端

```bash
npm install
npm run start:dev        # http://localhost:3000
```

### 2. 前端（开发模式）

```bash
cd web
npm install
npm run dev              # http://localhost:5173
```

### 3. 生产模式（单端口）

```bash
# 后端根目录
npm run build
cd web && npm run build && cd ..
npm run start:prod       # 访问 http://localhost:3000
```

## 📁 目录结构

```
survey-flow/
├─ src/                 # 后端
│  ├─ auth/             # JWT 全局模块 + Guard
│  ├─ users/            # 用户、注册登录
│  ├─ surveys/          # 问卷、答卷、统计、导出
│  ├─ database/         # SQLite 连接与建表
│  └─ main.ts
├─ web/                 # 前端
│  └─ src/
│     ├─ views/         # 登录 / 列表 / 设计器 / 填写 / 统计
│     ├─ api/           # axios 封装、接口
│     ├─ stores/        # Pinia 状态
│     └─ router/
└─ data/surveyflow.db   # SQLite 数据文件
```

## 🔐 安全设计

- 密码使用 `scrypt + 随机盐` 哈希，绝不存明文
- 所有 SQL 使用参数化查询，防注入
- 问卷操作校验 `owner_id`，非本人返回 404，避免泄露存在性
- 公开接口只返回已发布问卷，不暴露创建者信息

## 📈 可优化方向

- Element Plus / ECharts 按需引入，减小首屏体积
- 增加 Redis 缓存与限流（防刷）
- 数据量大时统计改 SQL 聚合或预聚合
- 增加单元测试与 CI
- 软删除、分页、问卷模板市场
