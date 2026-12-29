import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5000';

export const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling'],
  autoConnect: true,
});

socket.on('connect', () => {
  console.log('[Socket.io Client] Connected with ID:', socket.id);
});

socket.on('disconnect', () => {
  console.log('[Socket.io Client] Disconnected from server');
});

socket.on('connect_error', (err) => {
  console.warn('[Socket.io Client] Connection error:', err.message);
});

// Live alerts arrive in a room of your own. The token proves to the server who you are.
export const joinUserRoom = () => {
  const token = localStorage.getItem('pathprohori_token');
  if (token) socket.emit('JOIN_USER_ROOM', token);
};

export const leaveUserRoom = () => socket.emit('LEAVE_USER_ROOM');

export default socket;
