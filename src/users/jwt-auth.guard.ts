import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

/**
 * Guard（守卫）：请求进入 Controller 之前，先在这里做“登录校验”。
 * 校验通过 → 放行；失败 → 直接返回 401。
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. 拿到当前 HTTP 请求
    const request = context.switchToHttp().getRequest<Request>();

    // 2. 从请求头 Authorization 取 "Bearer <token>"
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('未登录');
    }

    const token = authHeader.slice('Bearer '.length);

    try {
      // 3. 验证 token 的签名和有效期（失败会抛异常）
      const payload = this.jwtService.verify<{
        sub: number;
        email: string;
        name: string;
      }>(token);

      // 4. 把用户信息挂到请求上，Controller 里可直接取用
      (request as Request & { user?: unknown }).user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('登录已失效，请重新登录');
    }
  }
}