import { JwtModule } from '@nestjs/jwt';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventPolicy } from './event.policy';
import { EventsGateway } from './events.gateway';
import { PosterController } from './poster.controller';

@Module({
  imports: [AuthModule, JwtModule.register({})],
  controllers: [EventsController, PosterController],
  providers: [EventsService, EventPolicy, EventsGateway],
})
export class EventsModule {}