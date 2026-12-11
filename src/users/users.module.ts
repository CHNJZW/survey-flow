import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

/**
 * 用户模块。
 * JWT 配置和守卫已抽到全局 AuthModule，这里不再重复。
 * UsersService 用到的 JwtService 由全局 AuthModule 提供。
 */
@Module({
  controllers: [UsersController],
  providers: [UsersService, UsersRepository],
})
export class UsersModule {}