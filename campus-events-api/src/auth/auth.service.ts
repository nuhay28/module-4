import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { LoginDto, RegisterDto } from './auth.dto';
import { User, UsersRepository } from './users.repository';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    const passwordHash = await argon2.hash(dto.password);
    if (this.users.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    const user = this.users.create(email, passwordHash);
    return { id: user.id, email: user.email, roles: user.roles };
  }

  async login(dto: LoginDto) {
    const user = this.users.findByEmail(dto.email.toLowerCase());
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueTokens(user);
  }

  async refresh(token: string) {
    let payload: { sub: number };
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const user = this.users.findById(payload.sub);
    const storedHash = user?.refreshHash;
    if (!user || !storedHash || !(await argon2.verify(storedHash, token))) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    // stops two simultaneous requests from using the same token
    if (user.refreshHash !== storedHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    user.refreshHash = null;
    return this.issueTokens(user);
  }

  logout(userId: number) {
    const user = this.users.findById(userId);
    if (user) user.refreshHash = null;
    return { message: 'Logged out' };
  }

  private async issueTokens(user: User) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, roles: user.roles },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
        algorithm: 'HS256',
      },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
        algorithm: 'HS256',
        jwtid: randomUUID(),
      },
    );
    user.refreshHash = await argon2.hash(refreshToken);
    return { accessToken, refreshToken };
  }
}
