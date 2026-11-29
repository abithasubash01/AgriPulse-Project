import React from 'react';

export const ChatBubble = ({ message, isMe }) => {
  const timeStr = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} mb-3`}>
      {!isMe && message.sender?.name && (
        <span className="text-[10px] text-gray-400 mb-1 ml-1 font-semibold">
          {message.sender.name}
        </span>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words shadow-md ${
          isMe
            ? 'bg-gradient-to-r from-emerald-600 to-cyan-600 text-white rounded-br-none border border-emerald-400/30 shadow-[0_0_15px_rgba(0,255,136,0.15)]'
            : 'bg-gray-800/90 text-gray-200 rounded-bl-none border border-gray-700/80 shadow-[0_0_10px_rgba(0,0,0,0.3)]'
        }`}
      >
        <p>{message.content}</p>
      </div>
      <span className="text-[9px] text-gray-500 mt-1 mx-1 font-mono">
        {timeStr}
      </span>
    </div>
  );
};
