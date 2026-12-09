import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Role } from '../common/decorators/roles.decorator';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export type PublicUser = Omit<User, 'passwordHash'>;

@Injectable()
export class UsersService implements OnModuleInit {
  private users: User[] = [];

  constructor(private readonly config: ConfigService) {}

  // Seed one staff account, because public registration only creates 'user'
  async onModuleInit(): Promise<void> {
    const email = this.config.get<string>('STAFF_EMAIL');
    const password = this.config.get<string>('STAFF_PASSWORD');
    if (!email || !password) return;
    await this.create({
      name: this.config.get<string>('STAFF_NAME') ?? 'Staff',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'staff',
    });
  }

  create(data: Omit<User, 'id'>): User {
    const user: User = { ...data, id: randomUUID(), email: data.email.toLowerCase() };
    this.users.push(user);
    return { ...user };
  }

  findByEmail(email: string): User | undefined {
    const user = this.users.find((u) => u.email === email.toLowerCase());
    return user ? { ...user } : undefined;
  }

  findById(id: string): User | undefined {
    const user = this.users.find((u) => u.id === id);
    return user ? { ...user } : undefined;
  }

  toPublic(user: User): PublicUser {
    const { passwordHash, ...safe } = user;
    return safe;
  }
}
