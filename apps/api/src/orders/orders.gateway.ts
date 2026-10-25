import {
    WebSocketGateway,
    WebSocketServer,
    OnGatewayConnection,
    OnGatewayDisconnect,
  } from '@nestjs/websockets';
  import { Logger } from '@nestjs/common';
  import { Server, Socket } from 'socket.io';
  
  @WebSocketGateway({
    cors: {
      origin: [
        'http://localhost:3000',
        process.env.WEB_URL ?? 'http://localhost:3000',
      ],
      credentials: true,
    },
  })
  export class OrdersGateway
    implements OnGatewayConnection, OnGatewayDisconnect
  {
    @WebSocketServer()
    server!: Server;
  
    private readonly logger = new Logger(OrdersGateway.name);
  
    handleConnection(client: Socket): void {
      this.logger.log(`Client connected: ${client.id}`);
    }
  
    handleDisconnect(client: Socket): void {
      this.logger.log(`Client disconnected: ${client.id}`);
    }
  }