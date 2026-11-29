import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

/**
 * NotificationProvider — listens to Socket.IO events for real-time notifications.
 * Events: newEnquiry, newPurchaseRequest, priceAlertTriggered, newMessage
 */
export const NotificationProvider = ({ children }) => {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Recalculate unread count
  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.read).length);
  }, [notifications]);

  // Register socket event listeners
  useEffect(() => {
    if (!socket || !isConnected || !user?.isLoggedIn) return;

    // Join the user's personal notification room
    socket.emit('joinNotificationRoom', `user:${user.id}`);

    const handleNewEnquiry = (data) => {
      addNotification({
        type: 'enquiry',
        title: 'New Buyer Enquiry',
        message: `${data.buyerName || 'A buyer'} enquired about your ${data.cropName || 'crop'} listing`,
        icon: '📩',
        data,
      });
    };

    const handleNewPurchaseRequest = (data) => {
      addNotification({
        type: 'purchase_request',
        title: 'New Purchase Request',
        message: `${data.buyerName || 'A buyer'} wants to buy ${data.quantityKg || ''}kg of ${data.crop || 'your crop'}`,
        icon: '🛒',
        data,
      });
    };

    const handlePriceAlertTriggered = (data) => {
      addNotification({
        type: 'price_alert',
        title: 'Price Alert Triggered!',
        message: `${data.commodity || 'Crop'} reached ₹${data.currentPrice || data.targetPrice}/quintal at ${data.market || 'your mandi'}`,
        icon: '🔔',
        data,
      });
    };

    const handleNewMessage = (data) => {
      addNotification({
        type: 'message',
        title: 'New Message',
        message: `${data.senderName || 'Someone'}: ${(data.content || '').slice(0, 60)}${(data.content || '').length > 60 ? '...' : ''}`,
        icon: '💬',
        data,
      });
    };

    socket.on('newEnquiry', handleNewEnquiry);
    socket.on('newPurchaseRequest', handleNewPurchaseRequest);
    socket.on('priceAlertTriggered', handlePriceAlertTriggered);
    socket.on('newMessage', handleNewMessage);

    return () => {
      socket.off('newEnquiry', handleNewEnquiry);
      socket.off('newPurchaseRequest', handleNewPurchaseRequest);
      socket.off('priceAlertTriggered', handlePriceAlertTriggered);
      socket.off('newMessage', handleNewMessage);
    };
  }, [socket, isConnected, user?.isLoggedIn, user?.id]);

  const addNotification = useCallback((notif) => {
    const newNotif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...notif,
      read: false,
      timestamp: new Date().toISOString(),
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 50)); // Keep max 50

    // Play a subtle notification sound
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRl9vT19teleXBld2F2ZWZtdCAQAAAAAQABAESsAABErAAAEAAQAGRhdGE=');
      audio.volume = 0.3;
      audio.play().catch(() => {}); // Ignore autoplay restrictions
    } catch {
      // Silently fail
    }
  }, []);

  const markAsRead = useCallback((id) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isDropdownOpen,
        setIsDropdownOpen,
        markAsRead,
        markAllAsRead,
        clearAll,
        addNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
