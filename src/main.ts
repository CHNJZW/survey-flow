import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  // 用 NestExpressApplication，才能使用 useStaticAssets 托管静态文件
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 前端构建产物目录：<项目根>/web/dist
  const webDist = join(process.cwd(), 'web', 'dist');

  // 1. 托管前端静态文件（/assets 里的 js、css、图片）
  app.useStaticAssets(webDist);

  // 2. SPA 回退：非 /api 的 GET 请求都返回 index.html
  //    这样刷新 /surveys/1/stats 这种前端路由也不会 404
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(join(webDist, 'index.html'));
  });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();