import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req, UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator';
import { TimingInterceptor } from '../common/timing.interceptor';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateSessionDto, UpdateSessionDto } from './dto/session.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventsService } from './events.service';
import { EventPolicy } from './event.policy';

@ApiBearerAuth()
@UseInterceptors(TimingInterceptor)
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll(@Req() req: any) {
    return this.events.findAll(req.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.events.findOne(id, req.user);
  }

  @Roles('admin', 'organizer')
  @Post()
  create(@Body() dto: CreateEventDto, @Req() req: any) {
    return this.events.create(dto, req.user);
  }

  @Roles('admin', 'organizer')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEventDto, @Req() req: any) {
    return this.events.update(id, dto, req.user);
  }

  @Roles('admin', 'organizer')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.events.remove(id, req.user);
  }

  @Get(':eventId/sessions')
  findSessions(@Param('eventId', ParseIntPipe) eventId: number, @Req() req: any) {
    return this.events.findSessions(eventId, req.user);
  }

  @Roles('admin', 'organizer')
  @Post(':eventId/sessions')
  createSession(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Body() dto: CreateSessionDto,
    @Req() req: any,
  ) {
    return this.events.createSession(eventId, dto, req.user);
  }

  @Roles('admin', 'organizer')
  @Patch(':eventId/sessions/:sessionId')
  updateSession(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Param('sessionId', ParseIntPipe) sessionId: number,
    @Body() dto: UpdateSessionDto,
    @Req() req: any,
  ) {
    return this.events.updateSession(eventId, sessionId, dto, req.user);
  }

  @Roles('admin', 'organizer')
  @Delete(':eventId/sessions/:sessionId')
  removeSession(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Param('sessionId', ParseIntPipe) sessionId: number,
    @Req() req: any,
  ) {
    return this.events.removeSession(eventId, sessionId, req.user);
  }
}
