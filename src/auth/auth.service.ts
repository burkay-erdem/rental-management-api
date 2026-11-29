import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service.js';
import type { LoginDto, RegisterDto, TokenResponseDto } from './auth.dto.js';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenResponseDto> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.users.create({ email: dto.email, passwordHash, fullName: dto.fullName });
    return this.issueToken(user.id, user.email);
  }

  async login(dto: LoginDto): Promise<TokenResponseDto> {
    const user = await this.users.findByEmailWithPassword(dto.email);
    // Same error for unknown email and wrong password, so accounts cannot be enumerated.
    const ok = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');
    return this.issueToken(user.id, user.email);
  }

  private async issueToken(userId: string, email: string): Promise<TokenResponseDto> {
    return { accessToken: await this.jwt.signAsync({ sub: userId, email }) };
  }
}
