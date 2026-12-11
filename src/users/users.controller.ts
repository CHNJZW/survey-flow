import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { LoginInput, RegisterInput } from './users.service.js';
import { UsersService } from './users.service.js';

/** 受保护接口里，req.user 的类型 */
interface JwtPayload {
  sub: number;
  email: string;
  name: string;
}

@Controller('api/auth')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** POST /api/auth/register */
  @Post('register')
  register(@Body() body: RegisterInput) {
    return this.usersService.register(body);
  }

  /** POST /api/auth/login —— 返回 { token, user } */
  @Post('login')
  login(@Body() body: LoginInput) {
    return this.usersService.login(body);
  }

  /**
   * GET /api/auth/me —— 受保护接口
   * @UseGuards(JwtAuthGuard)：请求先进守卫校验 token，通过后才执行这里
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: Request & { user: JwtPayload }) {
    return req.user;
  }
}