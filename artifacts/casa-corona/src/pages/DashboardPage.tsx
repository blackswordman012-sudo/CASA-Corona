import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';
import { savedApi, followingApi, reviewApi, notificationApi } from '../lib/api';
import BusinessCard from '../components/ui/BusinessCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Heart, Users, Star, Bell, ArrowRight, Store } from 'lucide-react';
import { formatRelativeTime } from '../lib/utils';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [saved, setSaved] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      savedApi.list(),
      followingApi.list(),
      reviewApi.myReviews(),
      notificationApi.list(),
    ]).then(([s, f, r, n]) => {
      setSaved(s.data.data || []);
      setFollowing(f.data.data || []);
      setReviews(r.data.data || []);
      setNotifications(n.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-600 to-pink-600 rounded-2xl p-6 text-white mb-8">
          <h1 className="text-xl font-bold">Welcome back, {user?.firstName}! 👋</h1>
          <p className="text-rose-100 text-sm mt-1">Here's your personal dashboard</p>
          <div className="flex gap-4 mt-4">
            <div className="bg-white/20 rounded-xl p-3 text-center flex-1">
              <div className="text-2xl font-bold">{saved.length}</div>
              <div className="text-xs text-rose-100">Saved</div>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center flex-1">
              <div className="text-2xl font-bold">{following.length}</div>
              <div className="text-xs text-rose-100">Following</div>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center flex-1">
              <div className="text-2xl font-bold">{reviews.length}</div>
              <div className="text-xs text-rose-100">Reviews</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { to: '/explore', icon: '🔍', label: 'Explore' },
            { to: '/saved', icon: '❤️', label: 'Saved' },
            { to: '/messages', icon: '💬', label: 'Messages' },
            user?.role === 'VENDOR' ? { to: '/vendor', icon: '🏪', label: 'My Business' } : { to: '/register-business', icon: '🏪', label: 'List Business' },
          ].map((a: any) => (
            <Link key={a.to} to={a.to} className="bg-white border border-gray-100 rounded-2xl p-4 text-center hover:shadow-md hover:border-rose-100 transition-all group">
              <div className="text-2xl mb-2 group-hover:scale-110 transition-transform">{a.icon}</div>
              <div className="text-sm font-medium text-gray-700">{a.label}</div>
            </Link>
          ))}
        </div>

        {/* Notifications */}
        {notifications.filter(n => !n.read).length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6">
            <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Bell size={16} className="text-rose-600" /> Notifications
              <span className="bg-rose-600 text-white text-xs px-2 py-0.5 rounded-full">{notifications.filter(n => !n.read).length}</span>
            </h2>
            <div className="space-y-2">
              {notifications.slice(0, 4).map(n => (
                <div key={n.id} className={`flex items-start gap-3 p-3 rounded-xl ${n.read ? 'bg-gray-50' : 'bg-rose-50'}`}>
                  <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-rose-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{n.title}</p>
                    <p className="text-xs text-gray-500">{n.body}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved */}
        {saved.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2"><Heart size={16} className="text-rose-600" /> Saved Businesses</h2>
              <Link to="/saved" className="text-sm text-rose-600 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {saved.slice(0, 3).map(biz => <BusinessCard key={biz.id} business={biz} />)}
            </div>
          </div>
        )}

        {/* Following */}
        {following.length > 0 && (
          <div className="mb-8">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4"><Users size={16} className="text-rose-600" /> Following</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {following.slice(0, 3).map(biz => <BusinessCard key={biz.id} business={biz} />)}
            </div>
          </div>
        )}

        {/* Reviews */}
        {reviews.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4"><Star size={16} className="text-rose-600" /> My Reviews</h2>
            <div className="space-y-3">
              {reviews.slice(0, 3).map(r => (
                <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex gap-4">
                  {r.business?.logo && <img src={r.business.logo} className="w-10 h-10 rounded-xl object-cover" alt="" />}
                  <div>
                    <Link to={`/business/${r.business?.slug}`} className="text-sm font-medium text-gray-900 hover:text-rose-600">{r.business?.name}</Link>
                    <div className="flex text-amber-400 text-sm">{Array.from({ length: r.rating }).map((_, i) => <span key={i}>★</span>)}</div>
                    <p className="text-xs text-gray-600 mt-1">{r.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {saved.length === 0 && following.length === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🌸</div>
            <h3 className="text-lg font-semibold text-gray-900">Start Exploring</h3>
            <p className="text-gray-500 text-sm mt-2">Discover beauty & wellness businesses near you</p>
            <Link to="/explore" className="inline-block mt-4 bg-rose-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Explore Now</Link>
          </div>
        )}
      </div>
    </div>
  );
}
