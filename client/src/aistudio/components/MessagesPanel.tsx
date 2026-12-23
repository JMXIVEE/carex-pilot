import React, { useEffect, useState, useRef, useCallback } from 'react';
import { MessageSquare, Send, ShieldCheck, Loader2, RefreshCw, User, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../context/AppContext';

interface ChatContact {
  userId: string;
  fullName: string;
  role: string;
  photoUrl: string | null;
  city: string | null;
  isVerified: boolean;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

interface ChatMsg {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  fromMe: boolean;
}

export const MessagesPanel: React.FC<{ initialPartnerId?: string | null }> = ({ initialPartnerId }) => {
  const { addToast, currentRole } = useApp();
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialPartnerId || null);
  const [partner, setPartner] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'patient' | 'caretaker'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadContacts = useCallback(async (silent = false) => {
    if (!silent) setLoadingContacts(true);
    try {
      const res = await apiRequest('/messages/contacts');
      const list: ChatContact[] = res.contacts || [];
      setContacts(list);
      setSelectedId((prev) => prev || initialPartnerId || list[0]?.userId || null);
    } catch (err: any) {
      if (!silent) addToast('error', 'Could not load contacts', err?.message);
    } finally {
      if (!silent) setLoadingContacts(false);
    }
  }, [initialPartnerId, addToast]);

  const loadThread = useCallback(async (partnerUserId: string, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const res = await apiRequest(`/messages/with/${partnerUserId}`);
      setPartner(res.partner);
      setMessages(res.messages || []);
      setContacts((prev) =>
        prev.map((c) => (c.userId === partnerUserId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err: any) {
      if (!silent) addToast('error', 'Could not load conversation', err?.message);
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (initialPartnerId) setSelectedId(initialPartnerId);
  }, [initialPartnerId]);

  useEffect(() => {
    loadContacts(false);
  }, [loadContacts]);

  useEffect(() => {
    if (!selectedId) return;
    loadThread(selectedId, false);
    const timer = setInterval(() => {
      loadThread(selectedId, true);
      loadContacts(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedId, loadThread, loadContacts]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await apiRequest(`/messages/with/${selectedId}`, {
        method: 'POST',
        body: { body: draft.trim() },
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
      loadContacts(true);
    } catch (err: any) {
      addToast('error', 'Message not sent', err?.message);
    } finally {
      setSending(false);
    }
  };

  const filteredContacts = contacts.filter((c) => {
    if (currentRole === 'admin' && roleFilter !== 'all' && c.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
      {/* Left Contacts List */}
      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                Direct Chat
              </h3>
              <p className="text-[11px] text-slate-500">
                {currentRole === 'admin'
                  ? 'Chat with patients & caretakers'
                  : currentRole === 'patient'
                  ? 'Chat with verified caretakers & admin'
                  : 'Chat with patients, families & admin'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadContacts(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              title="Refresh conversations"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {currentRole === 'admin' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 text-[11px] font-bold">
              {(['all', 'patient', 'caretaker'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRoleFilter(rf)}
                  data-testid={`chat-filter-${rf}`}
                  className={`flex-1 py-1 rounded-md capitalize transition-colors ${
                    roleFilter === rf ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {rf === 'all' ? 'All' : `${rf}s`}
                </button>
              ))}
            </div>
          )}

          {contacts.length > 3 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contacts..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-400 outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[470px]">
          {loadingContacts ? (
            <div className="p-6 text-center text-xs text-slate-400">Loading conversations...</div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 space-y-1">
              <User className="w-6 h-6 mx-auto text-slate-300" />
              <p>
                {currentRole === 'admin'
                  ? 'No matching patients or caretakers found.'
                  : currentRole === 'patient'
                  ? 'No contacts available to message yet.'
                  : 'Patients who book or message you will appear here.'}
              </p>
            </div>
          ) : (
            filteredContacts.map((c) => {
              const active = selectedId === c.userId;
              return (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => setSelectedId(c.userId)}
                  className={`w-full p-3.5 text-left flex items-center gap-3 transition-colors ${
                    active ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  {c.photoUrl ? (
                    <img
                      src={c.photoUrl}
                      alt={c.fullName}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                      {c.fullName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-bold text-xs text-slate-900 truncate flex items-center gap-1">
                        <span className="truncate">{c.fullName}</span>
                        {c.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </p>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-indigo-600 text-white shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded shrink-0 ${
                          c.role === 'admin'
                            ? 'bg-rose-100 text-rose-700'
                            : c.role === 'caretaker'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {c.role}
                      </span>
                      <p className="text-[11px] text-slate-500 truncate">
                        {c.lastMessage || (c.city ? c.city : 'Start chat')}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Conversation */}
      <div className="md:col-span-8 flex flex-col bg-slate-50/50">
        {!selectedId ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-600">Select a conversation</p>
            <p className="text-xs mt-1">Choose a contact on the left to start chatting securely.</p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {partner?.photoUrl ? (
                  <img
                    src={partner.photoUrl}
                    alt={partner.fullName}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center uppercase">
                    {(partner?.fullName || 'C').charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{partner?.fullName || 'Conversation'}</h4>
                  <p className="text-[11px] text-slate-500 capitalize">
                    {partner?.role || 'User'} · Messages stored securely in MySQL
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px]">
              {loadingMsgs ? (
                <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  No messages yet. Say hello to start coordinating care!
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`flex ${m.fromMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                        m.fromMe
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      <span
                        className={`block text-[10px] mt-1 text-right ${
                          m.fromMe ? 'text-indigo-200' : 'text-slate-400'
                        }`}
                      >
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                maxLength={1500}
                data-testid="chat-message-input"
                className="flex-1 text-xs px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                data-testid="chat-send-btn"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Send</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
