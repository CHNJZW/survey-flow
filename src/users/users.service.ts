import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { UsersRepository } from './users.repository.js';

// ============================================================
// 密码哈希工具（和上一步一样，保持不变）
// ============================================================

/** 把明文密码变成 “盐:哈希” 字符串 */
function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(plainPassword, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

/** 校验密码 */
function verifyPassword(plainPassword: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) {
    return false;
  }
  const derivedKey = scryptSync(plainPassword, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  return (
    derivedKey.length === expected.length &&
    timingSafeEqual(derivedKey, expected)
  );
}

// ============================================================
// 接口入参类型
// ============================================================
export interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

// ============================================================
// 业务逻辑层
// ============================================================
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService, // 由 JwtModule 提供，用来签发 token
  ) {}

  /** 注册（和上一步一样） */
  register(input: RegisterInput) {
    if (!input.email || !input.email.includes('@')) {
      throw new BadRequestException('邮箱格式不正确');
    }
    if (!input.password || input.password.length < 8) {
      throw new BadRequestException('密码至少 8 位');
    }
    if (!input.name || input.name.trim().length === 0) {
      throw new BadRequestException('昵称不能为空');
    }

    if (this.usersRepository.findByEmail(input.email)) {
      throw new ConflictException('该邮箱已被注册');
    }

    const passwordHash = hashPassword(input.password);
    const user = this.usersRepository.create({
      email: input.email,
      passwordHash,
      name: input.name.trim(),
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.created_at,
    };
  }

  /** 登录：校验通过后签发 JWT token */
  login(input: LoginInput) {
    const user = this.usersRepository.findByEmail(input.email);
    if (!user || !verifyPassword(input.password, user.password_hash)) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 签发 JWT：payload 里放用户标识（sub 是 JWT 标准字段）
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      name: user.name ?? '',
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }
}