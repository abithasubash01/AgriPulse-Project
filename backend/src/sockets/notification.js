/**
 * Notification Socket.IO handlers.
 * Real-time notifications for alerts, purchase requests, and enquiries.
 */

const logger = require('../utils/logger');

function registerNotificationHandlers(io, socket) {
  const userId = socket.user.id;

  // Auto-join the user's private notification channel
  socket.join(`user:${userId}`);
  logger.debug(`User ${userId} joined notification channel user:${userId}`);

  socket.on('joinNotificationRoom', (room) => {
    socket.join(room);
    logger.debug(`User ${userId} joined explicit notification room ${room}`);
  });

  socket.on('leaveNotificationRoom', (room) => {
    socket.leave(room);
    logger.debug(`User ${userId} left notification room ${room}`);
  });
}

module.exports = { registerNotificationHandlers };
