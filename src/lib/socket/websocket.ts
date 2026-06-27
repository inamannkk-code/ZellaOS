import { Server as SocketIOServer } from 'socket.io';
import http from 'http';

let io: SocketIOServer | null = null;
const activeSockets: Set<any> = new Set();

export function initSocketServer() {
  const isVercel = process.env.VERCEL === '1';
  if (isVercel) {
    return null;
  }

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

      // Broker sync notifications room
      socket.on('subscribe_broker', (brokerAccountId: string) => {
        socket.join(`broker_${brokerAccountId}`);
        console.log(`WebSocket Server: Client (${socket.id}) subscribed to broker_${brokerAccountId}.`);
      });

      // Join support ticket chat room
      socket.on('join_room', (ticketId: string) => {
        socket.join(`ticket_${ticketId}`);
        console.log(`WebSocket Server: Client (${socket.id}) joined ticket room ticket_${ticketId}.`);
      });

      // Real-time message broadcasting
      socket.on('chat_message', (data: { ticketId: string; message: any }) => {
        const { ticketId, message } = data;
        io?.to(`ticket_${ticketId}`).emit('chat_message', message);
        console.log(`WebSocket Server: Dispatched chat_message to room ticket_${ticketId}`);
      });

      // Typing indicators state sharing
      socket.on('typing_state', (data: { ticketId: string; senderName: string; isTyping: boolean }) => {
        const { ticketId, senderName, isTyping } = data;
        socket.to(`ticket_${ticketId}`).emit('typing_state', { senderName, isTyping });
      });

      // Read receipts seen marks updates
      socket.on('message_read', (data: { ticketId: string; messageId: string; readerId: string }) => {
        const { ticketId, messageId, readerId } = data;
        io?.to(`ticket_${ticketId}`).emit('message_read', { messageId, readerId });
      });

      // Agent assignment transfer updates
      socket.on('agent_assigned', (data: { ticketId: string; agentName: string }) => {
        const { ticketId, agentName } = data;
        io?.to(`ticket_${ticketId}`).emit('agent_assigned', { agentName });
        console.log(`WebSocket Server: Ticket_${ticketId} assigned to agent ${agentName}`);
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
