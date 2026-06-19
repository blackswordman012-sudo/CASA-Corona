import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi } from '../lib/api';
import LoadingSpinner from '../components/ui/LoadingSpinner';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { categoryApi.list().then(r => setCategories(r.data.data || [])).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900">Browse Categories</h1>
          <p className="text-gray-500 mt-2">Find the perfect self-care service in your category</p>
        </div>

        {categories.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No categories available yet.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {categories.map((cat: any) => (
              <Link key={cat.id} to={`/explore?category=${cat.slug}`} className="group bg-white rounded-2xl border border-gray-100 p-6 text-center hover:border-rose-200 hover:shadow-md transition-all">
                <div className="text-5xl mb-3 group-hover:scale-110 transition-transform">{cat.icon || '💅'}</div>
                <h3 className="font-semibold text-gray-900">{cat.name}</h3>
                {cat._count && <p className="text-sm text-gray-500 mt-1">{cat._count.businesses} businesses</p>}
                {cat.description && <p className="text-xs text-gray-400 mt-2 line-clamp-2">{cat.description}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
