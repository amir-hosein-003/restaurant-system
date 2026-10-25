
'use client';

import { useEffect } from 'react';
import { socket } from '@/lib/socket';

export function SocketConnection() {
  useEffect(() => {
    socket.connect();

    const handleConnect = () => {
      console.log('Socket connected:', socket.id);
    };

    const handleDisconnect = (reason: string) => {
      console.log('Socket disconnected:', reason);
    };

    const handleConnectError = (error: Error) => {
      console.error('Socket connection error:', error.message);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
    };
  }, []);

  return null;
}
