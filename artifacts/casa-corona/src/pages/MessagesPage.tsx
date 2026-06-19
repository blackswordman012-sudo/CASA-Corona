import { useState, useEffect, useRef } from 'react';
import { chatApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Send, MessageCircle } from 'lucide-react';
import { formatRelativeTime } from '../lib/utils';
import { toast } from 'sonner';
import { io } from 'socket.io-client';

export default function MessagesPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msgText, setMsgText] = useState('');
  const { user } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    chatApi.sessions().then(r => setSessions(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selected) {
      chatApi.messages(selected.id).then(r => { setMessages(r.data.data || []); setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); });
    }
  }, [selected]);

  useEffect(() => {
    if (selected) {
      const socket = io('/chat', { auth: { token: localStorage.getItem('access_token') } });
      socketRef.current = socket;
      socket.emit('join_session', selected.id);
      socket.on('new_message', (msg: any) => setMessages(m => [...m, msg]));
      return () => { socket.disconnect(); };
    }
  }, [selected?.id]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim() || !selected) return;
    const text = msgText;
    setMsgText('');
    socketRef.current?.emit('send_message', { sessionId: selected.id, content: text, type: 'text' });
    setMessages(m => [...m, { id: Date.now().toString(), content: text, senderId: user?.id, sender: user, createdAt: new Date().toISOString(), type: 'text' }]);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="h-[calc(100vh-64px)] flex bg-gray-50">
      {/* Sidebar */}
      <div className="w-72 bg-white border-r border-gray-100 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2"><MessageCircle size={16} className="text-rose-600" /> Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {sessions.length === 0 && (
            <div className="p-6 text-center text-gray-500 text-sm">
              No conversations yet. Message a vendor!
            </div>
          )}
          {sessions.map((s: any) => {
            const other = s.participants?.find((p: any) => p.userId !== user?.id);
            const lastMsg = s.messages?.[0];
            return (
              <button key={s.id} onClick={() => setSelected(s)} className={`w-full flex items-start gap-3 p-4 border-b border-gray-50 hover:bg-gray-50 text-left transition-colors ${selected?.id === s.id ? 'bg-rose-50 border-l-2 border-l-rose-600' : ''}`}>
                <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-sm font-bold text-rose-600 shrink-0">
                  {s.business?.logo ? <img src={s.business.logo} className="w-full h-full rounded-xl object-cover" alt="" /> : s.business?.name?.[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{s.business?.name || 'Unknown'}</p>
                  {lastMsg && <p className="text-xs text-gray-500 truncate">{lastMsg.content}</p>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageCircle size={48} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Select a conversation to start chatting</p>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="bg-white border-b border-gray-100 p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-sm font-bold text-rose-600">
                {selected.business?.name?.[0]}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">{selected.business?.name}</p>
                <p className="text-xs text-green-500">● Online</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m: any) => {
                const isMe = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs rounded-2xl px-4 py-2.5 ${isMe ? 'bg-rose-600 text-white' : 'bg-white border border-gray-100 text-gray-900'}`}>
                      <p className="text-sm">{m.content}</p>
                      <p className={`text-xs mt-1 ${isMe ? 'text-rose-200' : 'text-gray-400'}`}>{formatRelativeTime(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="bg-white border-t border-gray-100 p-4 flex gap-3">
              <input value={msgText} onChange={e => setMsgText(e.target.value)} placeholder="Type a message..." className="flex-1 bg-gray-100 rounded-xl px-4 py-2.5 text-sm outline-none focus:bg-gray-50" />
              <button type="submit" className="bg-rose-600 text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-rose-700 transition-colors">
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
