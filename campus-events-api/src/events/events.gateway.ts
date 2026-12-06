import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { EventPolicy } from './event.policy';
import type { CampusEvent } from './events.service';

@WebSocketGateway({ cors: { origin: true } })
export class EventsGateway implements OnGatewayInit {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly policy: EventPolicy,
  ) {}

  // Only users with a valid access token can connect
  afterInit(server: Server) {
    server.use(async (socket: Socket, next) => {
      try {
        const payload = await this.jwt.verifyAsync(socket.handshake.auth?.token, {
          secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
          algorithms: ['HS256'],
        });
        socket.data.user = { id: payload.sub, roles: payload.roles };
        socket.data.expiresAt = payload.exp * 1000;
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  // Send the message only to users who are allowed to view this event
  notify(type: string, event: CampusEvent, extra: Record<string, unknown> = {}) {
    for (const socket of this.server.sockets.sockets.values()) {
      if (Date.now() >= socket.data.expiresAt) {
        socket.disconnect(true);
        continue;
      }
      if (this.policy.canView(socket.data.user, event)) {
        socket.emit(type, { eventId: event.id, title: event.title, ...extra });
      }
    }
  }
}