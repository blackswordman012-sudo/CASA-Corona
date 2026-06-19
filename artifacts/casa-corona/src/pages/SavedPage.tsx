import { useState, useEffect } from 'react';
import { savedApi } from '../lib/api';
import BusinessCard from '../components/ui/BusinessCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Link } from 'react-router-dom';

export default function SavedPage() {
  const [saved, setSaved] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { savedApi.list().then(r => setSaved(r.data.data || [])).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">❤️ Saved Businesses</h1>
        {saved.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🔖</p>
            <h3 className="text-lg font-semibold text-gray-900">No saved businesses</h3>
            <p className="text-gray-500 text-sm mt-2">Save businesses you love by tapping the heart icon</p>
            <Link to="/explore" className="inline-block mt-4 bg-rose-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">Explore Now</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {saved.map(biz => <BusinessCard key={biz.id} business={biz} />)}
          </div>
        )}
      </div>
    </div>
  );
}
