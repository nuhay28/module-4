import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateSessionDto, UpdateSessionDto } from './dto/session.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventPolicy } from './event.policy';
import { EventsGateway } from './events.gateway';

export interface AuthUser {
  id: number;
  roles: string[];
}

export interface CampusEvent {
  id: number;
  ownerId: number;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  category: string;
  isPublished: boolean;
  posterFile?: string;
}

export interface EventSession {
  id: number;
  eventId: number;
  title: string;
  startsAt: string;
}

@Injectable()
export class EventsService {
  constructor(
    private readonly policy: EventPolicy,
    private readonly gateway: EventsGateway,
  ) {}

  private events: CampusEvent[] = [
    {
      id: 1,
      ownerId: 2,
      title: 'Welcome Week Kickoff',
      description: 'Campus orientation and student club showcase.',
      location: 'Main Auditorium',
      eventDate: '2026-12-01T10:00:00.000Z',
      category: 'general',
      isPublished: true,
    },
  ];
  private sessions: EventSession[] = [];
  private nextId = 2;
  private nextSessionId = 1;

  findAll(user: AuthUser): CampusEvent[] {
    return this.events.filter((event) => this.canView(event, user));
  }

  findOne(id: number, user: AuthUser): CampusEvent {
    const event = this.getEvent(id);
    if (!this.canView(event, user)) {
      throw new NotFoundException(`Event with id ${id} not found`);
    }
    return event;
  }

  create(dto: CreateEventDto, user: AuthUser): CampusEvent {
    const event: CampusEvent = { ...dto, id: this.nextId++, ownerId: user.id };
    this.events.push(event);
    return event;
  }

  update(id: number, dto: UpdateEventDto, user: AuthUser): CampusEvent {
    const event = Object.assign(this.getManaged(id, user), dto);
    this.gateway.notify('event.updated', event);
    return event;
  }

  remove(id: number, user: AuthUser) {
    this.getManaged(id, user);
    this.events = this.events.filter((e) => e.id !== id);
    this.sessions = this.sessions.filter((s) => s.eventId !== id);
    return { message: 'Event deleted' };
  }

  findSessions(eventId: number, user: AuthUser): EventSession[] {
    this.findOne(eventId, user);
    return this.sessions.filter((s) => s.eventId === eventId);
  }

  createSession(eventId: number, dto: CreateSessionDto, user: AuthUser): EventSession {
    this.getManaged(eventId, user);
    const session: EventSession = { ...dto, id: this.nextSessionId++, eventId };
    this.sessions.push(session);
    return session;
  }

  updateSession(eventId: number, id: number, dto: UpdateSessionDto, user: AuthUser): EventSession {
    const event = this.getManaged(eventId, user);
    const session = Object.assign(this.getSession(eventId, id), dto);
    this.gateway.notify('session.updated', event, { sessionId: session.id });
    return session;
  }

  removeSession(eventId: number, id: number, user: AuthUser) {
    this.getManaged(eventId, user);
    const session = this.getSession(eventId, id);
    this.sessions = this.sessions.filter((s) => s !== session);
    return { message: 'Session deleted' };
  }

  setPoster(id: number, filename: string, user: AuthUser) {
    const event = this.getManaged(id, user); // 404 if not the owner
    const oldFile = event.posterFile;
    event.posterFile = filename;
    return { eventId: event.id, posterFile: filename, oldFile };
  }

  getPosterFile(id: number, user: AuthUser): string {
    const event = this.findOne(id, user); // 404 if hidden from this user
    if (!event.posterFile) throw new NotFoundException('Poster not found');
    return event.posterFile;
  }

  private getEvent(id: number): CampusEvent {
    const event = this.events.find((e) => e.id === id);
    if (!event) throw new NotFoundException(`Event with id ${id} not found`);
    return event;
  }

  private canView(event: CampusEvent, user: AuthUser): boolean {
    return this.policy.canView(user, event);
  }

  private getManaged(id: number, user: AuthUser): CampusEvent {
    const event = this.getEvent(id);
    if (!this.policy.canManage(user, event)) {
      // Same message as a missing event, so the API doesn't reveal it exists
      throw new NotFoundException(`Event with id ${id} not found`);
    }
    return event;
  }

  private getSession(eventId: number, id: number): EventSession {
    const session = this.sessions.find((s) => s.id === id && s.eventId === eventId);
    if (!session) throw new NotFoundException('Session not found for this event');
    return session;
  }
}