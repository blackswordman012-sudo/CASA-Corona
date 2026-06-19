import { useState, useEffect } from 'react';
import { notificationApi } from '../lib/api';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { formatRelativeTime } from '../lib/utils';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { notificationApi.list().then(r => setNotifications(r.data.data || [])).finally(() => setLoading(false)); }, []);

  const markAllRead = async () => {
    try { await notificationApi.markAllRead(); setNotifications(n => n.map(x => ({ ...x, read: true }))); toast.success('All marked as read'); }
    catch { toast.error('Failed'); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Bell size={22} className="text-rose-600" /> Notifications</h1>
          {notifications.some(n => !n.read) && (
            <button onClick={markAllRead} className="flex items-center gap-1 text-sm text-rose-600 hover:underline"><CheckCheck size={14} /> Mark all read</button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="text-center py-20">
            <Bell size={48} className="mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-900">No notifications</h3>
            <p className="text-gray-500 text-sm mt-2">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map(n => (
              <div key={n.id} className={`bg-white rounded-2xl border p-4 transition-colors ${n.read ? 'border-gray-100' : 'border-rose-100 bg-rose-50/30'}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${n.read ? 'bg-gray-300' : 'bg-rose-600'}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{n.title}</p>
                    <p className="text-sm text-gray-600 mt-0.5">{n.body}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
