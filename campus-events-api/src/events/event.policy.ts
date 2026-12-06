import { Injectable } from '@nestjs/common';
import type { AuthUser, CampusEvent } from './events.service';

@Injectable()
export class EventPolicy {
  canManage(user: AuthUser, event: CampusEvent): boolean {
    if (user.roles.includes('admin')) return true;
    return user.roles.includes('organizer') && event.ownerId === user.id;
  }

  canView(user: AuthUser, event: CampusEvent): boolean {
    return event.isPublished || this.canManage(user, event);
  }
}