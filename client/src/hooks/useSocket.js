import { useState, useEffect } from 'react';
import { getSocket } from '../services/socket.js';

/**
 * Hook para monitorear el estado de la conexión Socket.io
 */
export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connected' | 'connecting' | 'disconnected'

  useEffect(() => {
    const socket = getSocket();

    setIsConnected(socket.connected);
    setConnectionStatus(socket.connected ? 'connected' : 'connecting');

    const handleConnect = () => {
      setIsConnected(true);
      setConnectionStatus('connected');
    };

    const handleDisconnect = (reason) => {
      setIsConnected(false);
      setConnectionStatus(reason === 'io client disconnect' ? 'disconnected' : 'connecting');
    };

    const handleConnectError = () => {
      setIsConnected(false);
      setConnectionStatus('disconnected');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  return { isConnected, connectionStatus, socket: getSocket() };
}
