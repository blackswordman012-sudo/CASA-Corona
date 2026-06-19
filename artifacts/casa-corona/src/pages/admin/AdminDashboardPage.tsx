import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { Users, Store, Clock, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';
import { toast } from 'sonner';
import { businessApi } from '../../lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Dashboard');
  const [users, setUsers] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([adminApi.dashboard(), adminApi.approvals()])
      .then(([s, a]) => { setStats(s.data.data); setApprovals(a.data.data || []); })
      .finally(() => setLoading(false));
  }, []);

  const loadTab = async (t: string) => {
    setTab(t);
    if (t === 'Users' && users.length === 0) { const r = await adminApi.users(); setUsers(r.data.data || []); }
    if (t === 'Businesses' && businesses.length === 0) { const r = await adminApi.businesses(); setBusinesses(r.data.data || []); }
  };

  const approve = async (id: string) => {
    try { await businessApi.approve(id); toast.success('Approved!'); const r = await adminApi.approvals(); setApprovals(r.data.data || []); const s = await adminApi.dashboard(); setStats(s.data.data); }
    catch { toast.error('Failed'); }
  };

  const reject = async (id: string) => {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    try { await businessApi.reject(id, reason); toast.success('Rejected'); const r = await adminApi.approvals(); setApprovals(r.data.data || []); }
    catch { toast.error('Failed'); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {['Dashboard','Approvals','Users','Businesses'].map(t => (
              <button key={t} onClick={() => loadTab(t)} className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors relative ${tab === t ? 'bg-white shadow text-gray-900' : 'text-gray-600'}`}>
                {t}
                {t === 'Approvals' && approvals.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-xs rounded-full flex items-center justify-center">{approvals.length}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {tab === 'Dashboard' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'blue' },
                { label: 'Total Businesses', value: stats.totalBusinesses, icon: Store, color: 'rose' },
                { label: 'Pending Approvals', value: stats.pendingApprovals, icon: Clock, color: 'amber' },
                { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue || 0), icon: DollarSign, color: 'green' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-white rounded-2xl border border-gray-100 p-5">
                  <Icon size={18} className={`text-${color}-500 mb-2`} />
                  <div className="text-2xl font-bold text-gray-900">{value}</div>
                  <div className="text-xs text-gray-500">{label}</div>
                </div>
              ))}
            </div>

            {stats.recentBusinesses?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="font-semibold text-gray-900 mb-4">Recent Businesses</h2>
                <div className="space-y-3">
                  {stats.recentBusinesses.map((b: any) => (
                    <div key={b.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{b.name}</p>
                        <p className="text-xs text-gray-500">{b.category?.name} • {b.owner?.email}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${b.status === 'APPROVED' ? 'bg-green-50 text-green-700' : b.status === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{b.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'Approvals' && (
          <div className="bg-white rounded-2xl border border-gray-100">
            {approvals.length === 0 && <p className="text-center text-gray-500 py-12">No pending approvals. 🎉</p>}
            {approvals.map(b => (
              <div key={b.id} className="flex items-start gap-4 p-5 border-b border-gray-50 last:border-0">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{b.name}</h3>
                  <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                    <div>Category: {b.category?.name}</div>
                    <div>Owner: {b.owner?.firstName} {b.owner?.lastName} ({b.owner?.email})</div>
                    <div>Phone: {b.owner?.phone}</div>
                    <div>Location: {b.city}, {b.state}</div>
                    <div>Submitted: {formatDate(b.createdAt)}</div>
                  </div>
                  {b.description && <p className="text-xs text-gray-600 mt-2 bg-gray-50 p-2 rounded-lg">{b.description.slice(0, 200)}...</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => approve(b.id)} className="flex items-center gap-1 bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-green-700 transition-colors">
                    <CheckCircle size={12} /> Approve
                  </button>
                  <button onClick={() => reject(b.id)} className="flex items-center gap-1 bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-red-700 transition-colors">
                    <XCircle size={12} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'Users' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>{['Name','Email','Role','City','State','Joined'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-600">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((u: any) => (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{u.firstName} {u.lastName}</td>
                      <td className="px-4 py-3 text-gray-600">{u.email}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' ? 'bg-purple-50 text-purple-700' : u.role === 'VENDOR' ? 'bg-rose-50 text-rose-700' : 'bg-gray-100 text-gray-600'}`}>{u.role}</span></td>
                      <td className="px-4 py-3 text-gray-600">{u.city}</td>
                      <td className="px-4 py-3 text-gray-600">{u.state}</td>
                      <td className="px-4 py-3 text-gray-400">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'Businesses' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>{['Business','Category','Owner','Location','Status','Featured'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-600">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {businesses.map((b: any) => (
                    <tr key={b.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <Link to={`/business/${b.slug}`} className="font-medium text-gray-900 hover:text-rose-600">{b.name}</Link>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{b.category?.name}</td>
                      <td className="px-4 py-3 text-gray-600">{b.owner?.email}</td>
                      <td className="px-4 py-3 text-gray-600">{b.city}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full ${b.status === 'APPROVED' ? 'bg-green-50 text-green-700' : b.status === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{b.status}</span></td>
                      <td className="px-4 py-3">{b.featured ? '⭐' : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
