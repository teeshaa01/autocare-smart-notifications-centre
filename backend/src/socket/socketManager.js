const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

let ioInstance = null;

function getUserRoom(userId) {
  return `user:${String(userId)}`;
}

function initSocketServer(httpServer) {
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Socket origin not allowed by CORS'));
      },
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
    transports: ['websocket', 'polling'],
  });

  // Authenticate every socket handshake via JWT
  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication token required for WebSocket connection'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name email role');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = String(socket.user._id);
    const room = getUserRoom(userId);
    socket.join(room);

    if (socket.user.role === 'admin') {
      socket.join('role:admin');
    }

    const activeConnections = ioInstance.sockets.adapter.rooms.get(room)?.size || 1;
    console.log(
      `[Socket.IO] Connected: ${socket.user.email} (${socket.id}) | Active sessions for user: ${activeConnections}`
    );

    socket.emit('connection:ready', {
      userId,
      socketId: socket.id,
      activeSessions: activeConnections,
      serverTime: new Date().toISOString(),
    });

    // Notify other tabs/browsers of same user about active session count
    socket.to(room).emit('session:presence', { activeSessions: activeConnections });

    socket.on('disconnect', (reason) => {
      const remaining = ioInstance.sockets.adapter.rooms.get(room)?.size || 0;
      console.log(
        `[Socket.IO] Disconnected: ${socket.user.email} (${socket.id}) | Reason: ${reason} | Remaining: ${remaining}`
      );
      ioInstance.to(room).emit('session:presence', { activeSessions: remaining });
    });

    socket.on('error', (err) => {
      console.error(`[Socket.IO] Socket error for ${socket.id}:`, err.message);
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToUser(userId, eventName, payload) {
  if (!ioInstance) {
    return { delivered: false, recipientCount: 0, note: 'Socket.IO server not initialized' };
  }
  const room = getUserRoom(userId);
  const recipientCount = ioInstance.sockets.adapter.rooms.get(room)?.size || 0;
  ioInstance.to(room).emit(eventName, payload);

  return {
    delivered: recipientCount > 0,
    recipientCount,
    note:
      recipientCount > 0
        ? `Broadcast to ${recipientCount} connected session(s).`
        : 'Saved in database; no active browser session connected right now.',
  };
}

function closeSocketServer() {
  if (ioInstance) {
    ioInstance.close();
    ioInstance = null;
  }
}

module.exports = {
  initSocketServer,
  getIO,
  getUserRoom,
  emitToUser,
  closeSocketServer,
};
