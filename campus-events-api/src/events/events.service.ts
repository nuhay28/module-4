import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';

export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  category: string;
  isPublished: boolean;
}

@Injectable()
export class EventsService {
  private events: CampusEvent[] = [
    {
      id: 1,
      title: 'Welcome Week Kickoff',
      description: 'Campus orientation and student club showcase.',
      location: 'Main Auditorium',
      eventDate: '2026-12-01T10:00:00.000Z',
      category: 'general',
      isPublished: true,
    },
  ];
  private nextId = 2;

  findAll(): CampusEvent[] {
    return this.events;
  }

  findOne(id: number): CampusEvent {
    const event = this.events.find((item) => item.id === id);
    if (!event) {
      throw new NotFoundException(`Event with id ${id} not found`);
    }
    return event;
  }

  create(body: CreateEventDto): CampusEvent {
    const newEvent: CampusEvent = {
      id: this.nextId++,
      ...body,
    };
    this.events.push(newEvent);
    return newEvent;
  }
}