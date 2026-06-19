import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, X, ChevronDown } from 'lucide-react';
import BusinessCard from '../components/ui/BusinessCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { searchApi, categoryApi } from '../lib/api';
import { NIGERIAN_STATES } from '../lib/utils';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const city = searchParams.get('city') || '';
  const state = searchParams.get('state') || '';

  const [localQ, setLocalQ] = useState(q);
  const [localCity, setLocalCity] = useState(city);
  const [localState, setLocalState] = useState(state);

  useEffect(() => { categoryApi.list().then(r => setCategories(r.data.data || [])); }, []);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (q) params.q = q;
      if (category) params.category = category;
      if (city) params.city = city;
      if (state) params.state = state;
      const { data } = await searchApi.search(params);
      setBusinesses(data.data || []);
      setTotal(data.total || 0);
    } catch { setBusinesses([]); }
    setLoading(false);
  }, [q, category, city, state, page]);

  useEffect(() => { fetchResults(); }, [fetchResults]);
  useEffect(() => { setLocalQ(q); setLocalCity(city); setLocalState(state); }, [q, city, state]);

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (localQ) p.set('q', localQ);
    if (category) p.set('category', category);
    if (localCity) p.set('city', localCity);
    if (localState) p.set('state', localState);
    setSearchParams(p);
    setPage(1);
  };

  const setCategory = (slug: string) => {
    const p = new URLSearchParams(searchParams);
    if (slug) p.set('category', slug); else p.delete('category');
    setSearchParams(p); setPage(1);
  };

  const clearFilters = () => { setSearchParams({}); setLocalQ(''); setLocalCity(''); setLocalState(''); setPage(1); };

  const hasFilters = q || category || city || state;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 py-6">
        <div className="max-w-7xl mx-auto px-4">
          <form onSubmit={applySearch} className="flex gap-3">
            <div className="flex items-center gap-2 flex-1 bg-gray-100 rounded-xl px-4 py-2.5">
              <Search size={16} className="text-gray-400" />
              <input value={localQ} onChange={e => setLocalQ(e.target.value)} placeholder="Search businesses, services..." className="flex-1 bg-transparent text-sm outline-none text-gray-900" />
              {localQ && <button type="button" onClick={() => setLocalQ('')}><X size={14} className="text-gray-400" /></button>}
            </div>
            <button type="button" onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 rounded-xl text-sm text-gray-700 hover:bg-gray-200 transition-colors">
              <Filter size={14} /> Filters {hasFilters && <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />}
            </button>
            <button type="submit" className="bg-rose-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Search</button>
          </form>

          {showFilters && (
            <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap gap-4">
              <select value={localState} onChange={e => setLocalState(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white outline-none">
                <option value="">All States</option>
                {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input value={localCity} onChange={e => setLocalCity(e.target.value)} placeholder="City" className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white outline-none" />
              {hasFilters && <button onClick={clearFilters} className="text-sm text-red-600 hover:underline">Clear all</button>}
            </div>
          )}

          {/* Category pills */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
            <button onClick={() => setCategory('')} className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${!category ? 'bg-rose-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>All</button>
            {categories.map((cat: any) => (
              <button key={cat.id} onClick={() => setCategory(cat.slug)} className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-colors flex items-center gap-1 ${category === cat.slug ? 'bg-rose-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {cat.icon && <span>{cat.icon}</span>} {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {q ? `Results for "${q}"` : category ? categories.find(c => c.slug === category)?.name || 'Browse' : 'All Businesses'}
            </h1>
            <p className="text-sm text-gray-500">{total} {total === 1 ? 'business' : 'businesses'} found</p>
          </div>
        </div>

        {loading ? <LoadingSpinner className="py-16" /> : businesses.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-4xl mb-4">🔍</p>
            <h3 className="text-lg font-semibold text-gray-900">No results found</h3>
            <p className="text-gray-500 text-sm mt-2">Try a different search term or location</p>
            {hasFilters && <button onClick={clearFilters} className="mt-4 text-rose-600 hover:underline text-sm">Clear filters</button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {businesses.map(biz => <BusinessCard key={biz.id} business={biz} />)}
          </div>
        )}

        {!loading && total > 20 && (
          <div className="mt-10 flex justify-center gap-2">
            {page > 1 && <button onClick={() => setPage(p => p - 1)} className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50">← Prev</button>}
            <span className="px-4 py-2 text-sm text-gray-600">Page {page} of {Math.ceil(total / 20)}</span>
            {page < Math.ceil(total / 20) && <button onClick={() => setPage(p => p + 1)} className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Next →</button>}
          </div>
        )}
      </div>
    </div>
  );
}
