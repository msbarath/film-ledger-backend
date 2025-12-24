// WebSocket service for real-time watchlist sync
import { WebSocketServer } from 'ws';

export const setupWebSocket = (server) => {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const rooms = new Map();

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data);

        switch (message.type) {
          case 'join_room':
            ws.roomId = message.roomId;
            if (!rooms.has(message.roomId)) {
              rooms.set(message.roomId, new Set());
            }
            rooms.get(message.roomId).add(ws);
            broadcast(message.roomId, { type: 'user_joined', user: message.user }, ws);
            break;

          case 'watchlist_update':
            broadcast(ws.roomId, { type: 'watchlist_sync', data: message.data }, ws);
            break;

          case 'leave_room':
            if (ws.roomId && rooms.has(ws.roomId)) {
              rooms.get(ws.roomId).delete(ws);
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket error:', error);
      }
    });

    ws.on('close', () => {
      if (ws.roomId && rooms.has(ws.roomId)) {
        rooms.get(ws.roomId).delete(ws);
      }
    });
  });

  const broadcast = (roomId, message, sender) => {
    if (!rooms.has(roomId)) return;
    rooms.get(roomId).forEach((client) => {
      if (client !== sender && client.readyState === 1) {
        client.send(JSON.stringify(message));
      }
    });
  };

  return wss;
};
