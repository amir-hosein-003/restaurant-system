import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { OrderItem } from '@restaurant/types';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', process.env.WEB_URL ?? 'http://localhost:3000'],
    credentials: true,
  },
})
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('order.join')
  handleJoinOrder(
    @MessageBody() payload: { orderNumber: number },
    @ConnectedSocket() client: Socket,
  ) {
    const roomName = `order_${payload.orderNumber}`;

    client.join(roomName);

    this.logger.log(`Client ${client.id} joined room ${roomName}`);

    return { success: true };
  }

  emitOrderStatusUpdated(payload: {
    orderNumber: number;
    status: string;
    orderItems: OrderItem[];
  }): void {
    const roomName = `order_${payload.orderNumber}`;

    this.server.to(roomName).emit('order.status.updated', payload);

    this.logger.log(`Emitted order.status.updated to ${roomName} status => ${payload.status}`);
  }
}
