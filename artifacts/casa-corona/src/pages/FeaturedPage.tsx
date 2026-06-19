import { useState, useEffect } from 'react';
import { businessApi } from '../lib/api';
import BusinessCard from '../components/ui/BusinessCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';

export default function FeaturedPage() {
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { businessApi.list({ featured: 'true', limit: 50 }).then(r => setBusinesses(r.data.data || [])).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900">⭐ Featured Businesses</h1>
          <p className="text-gray-500 mt-2">Hand-picked top self-care professionals across Nigeria</p>
        </div>
        {businesses.length === 0 ? (
          <div className="text-center py-20 text-gray-500">No featured businesses yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {businesses.map(biz => <BusinessCard key={biz.id} business={biz} />)}
          </div>
        )}
      </div>
    </div>
  );
}
