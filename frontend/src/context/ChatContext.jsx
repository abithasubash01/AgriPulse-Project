import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [activeContact, setActiveContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);

  // Computes deterministic roomId between two users
  const getRoomId = useCallback((userAId, userBId) => {
    if (!userAId || !userBId) return null;
    return [userAId, userBId].sort().join('_');
  }, []);

  const activeRoomId = activeContact && user ? getRoomId(user.id, activeContact.id) : null;
  const activeRoomRef = useRef(activeRoomId);
  activeRoomRef.current = activeRoomId;

  // Listen to socket chat events
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleReceiveMessage = (msg) => {
      // If message is for the currently open room, append it
      if (activeRoomRef.current && msg.roomId === activeRoomRef.current) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      } else {
        setUnreadTotal(prev => prev + 1);
      }
    };

    const handleMessageHistory = (history) => {
      setMessages(history || []);
      setLoadingHistory(false);
    };

    socket.on('receiveMessage', handleReceiveMessage);
    socket.on('messageHistory', handleMessageHistory);

    return () => {
      socket.off('receiveMessage', handleReceiveMessage);
      socket.off('messageHistory', handleMessageHistory);
    };
  }, [socket, isConnected]);

  // Open chat with a specific partner
  const openChat = useCallback((contact) => {
    if (!contact) return;
    setActiveContact(contact);
    setIsOpen(true);
    setLoadingHistory(true);
    setMessages([]);

    if (socket && isConnected && user?.id) {
      const roomId = [user.id, contact.id].sort().join('_');
      socket.emit('joinRoom', roomId);
      socket.emit('markAsRead', roomId);
    } else {
      // Mock history if socket or backend offline
      setTimeout(() => {
        setMessages([
          {
            id: 'm1',
            senderId: contact.id,
            content: `Namaste! Regarding your trade for ${contact.crop || 'produce'}, I am ready to negotiate best mandi rates.`,
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          }
        ]);
        setLoadingHistory(false);
      }, 400);
    }
  }, [socket, isConnected, user?.id]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const sendMessage = useCallback((content) => {
    if (!content.trim() || !activeContact || !user?.id) return;

    const roomId = getRoomId(user.id, activeContact.id);
    const newMsg = {
      id: `tmp-${Date.now()}`,
      roomId,
      senderId: user.id,
      receiverId: activeContact.id,
      content,
      createdAt: new Date().toISOString(),
      sender: { id: user.id, name: user.name },
    };

    // Optimistically update
    setMessages(prev => [...prev, newMsg]);

    if (socket && isConnected) {
      socket.emit('sendMessage', {
        roomId,
        receiverId: activeContact.id,
        content,
      });
    }
  }, [socket, isConnected, activeContact, user, getRoomId]);

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        setIsOpen,
        activeContact,
        messages,
        loadingHistory,
        unreadTotal,
        openChat,
        closeChat,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
