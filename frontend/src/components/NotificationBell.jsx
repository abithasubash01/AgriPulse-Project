import React, { useRef, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  ExternalLink,
  MessageSquare,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  X
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

export const NotificationBell = () => {
  const {
    notifications,
    unreadCount,
    isDropdownOpen,
    setIsDropdownOpen,
    markAsRead,
    markAllAsRead,
    clearAll
  } = useNotifications();
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen, setIsDropdownOpen]);

  const getIcon = (type) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-cyan-400" />;
      case 'purchase_request':
        return <ShoppingCart className="w-4 h-4 text-[#00FF88]" />;
      case 'price_alert':
        return <TrendingUp className="w-4 h-4 text-amber-400" />;
      case 'enquiry':
        return <ExternalLink className="w-4 h-4 text-purple-400" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-emerald-400" />;
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return 'Just now';
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        title="Live Notifications"
        className="relative p-2 rounded-xl bg-gray-900/90 text-gray-300 border border-gray-800 hover:border-cyan-500/40 hover:text-white transition-all shadow-[0_0_10px_rgba(0,0,0,0.5)]"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#00FF88] text-black text-[10px] font-black rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(0,255,136,0.8)] animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isDropdownOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-[#0B0F19]/95 border border-cyan-500/30 backdrop-blur-xl shadow-[0_15px_35px_rgba(0,0,0,0.8),0_0_20px_rgba(0,255,136,0.15)] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">

          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-950/40 to-cyan-950/40 border-b border-cyan-500/20 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 font-tech">
                Live Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-[#00FF88]/20 text-[#00FF88] border border-[#00FF88]/40">
                  {unreadCount} New
                </span>
              )}
            </div>

            <div className="flex items-center space-x-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  title="Mark all as read"
                  className="p-1 rounded-lg text-gray-400 hover:text-[#00FF88] hover:bg-emerald-950/40 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  title="Clear all notifications"
                  className="p-1 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setIsDropdownOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-800/60 custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-cyan-950/50 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Bell className="w-5 h-5 opacity-40" />
                </div>
                <p className="text-xs text-gray-400 font-medium">All caught up!</p>
                <p className="text-[10px] text-gray-600 mt-0.5">No new notifications at this time.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-3.5 hover:bg-cyan-950/30 transition-all cursor-pointer flex items-start space-x-3 ${
                    notif.read ? 'opacity-70 bg-transparent' : 'bg-cyan-500/5'
                  }`}
                >
                  <div className="p-2 rounded-xl bg-gray-900 border border-gray-800 shrink-0 mt-0.5">
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-bold truncate ${notif.read ? 'text-gray-300' : 'text-white'}`}>
                        {notif.title}
                      </p>
                      <span className="text-[10px] font-mono text-gray-500 shrink-0">
                        {formatTime(notif.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                  {!notif.read && (
                    <div className="w-2 h-2 rounded-full bg-[#00FF88] shadow-[0_0_6px_#00FF88] shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
