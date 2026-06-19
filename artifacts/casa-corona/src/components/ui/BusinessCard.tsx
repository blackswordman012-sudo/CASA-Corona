import { Link } from 'react-router-dom';
import { MapPin, Star, Heart } from 'lucide-react';
import { useState } from 'react';
import { businessApi } from '../../lib/api';
import { useAuthStore } from '../../stores/auth';
import { toast } from 'sonner';

interface BusinessCardProps {
  business: {
    id: string;
    slug: string;
    name: string;
    logo?: string;
    coverImage?: string;
    category?: { name: string; icon?: string };
    city: string;
    state: string;
    rating?: number;
    _count?: { reviews: number };
    featured?: boolean;
    verified?: boolean;
    tagline?: string;
    shortBio?: string;
  };
}

export default function BusinessCard({ business }: BusinessCardProps) {
  const [saved, setSaved] = useState(false);
  const { user } = useAuthStore();

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) { toast.error('Please login to save'); return; }
    try {
      await businessApi.save(business.id);
      setSaved(!saved);
      toast.success(saved ? 'Removed from saved' : 'Saved!');
    } catch { toast.error('Failed to save'); }
  };

  return (
    <Link to={`/business/${business.slug}`} className="group bg-white rounded-2xl border border-gray-100 hover:shadow-lg transition-all duration-200 overflow-hidden block">
      <div className="relative h-40 bg-gradient-to-br from-rose-100 to-pink-50">
        {business.coverImage ? (
          <img src={business.coverImage} alt={business.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl text-rose-300">
            {business.category?.icon || '💄'}
          </div>
        )}
        {business.featured && (
          <span className="absolute top-2 left-2 bg-rose-600 text-white text-xs font-medium px-2 py-0.5 rounded-full">Featured</span>
        )}
        <button onClick={handleSave} className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow hover:scale-110 transition-transform">
          <Heart size={14} className={saved ? 'fill-rose-500 text-rose-500' : 'text-gray-400'} />
        </button>
        {business.logo && (
          <div className="absolute -bottom-5 left-4">
            <img src={business.logo} alt={business.name} className="w-10 h-10 rounded-xl border-2 border-white object-cover shadow-sm" />
          </div>
        )}
      </div>

      <div className="p-4 pt-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-gray-900 text-sm group-hover:text-rose-600 transition-colors line-clamp-1">{business.name}</h3>
            <p className="text-xs text-gray-500 mt-0.5">{business.category?.name}</p>
          </div>
          {business.verified && (
            <span className="shrink-0 text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded-md font-medium">✓ Verified</span>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-2 line-clamp-2">{business.tagline || business.shortBio}</p>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <MapPin size={11} />
            <span>{business.city}, {business.state}</span>
          </div>
          {(business.rating ?? 0) > 0 && (
            <div className="flex items-center gap-1">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              <span className="text-xs font-medium text-gray-700">{(business.rating ?? 0).toFixed(1)}</span>
              {business._count && <span className="text-xs text-gray-400">({business._count.reviews})</span>}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
