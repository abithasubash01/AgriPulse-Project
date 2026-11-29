import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  X,
  Minimize2,
  Maximize2,
  MessageSquare,
  User,
  Phone,
  Sparkles,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ChatBubble } from './ChatBubble';

export const ChatDrawer = () => {
  const {
    isOpen,
    setIsOpen,
    activeContact,
    messages,
    loadingHistory,
    sendMessage,
    closeChat,
    unreadTotal
  } = useChat();
  const { user } = useAuth();
  const { isConnected } = useSocket();

  const [input, setInput] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  // If user is not logged in, don't show drawer
  if (!user?.isLoggedIn) return null;

  // Suggested negotiation chips
  const suggestions = [
    'What is your final price per quintal?',
    'Can you deliver to the nearest APMC Mandi?',
    'Is the lot certified organic or graded A?',
    'I can arrange immediate payment via UPI / RTGS.',
  ];

  const handleSend = (e) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
  };

  const handleSuggestionClick = (text) => {
    sendMessage(text);
  };

  // If closed or no active contact, show floating quick-open button if there are unread messages
  if (!isOpen || !activeContact) {
    if (unreadTotal > 0) {
      return (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-20 z-40 px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-cyan-600 text-white font-bold text-xs shadow-[0_0_20px_rgba(0,255,136,0.4)] flex items-center space-x-2 border border-cyan-400/40 animate-bounce"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Chat Messages</span>
          <span className="bg-black/60 text-[#00FF88] px-2 py-0.5 rounded-full text-[10px]">
            {unreadTotal}
          </span>
        </button>
      );
    }
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[92vw] sm:w-[400px] shadow-2xl rounded-2xl overflow-hidden border border-cyan-500/40 backdrop-blur-2xl bg-[#0B0F19]/95 transition-all duration-300">

      {/* Drawer Header */}
      <div className="p-3.5 bg-gradient-to-r from-gray-900 via-cyan-950/60 to-emerald-950/60 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="relative p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 shrink-0">
            <User className="w-4 h-4" />
            <div
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-black ${
                isConnected ? 'bg-[#00FF88]' : 'bg-gray-500'
              }`}
              title={isConnected ? 'Real-time connected' : 'Connecting...'}
            />
          </div>
          <div className="truncate">
            <div className="flex items-center space-x-1.5">
              <h4 className="text-xs font-bold text-white truncate">
                {activeContact.name || 'Agri Trader'}
              </h4>
              <span className={`px-1.5 py-0.2 text-[9px] font-extrabold uppercase rounded border ${
                activeContact.role === 'farmer'
                  ? 'bg-emerald-950 text-[#00FF88] border-emerald-500/40'
                  : 'bg-cyan-950 text-cyan-400 border-cyan-500/40'
              }`}>
                {activeContact.role || 'Trader'}
              </span>
            </div>
            {activeContact.crop && (
              <p className="text-[10px] text-cyan-300/80 font-mono truncate">
                Trade: {activeContact.crop}
              </p>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-1 shrink-0">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={closeChat}
            className="p-1.5 text-gray-400 hover:text-red-400 rounded-lg hover:bg-red-950/40 transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body (Hidden when minimized) */}
      {!isMinimized && (
        <div className="flex flex-col h-[400px]">

          {/* Real-time sync banner */}
          <div className="px-3 py-1 bg-black/40 border-b border-gray-800/80 flex items-center justify-between text-[10px] text-gray-400">
            <div className="flex items-center space-x-1">
              {isConnected ? (
                <>
                  <Wifi className="w-3 h-3 text-[#00FF88]" />
                  <span className="text-[#00FF88] font-mono">Live Socket Active</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-400 font-mono">Direct Channel</span>
                </>
              )}
            </div>
            {activeContact.phone && (
              <span className="font-mono text-gray-500">
                +91 {activeContact.phone}
              </span>
            )}
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-3 overflow-y-auto custom-scrollbar space-y-2 bg-[#060911]/80">
            {loadingHistory ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4">
                <MessageSquare className="w-8 h-8 text-cyan-500/40 mb-2" />
                <p className="text-xs text-gray-300 font-medium">Start Direct Mandi Negotiation</p>
                <p className="text-[10px] text-gray-500 mt-1">
                  Discuss pricing, logistics, harvest date, and quality directly with {activeContact.name}.
                </p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <ChatBubble
                  key={msg.id || i}
                  message={msg}
                  isMe={msg.senderId === user.id}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick negotiation suggestions */}
          <div className="px-2 py-1.5 bg-gray-900/90 border-t border-gray-800 overflow-x-auto no-scrollbar flex space-x-1.5 shrink-0">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(s)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-[10px] text-cyan-300 hover:text-white hover:bg-cyan-900/60 transition-colors whitespace-nowrap"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Message Input Box */}
          <form onSubmit={handleSend} className="p-2.5 bg-gray-900/95 border-t border-cyan-500/20 flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type offer, price inquiry, or message..."
              className="flex-1 bg-black/60 border border-gray-700/80 focus:border-cyan-400 rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 text-black font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 shadow-[0_0_12px_rgba(0,255,136,0.3)] transition-all"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
};
