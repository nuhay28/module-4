import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

export interface Task {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class TasksService {
  private tasks: Task[] = [];

  create(ownerId: string, dto: CreateTaskDto): Task {
    const now = new Date().toISOString();
    const task: Task = { id: randomUUID(), ...dto, ownerId, createdAt: now, updatedAt: now };
    this.tasks.push(task);
    return { ...task };
  }

  findForUser(ownerId: string): Task[] {
    return this.tasks.filter((t) => t.ownerId === ownerId).map((t) => ({ ...t }));
  }

  findAll(): Task[] {
    return this.tasks.map((t) => ({ ...t }));
  }

  findOneForUser(id: string, ownerId: string): Task {
    return { ...this.getOwned(id, ownerId) };
  }

  updateForUser(id: string, ownerId: string, dto: UpdateTaskDto): Task {
    const task = this.getOwned(id, ownerId);
    Object.assign(task, dto, { updatedAt: new Date().toISOString() });
    return { ...task };
  }

  removeForUser(id: string, ownerId: string) {
    const task = this.getOwned(id, ownerId);
    this.tasks = this.tasks.filter((t) => t !== task);
    return { message: 'Task deleted' };
  }

  // finds by task id AND owner id; someone else's task looks like a missing one (404)
  private getOwned(id: string, ownerId: string): Task {
    const task = this.tasks.find((t) => t.id === id && t.ownerId === ownerId);
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }
}
