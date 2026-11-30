import { Injectable } from '@nestjs/common';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  refreshHash: string | null;
  roles: string[];
}

@Injectable()
export class UsersRepository {
  private users: User[] = [];

  findByEmail(email: string) {
    return this.users.find((u) => u.email === email);
  }

  findById(id: number) {
    return this.users.find((u) => u.id === id);
  }

  create(email: string, passwordHash: string): User {
    const user: User = {
      id: this.users.length + 1,
      email,
      passwordHash,
      refreshHash: null,
      roles: ['student'],
    };
    this.users.push(user);
    return user;
  }
}
