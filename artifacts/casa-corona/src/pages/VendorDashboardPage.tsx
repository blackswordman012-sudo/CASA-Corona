import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';
import { businessApi, analyticsApi, serviceApi, productApi, portfolioApi } from '../lib/api';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { BarChart2, Users, Star, MessageCircle, Plus, Trash2, Edit, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { toast } from 'sonner';

export default function VendorDashboardPage() {
  const { user } = useAuthStore();
  const [business, setBusiness] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Overview');
  const navigate = useNavigate();

  const [newService, setNewService] = useState({ name: '', price: '', duration: '', description: '', isPopular: false });
  const [newProduct, setNewProduct] = useState({ name: '', price: '', description: '', stock: '' });
  const [editBiz, setEditBiz] = useState<any>(null);

  useEffect(() => {
    Promise.all([businessApi.myBusiness(), analyticsApi.vendor()])
      .then(([b, a]) => { setBusiness(b.data.data); setAnalytics(a.data.data); setEditBiz(b.data.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (!business) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500 mb-4">No business registered yet.</p>
        <Link to="/register-business" className="bg-rose-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Register Your Business</Link>
      </div>
    </div>
  );

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await serviceApi.create({ ...newService, price: parseFloat(newService.price), duration: parseInt(newService.duration) });
      toast.success('Service added');
      setNewService({ name: '', price: '', duration: '', description: '', isPopular: false });
      const b = await businessApi.myBusiness();
      setBusiness(b.data.data);
    } catch { toast.error('Failed'); }
  };

  const deleteService = async (id: string) => {
    try { await serviceApi.delete(id); const b = await businessApi.myBusiness(); setBusiness(b.data.data); toast.success('Deleted'); }
    catch { toast.error('Failed'); }
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await productApi.create({ ...newProduct, price: parseFloat(newProduct.price), stock: parseInt(newProduct.stock) });
      toast.success('Product added');
      setNewProduct({ name: '', price: '', description: '', stock: '' });
      const b = await businessApi.myBusiness(); setBusiness(b.data.data);
    } catch { toast.error('Failed'); }
  };

  const deleteProduct = async (id: string) => {
    try { await productApi.delete(id); const b = await businessApi.myBusiness(); setBusiness(b.data.data); toast.success('Deleted'); }
    catch { toast.error('Failed'); }
  };

  const saveBizInfo = async () => {
    try { await businessApi.update(business.id, editBiz); toast.success('Business updated'); const b = await businessApi.myBusiness(); setBusiness(b.data.data); }
    catch { toast.error('Failed to update'); }
  };

  const statusIcon = business.status === 'APPROVED' ? <CheckCircle size={16} className="text-green-500" /> : business.status === 'PENDING' ? <Clock size={16} className="text-amber-500" /> : <AlertCircle size={16} className="text-red-500" />;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6 flex items-center gap-4">
          {business.logo ? <img src={business.logo} className="w-16 h-16 rounded-2xl object-cover" alt="" /> : <div className="w-16 h-16 rounded-2xl bg-rose-100 flex items-center justify-center text-2xl">💄</div>}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900">{business.name}</h1>
              {statusIcon}
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${business.status === 'APPROVED' ? 'bg-green-50 text-green-700' : business.status === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{business.status}</span>
            </div>
            <p className="text-gray-500 text-sm">{business.city}, {business.state}</p>
            {business.status === 'PENDING' && (
              <p className="text-sm text-amber-600 mt-1 bg-amber-50 px-3 py-1 rounded-lg inline-block mt-2">⏳ Awaiting approval. <Link to={`/payment/registration?businessId=${business.id}`} className="font-medium underline">Complete payment →</Link></p>
            )}
          </div>
          {business.status === 'APPROVED' && (
            <Link to={`/business/${business.slug}`} className="text-sm text-rose-600 border border-rose-200 px-4 py-2 rounded-xl hover:bg-rose-50 transition-colors">View Listing</Link>
          )}
        </div>

        {/* Analytics */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Reviews', value: analytics.counts?.reviews || 0, icon: Star },
              { label: 'Followers', value: analytics.counts?.followers || 0, icon: Users },
              { label: 'Leads', value: analytics.counts?.leads || 0, icon: MessageCircle },
              { label: 'Rating', value: analytics.avgRating ? `${analytics.avgRating}★` : 'N/A', icon: BarChart2 },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="bg-white rounded-2xl border border-gray-100 p-5">
                <Icon size={18} className="text-rose-600 mb-2" />
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white rounded-xl border border-gray-100 p-1 overflow-x-auto">
          {['Overview','Services','Products','Business Info'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 min-w-[90px] text-sm font-medium py-2 rounded-lg transition-colors whitespace-nowrap ${tab === t ? 'bg-rose-600 text-white' : 'text-gray-600 hover:text-gray-900'}`}>{t}</button>
          ))}
        </div>

        {tab === 'Services' && (
          <div className="space-y-4">
            <form onSubmit={addService} className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Plus size={16} className="text-rose-600" /> Add Service</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input required value={newService.name} onChange={e => setNewService(s => ({ ...s, name: e.target.value }))} placeholder="Service name" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <input required value={newService.price} onChange={e => setNewService(s => ({ ...s, price: e.target.value }))} placeholder="Price (NGN)" type="number" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <input value={newService.duration} onChange={e => setNewService(s => ({ ...s, duration: e.target.value }))} placeholder="Duration (mins)" type="number" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <textarea value={newService.description} onChange={e => setNewService(s => ({ ...s, description: e.target.value }))} placeholder="Description" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400 resize-none" rows={1} />
              </div>
              <button type="submit" className="mt-3 bg-rose-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Add Service</button>
            </form>

            <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
              {business.services?.length === 0 && <p className="text-center text-gray-500 py-8">No services yet. Add your first service above.</p>}
              {business.services?.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.duration ? `${s.duration} mins` : ''} {s.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.price && <span className="text-sm font-bold text-rose-600">{formatCurrency(s.price)}</span>}
                    <button onClick={() => deleteService(s.id)} className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'Products' && (
          <div className="space-y-4">
            <form onSubmit={addProduct} className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Plus size={16} className="text-rose-600" /> Add Product</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input required value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} placeholder="Product name" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <input required value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))} placeholder="Price (NGN)" type="number" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <input value={newProduct.stock} onChange={e => setNewProduct(p => ({ ...p, stock: e.target.value }))} placeholder="Stock quantity" type="number" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                <textarea value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} placeholder="Description" className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400 resize-none" rows={1} />
              </div>
              <button type="submit" className="mt-3 bg-rose-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Add Product</button>
            </form>

            <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
              {business.products?.length === 0 && <p className="text-center text-gray-500 py-8">No products yet.</p>}
              {business.products?.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium text-gray-900">{p.name}</p>
                    <p className="text-xs text-gray-500">Stock: {p.stock || 'N/A'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {p.price && <span className="text-sm font-bold text-rose-600">{formatCurrency(p.price)}</span>}
                    <button onClick={() => deleteProduct(p.id)} className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'Business Info' && editBiz && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 className="font-semibold text-gray-900 mb-5">Update Business Info</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ['name', 'Business Name'],
                ['tagline', 'Tagline'],
                ['phone', 'Phone'],
                ['website', 'Website'],
                ['instagram', 'Instagram Handle'],
                ['address', 'Address'],
                ['city', 'City'],
                ['state', 'State'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                  <input value={editBiz[key] || ''} onChange={e => setEditBiz((b: any) => ({ ...b, [key]: e.target.value }))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400" />
                </div>
              ))}
            </div>
            <div className="mt-4">
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <textarea value={editBiz.description || ''} onChange={e => setEditBiz((b: any) => ({ ...b, description: e.target.value }))} rows={4} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-rose-400 resize-none" />
            </div>
            <button onClick={saveBizInfo} className="mt-4 bg-rose-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Save Changes</button>
          </div>
        )}
      </div>
    </div>
  );
}
