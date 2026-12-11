import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from '../users/jwt-auth.guard.js';

/**
 * 全局认证模块：
 * - JwtModule 统一配置 JWT 密钥和有效期
 * - JwtAuthGuard 在这里注册并导出，任何模块都能 @UseGuards(JwtAuthGuard)
 * - @Global()：全局模块，其他模块不用 import 就能用它的导出内容
 */
@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  providers: [JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard],
})
export class AuthModule {}