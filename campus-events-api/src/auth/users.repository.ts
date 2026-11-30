import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  refreshHash: string | null;
  roles: string[];
}

@Injectable()
export class UsersRepository implements OnModuleInit {
  private users: User[] = [];

  constructor(private readonly config: ConfigService) {}

  // Demo accounts: ids 1, 2 and 3
  async onModuleInit() {
    const hash = await argon2.hash(this.config.getOrThrow<string>('SEED_PASSWORD'));
    this.create('admin@example.com', hash, ['admin']);
    this.create('organizer@example.com', hash, ['organizer']);
    this.create('organizer2@example.com', hash, ['organizer']);
  }

  findByEmail(email: string) {
    return this.users.find((u) => u.email === email);
  }

  findById(id: number) {
    return this.users.find((u) => u.id === id);
  }

  create(email: string, passwordHash: string, roles: string[] = ['student']): User {
    const user: User = {
      id: this.users.length + 1,
      email,
      passwordHash,
      refreshHash: null,
      roles,
    };
    this.users.push(user);
    return user;
  }
}
