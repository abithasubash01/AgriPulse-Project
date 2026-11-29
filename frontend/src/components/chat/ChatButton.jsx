import React from 'react';
import { MessageSquare } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';

export const ChatButton = ({
  contact,
  variant = 'default',
  label = 'Chat Live',
  className = ''
}) => {
  const { openChat } = useChat();
  const { user, setIsAuthModalOpen } = useAuth();

  const handleClick = (e) => {
    e.stopPropagation();
    if (!user?.isLoggedIn) {
      setIsAuthModalOpen(true);
      return;
    }
    openChat(contact);
  };

  if (variant === 'icon') {
    return (
      <button
        onClick={handleClick}
        title={`Chat with ${contact?.name || 'Trader'}`}
        className={`p-2 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 hover:text-white hover:bg-cyan-900/60 transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)] ${className}`}
      >
        <MessageSquare className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      className={`px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600/30 to-cyan-600/30 border border-cyan-500/40 text-cyan-300 hover:text-white hover:border-cyan-400 hover:bg-cyan-500/20 text-xs font-bold transition-all flex items-center space-x-1.5 shadow-[0_0_12px_rgba(6,182,212,0.2)] ${className}`}
    >
      <MessageSquare className="w-3.5 h-3.5 text-[#00FF88]" />
      <span>{label}</span>
    </button>
  );
};
