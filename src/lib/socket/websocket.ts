import { Server as SocketIOServer } from 'socket.io';
import http from 'http';

let io: SocketIOServer | null = null;
const activeSockets: Set<any> = new Set();

export function initSocketServer() {
  if (io) return io;

  try {
    const server = http.createServer();
    io = new SocketIOServer(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    io.on('connection', (socket) => {
      console.log(`WebSocket Server (Port 3001): Client connected (${socket.id}).`);
      activeSockets.add(socket);

      socket.on('subscribe_broker', (brokerAccountId: string) => {
        socket.join(`broker_${brokerAccountId}`);
        console.log(`WebSocket Server: Client (${socket.id}) subscribed to broker_${brokerAccountId}.`);
      });

      socket.on('disconnect', () => {
        console.log(`WebSocket Server: Client disconnected (${socket.id}).`);
        activeSockets.delete(socket);
      });
    });

    const PORT = 3001;
    server.listen(PORT, () => {
      console.log(`WebSocket Server: Standalone Socket.IO server running on port ${PORT}.`);
    });
  } catch (err) {
    console.error('Failed to initialize standalone WebSocket Server:', err);
  }

  return io;
}

// Push updates to subscribed clients
export function notifyDashboardUpdate(brokerAccountId: string, dashboardData: any) {
  // Ensure server is initialized
  ensureSocketServer();
  
  if (io) {
    io.to(`broker_${brokerAccountId}`).emit('dashboard_updated', dashboardData);
    console.log(`WebSocket Server: Dispatched dashboard update event to broker_${brokerAccountId}.`);
  } else {
    console.log(`WebSocket Server (Offline): Dashboard updated for ${brokerAccountId} (no active socket client).`);
  }
}

function ensureSocketServer() {
  if (!io) {
    initSocketServer();
  }
}
