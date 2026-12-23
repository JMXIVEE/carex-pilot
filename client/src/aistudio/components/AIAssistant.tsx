import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../../lib/api';
import {
  Bot,
  Send,
  X,
  ShieldAlert,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

export const AIAssistant: React.FC = () => {
  const { isAiAssistantOpen, setIsAiAssistantOpen, setCurrentView } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      sender: 'assistant',
      text: `Hi! I'm CARE X PILOT AI.\n\nI can help you with:\n• Finding and comparing verified caretakers\n• Booking & scheduling home care visits\n• Caretaker Gemini certificate verification\n• Subscription plans & Instant Care (₹99)\n• General home caregiving guidance\n\nAsk me anything below!`,
      timestamp: 'Just now',
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'How do I book a verified caretaker?',
    'Explain CareX Instant Care (₹99)',
    'How does Gemini verify caretakers?',
    'Tips for home elderly fall prevention',
  ];

  useEffect(() => {
    if (isAiAssistantOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAiAssistantOpen]);

  const handleResetChat = () => {
    setMessages([messages[0]]);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome_1')
      .slice(-6)
      .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiRequest('/assistant/chat', {
        method: 'POST',
        body: { message: query.trim(), history: historyPayload },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          sender: 'assistant',
          text: data.reply || 'I am here to assist with finding care on CareX Pilot.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_err_${Date.now()}`,
          sender: 'assistant',
          text: err?.message || 'Unable to reach CARE X PILOT AI right now. Please try again shortly.',
          timestamp: 'Just now',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!isAiAssistantOpen && (
        <button
          onClick={() => setIsAiAssistantOpen(true)}
          data-testid="ai-assistant-open"
          className="fixed bottom-6 right-6 z-50 group flex items-center gap-2.5 px-4 py-3 cx-dark-gradient text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all border border-indigo-400/30"
          aria-label="Open CARE X PILOT AI"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-indigo-300" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
          </div>
          <span className="text-xs font-extrabold tracking-wide text-white leading-tight hidden sm:inline">
            CARE X PILOT AI
          </span>
        </button>
      )}

      {isAiAssistantOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[94vw] sm:w-[420px] h-[580px] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="cx-dark-gradient text-white p-4 flex items-center justify-between shrink-0 border-b border-indigo-800/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white tracking-wide">CARE X PILOT AI</h3>
                <p className="text-[11px] text-slate-300">Powered by Gemini AI</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleResetChat}
                disabled={loading}
                title="Reset conversation"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsAiAssistantOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border-b border-amber-200/80 px-3.5 py-2 flex items-start gap-2 text-[11px] text-amber-900 shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              Not a medical diagnostic or emergency service. Call <strong>112 / 108</strong> for medical emergencies.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/60">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.sender === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-indigo-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap shadow-xs ${
                    m.sender === 'user'
                      ? 'bg-indigo-700 text-white rounded-tr-xs'
                      : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs'
                  }`}
                >
                  <div>{m.text}</div>
                  <span className="block text-[10px] mt-1 text-right opacity-65">{m.timestamp}</span>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-white p-3 rounded-xl border border-slate-200 max-w-[70%]">
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                <span>Gemini AI is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {quickPrompts.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={loading}
                className="whitespace-nowrap text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 border border-slate-200"
              >
                {q}
              </button>
            ))}
            <button
              onClick={() => {
                setIsAiAssistantOpen(false);
                setCurrentView('find_care');
              }}
              className="whitespace-nowrap text-[11px] px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-200"
            >
              Find Caretakers
            </button>
          </div>

          <div className="p-3 bg-white border-t border-slate-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about CareX Pilot or caregiving..."
                disabled={loading}
                data-testid="ai-assistant-input"
                className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                data-testid="ai-assistant-send"
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-xl"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
