
import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, Copy, Check, Sparkles, Terminal, Cpu } from 'lucide-react';
import { Chat } from "@google/genai";
import { createKtaiSession } from '../services/geminiService';
import NeonInput from './NeonInput';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

const KtaiChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      text: "System initialized. ⚡️\n\nI am **Ktai**, your coding companion. I can help you debug Python, design HTML sites, or just keep you motivated.\n\nWhat are we building today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const session = createKtaiSession();
    if (session) {
      setChatSession(session);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !chatSession) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const result = await chatSession.sendMessage({ message: userMsg.text });
      const responseText = result.text;
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMsg]);
    } catch (error: any) {
      console.error("Ktai Error:", error);
      
      let errorMessage = "⚠️ Connection interrupted. My neural link is unstable. Please try again.";
      
      // Check for quota limits
      const msg = error.message || error.toString();
      if (
        msg.includes('429') || 
        msg.includes('quota') || 
        msg.includes('RESOURCE_EXHAUSTED') || 
        error.status === 429 ||
        (error.error && error.error.code === 429)
      ) {
         errorMessage = "⚠️ CPU Overheated (Rate Limit Exceeded). I need a minute to cool down my processors. Please wait a bit before asking again.";
      }

      const errorMsg: Message = {
        id: Date.now().toString(),
        role: 'model',
        text: errorMessage,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  // Helper to render text with code blocks
  const renderContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        const match = part.match(/```(\w+)?\n([\s\S]*?)```/);
        const language = match ? match[1] : 'code';
        const code = match ? match[2] : part.slice(3, -3);
        
        return <CodeBlock key={index} code={code} language={language} />;
      }
      // Render standard text with bold support
      return (
        <span key={index} className="whitespace-pre-wrap leading-relaxed">
           {part.split(/(\*\*.*?\*\*)/g).map((subPart, i) => {
               if (subPart.startsWith('**') && subPart.endsWith('**')) {
                   return <strong key={i} className="text-flux-accent font-semibold">{subPart.slice(2, -2)}</strong>
               }
               return subPart;
           })}
        </span>
      );
    });
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-6 pb-24 md:pb-6 relative">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 animate-in slide-in-from-top-4">
        <div className="relative group">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.3)] border border-white/10 group-hover:scale-105 transition-transform">
                <Bot size={32} className="text-white" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-flux-bg rounded-full"></div>
        </div>
        <div>
            <h1 className="text-3xl font-bold text-flux-text tracking-tight flex items-center gap-2">
                Ktai <span className="text-xs bg-flux-accent/10 text-flux-accent px-2 py-0.5 rounded-full border border-flux-accent/20 font-mono tracking-wider">AI ASSIST</span>
            </h1>
            <p className="text-flux-muted text-sm">Coding Architect & Motivator</p>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-flux-surface/30 backdrop-blur-xl border border-flux-border rounded-[2rem] shadow-2xl overflow-hidden flex flex-col relative">
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 scrollbar-thin scrollbar-thumb-flux-border scrollbar-track-transparent">
            {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                    <div className={`max-w-[90%] md:max-w-[80%] rounded-3xl p-5 ${
                        msg.role === 'user' 
                        ? 'bg-flux-accent text-white rounded-tr-sm shadow-lg shadow-flux-accent/10' 
                        : 'bg-flux-bg/80 border border-flux-border text-flux-text rounded-tl-sm shadow-xl'
                    }`}>
                        {msg.role === 'model' && (
                            <div className="flex items-center gap-2 text-xs text-flux-muted mb-3 font-mono uppercase tracking-wider">
                                <Sparkles size={12} className="text-flux-accent" /> Ktai Response
                            </div>
                        )}
                        <div className="text-sm md:text-base">
                            {renderContent(msg.text)}
                        </div>
                        <div className={`text-[10px] mt-2 opacity-50 ${msg.role === 'user' ? 'text-white' : 'text-flux-muted'} text-right`}>
                            {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                    </div>
                </div>
            ))}
            
            {isTyping && (
                <div className="flex justify-start animate-in fade-in">
                    <div className="bg-flux-bg/80 border border-flux-border px-6 py-4 rounded-3xl rounded-tl-sm flex items-center gap-2">
                        <Cpu size={16} className="text-flux-accent animate-pulse" />
                        <span className="text-xs text-flux-muted font-mono animate-pulse">Processing logic...</span>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-flux-bg/50 border-t border-flux-border backdrop-blur-md">
            <div className="flex items-center gap-4">
                <div className="flex-1">
                    <NeonInput
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder="Ask Ktai a coding question..."
                        containerClassName="w-full"
                    />
                </div>
                
                <button 
                    onClick={handleSend}
                    disabled={!input.trim() || isTyping}
                    className="p-4 bg-flux-text text-flux-bg rounded-2xl hover:bg-white hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 transition-all shadow-lg shadow-flux-glow/20 flex-shrink-0"
                >
                    <Send size={24} className={isTyping ? 'opacity-0' : 'opacity-100'} />
                    {isTyping && <div className="absolute inset-0 flex items-center justify-center"><div className="w-5 h-5 border-2 border-flux-bg border-t-transparent rounded-full animate-spin"></div></div>}
                </button>
            </div>
            <div className="text-center mt-3 text-[10px] text-flux-muted/40 font-mono">
                Powered by Gemini 2.5 Flash Lite · Flux AI Engine
            </div>
        </div>
      </div>
    </div>
  );
};

// Sub-component for rendering code blocks
const CodeBlock = ({ code, language }: { code: string, language: string }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="my-4 rounded-xl overflow-hidden border border-flux-border bg-[#0d0d0d] shadow-lg group">
            <div className="flex justify-between items-center px-4 py-2 bg-[#1a1a1a] border-b border-white/5">
                <span className="text-xs font-mono text-flux-accent uppercase">{language || 'code'}</span>
                <button 
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
                >
                    {copied ? <Check size={14} className="text-green-400 animate-bounce" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                </button>
            </div>
            <div className="p-4 overflow-x-auto custom-scrollbar">
                <pre className="text-sm font-mono text-gray-300 leading-tight">
                    <code>{code.trim()}</code>
                </pre>
            </div>
        </div>
    );
};

export default KtaiChat;
