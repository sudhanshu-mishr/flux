
import React, { useState, useRef, useEffect } from 'react';
import { MESSAGE_STICKERS } from '../constants';
import { ChatThread, DirectMessage } from '../types';
import { Search, Send, MoreVertical, Phone, Video, ChevronLeft, CheckCheck, Sticker, X, Loader2 } from 'lucide-react';
import { simulateDMReply } from '../services/apiService';

const Messages: React.FC = () => {
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<Record<string, DirectMessage[]>>({});
  const [input, setInput] = useState('');
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find(c => c.id === activeChatId);
  const activeMessages = activeChatId ? (messages[activeChatId] || []) : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChatId, isTyping]);

  const handleSendMessage = async (text = input, type: 'text' | 'sticker' = 'text', stickerUrl?: string) => {
    if ((!text.trim() && type === 'text') || !activeChatId) return;

    const newMessage: DirectMessage = {
      id: Date.now().toString(),
      senderId: 'current-user',
      text: type === 'text' ? text : 'Sent a sticker',
      stickerUrl,
      type,
      timestamp: new Date()
    };

    setMessages(prev => ({
      ...prev,
      [activeChatId]: [...(prev[activeChatId] || []), newMessage]
    }));

    // Update last message preview
    setChats(prev => prev.map(c =>
      c.id === activeChatId
        ? { ...c, lastMessage: type === 'text' ? text : 'Start a sticker', timestamp: 'Now' }
        : c
    ));

    if (type === 'text') setInput('');
    setShowStickerPicker(false);

    // --- Simulate Reply ---
    setIsTyping(true);
    const reply = await simulateDMReply(activeChatId);

    if (activeChatId) { // Check if still active
      setMessages(prev => ({
        ...prev,
        [activeChatId]: [...(prev[activeChatId] || []), reply]
      }));
      setChats(prev => prev.map(c =>
        c.id === activeChatId
          ? { ...c, lastMessage: reply.text || 'Sent a sticker', timestamp: 'Now' }
          : c
      ));
    }
    setIsTyping(false);
  };

  return (
    <div className="h-full w-full flex overflow-hidden bg-flux-bg">
      {/* Chat List Sidebar */}
      <div className={`
        w-full md:w-80 flex-shrink-0 border-r border-flux-border flex flex-col bg-flux-surface/50 backdrop-blur-sm
        ${activeChatId ? 'hidden md:flex' : 'flex'}
      `}>
        <div className="p-4 border-b border-flux-border">
          <h1 className="text-xl font-bold text-flux-text mb-4 tracking-tight">Messages</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-flux-muted" size={16} />
            <input
              type="text"
              placeholder="Search people..."
              className="w-full bg-flux-bg border border-flux-border rounded-xl py-2 pl-10 pr-4 text-sm text-flux-text focus:outline-none focus:border-flux-accent transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chats.map(chat => (
            <div
              key={chat.id}
              onClick={() => setActiveChatId(chat.id)}
              className={`p-4 flex items-center gap-3 hover:bg-flux-border/50 transition-colors cursor-pointer border-b border-flux-border/30 ${activeChatId === chat.id ? 'bg-flux-accent/10 border-l-2 border-l-flux-accent' : ''}`}
            >
              <div className="relative">
                <img src={chat.user.avatar} alt={chat.user.name} className="w-12 h-12 rounded-full object-cover border border-flux-border" />
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-flux-bg"></div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-semibold text-flux-text truncate">{chat.user.name}</h3>
                  <span className="text-xs text-flux-muted">{chat.timestamp}</span>
                </div>
                <p className={`text-sm truncate ${chat.unread > 0 ? 'text-flux-text font-medium' : 'text-flux-muted'}`}>
                  {chat.lastMessage}
                </p>
              </div>
              {chat.unread > 0 && (
                <div className="w-5 h-5 bg-flux-accent rounded-full flex items-center justify-center text-[10px] text-white font-bold">
                  {chat.unread}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Conversation Area */}
      <div className={`
        flex-1 flex flex-col bg-flux-bg w-full h-full
        ${!activeChatId ? 'hidden md:flex' : 'flex'}
      `}>
        {activeChatId ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-flux-border flex items-center justify-between bg-flux-surface/30 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveChatId(null)}
                  className="md:hidden p-2 text-flux-text hover:bg-flux-border rounded-full"
                >
                  <ChevronLeft size={20} />
                </button>
                <img src={activeChat?.user.avatar} alt="Avatar" className="w-10 h-10 rounded-full object-cover" />
                <div>
                  <h3 className="font-bold text-flux-text">{activeChat?.user.name}</h3>
                  <p className="text-xs text-flux-muted">@{activeChat?.user.handle}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="p-2 text-flux-muted hover:text-flux-accent hover:bg-flux-border rounded-full transition-colors">
                  <Phone size={20} />
                </button>
                <button className="p-2 text-flux-muted hover:text-flux-accent hover:bg-flux-border rounded-full transition-colors">
                  <Video size={20} />
                </button>
                <button className="p-2 text-flux-muted hover:text-flux-text hover:bg-flux-border rounded-full transition-colors">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-center text-xs text-flux-muted my-4">Today</div>
              {activeMessages.map(msg => {
                const isMe = msg.senderId === 'current-user';
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                    {msg.type === 'text' ? (
                      <div className={`max-w-[70%] p-3 rounded-2xl ${isMe
                          ? 'bg-flux-accent text-white rounded-tr-sm'
                          : 'bg-flux-surface border border-flux-border text-flux-text rounded-tl-sm'
                        }`}>
                        <p className="text-sm">{msg.text}</p>
                        <div className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${isMe ? 'text-white/60' : 'text-flux-muted'}`}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isMe && <CheckCheck size={12} />}
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <img src={msg.stickerUrl} alt="Sticker" className="w-32 h-32 object-contain drop-shadow-md hover:scale-105 transition-transform" />
                        <div className={`text-[10px] mt-1 flex items-center justify-end gap-1 text-flux-muted`}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isMe && <CheckCheck size={12} />}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-flux-surface border border-flux-border text-flux-muted px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-xs font-mono">Typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-flux-surface/30 border-t border-flux-border relative">
              {showStickerPicker && (
                <div className="absolute bottom-full left-4 mb-2 bg-flux-surface border border-flux-border rounded-2xl p-4 shadow-2xl w-64 animate-in slide-in-from-bottom-5 z-20">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-bold text-flux-muted uppercase">Tech Stickers</span>
                    <button onClick={() => setShowStickerPicker(false)} className="text-flux-muted hover:text-flux-text"><X size={14} /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {MESSAGE_STICKERS.map(sticker => (
                      <button
                        key={sticker.id}
                        onClick={() => handleSendMessage('', 'sticker', sticker.url)}
                        className="p-1 hover:bg-flux-border rounded-lg transition-colors hover:scale-110"
                      >
                        <img src={sticker.url} alt={sticker.label} className="w-full h-auto" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 bg-flux-bg border border-flux-border rounded-full px-4 py-2 focus-within:border-flux-accent transition-colors">
                <button
                  onClick={() => setShowStickerPicker(!showStickerPicker)}
                  className={`p-1.5 rounded-full transition-colors ${showStickerPicker ? 'text-flux-accent bg-flux-accent/10' : 'text-flux-muted hover:text-flux-text hover:bg-flux-border'}`}
                >
                  <Sticker size={20} />
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-flux-text placeholder-flux-muted text-sm"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!input.trim()}
                  className="p-2 bg-flux-accent text-white rounded-full hover:scale-110 active:scale-95 transition-transform disabled:opacity-50 disabled:scale-100"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="hidden md:flex flex-1 flex-col items-center justify-center text-flux-muted">
            <div className="w-20 h-20 bg-flux-surface rounded-full flex items-center justify-center mb-4 border border-flux-border shadow-lg">
              <Send size={32} className="text-flux-accent" />
            </div>
            <h3 className="text-lg font-medium text-flux-text">Your Messages</h3>
            <p>Select a chat or start a new conversation.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
