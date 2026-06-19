import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Sparkles, Star, ArrowRight, Shield, Clock, Users } from 'lucide-react';
import BusinessCard from '../components/ui/BusinessCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { businessApi, categoryApi } from '../lib/api';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [featured, setFeatured] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      categoryApi.list(),
      businessApi.list({ featured: 'true', limit: 8 }),
    ]).then(([cat, biz]) => {
      setCategories(cat.data.data || []);
      setFeatured(biz.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (city) params.set('city', city);
    navigate(`/explore?${params}`);
  };

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-rose-600 via-rose-500 to-pink-600 text-white overflow-hidden">
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4" />

        <div className="relative max-w-5xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white text-sm px-4 py-1.5 rounded-full mb-6 border border-white/30">
            <Sparkles size={14} />
            <span>Nigeria's #1 Self-Care Marketplace</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight">
            Your Beauty & Wellness<br />
            <span className="text-yellow-300">Professionals,</span> Found.
          </h1>
          <p className="text-lg text-rose-100 mb-10 max-w-2xl mx-auto">
            Discover trusted hair stylists, skincare specialists, nail artists, spas and more across Nigeria.
          </p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto bg-white/10 backdrop-blur-sm p-2 rounded-2xl border border-white/20">
            <div className="flex items-center gap-2 flex-1 bg-white rounded-xl px-4 py-3">
              <Search size={18} className="text-gray-400" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search services, salons, spas..."
                className="flex-1 text-gray-900 bg-transparent outline-none text-sm"
              />
            </div>
            <div className="flex items-center gap-2 flex-1 bg-white rounded-xl px-4 py-3">
              <MapPin size={18} className="text-gray-400" />
              <input
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="City (e.g. Lagos, Abuja)"
                className="flex-1 text-gray-900 bg-transparent outline-none text-sm"
              />
            </div>
            <button type="submit" className="bg-rose-700 hover:bg-rose-800 text-white px-6 py-3 rounded-xl font-medium transition-colors whitespace-nowrap">
              Find Now
            </button>
          </form>

          <div className="flex flex-wrap justify-center gap-3 mt-6 text-sm text-rose-100">
            {['Hair Styling', 'Nail Art', 'Skincare', 'Massage', 'Makeup', 'Spa'].map(t => (
              <button key={t} onClick={() => navigate(`/explore?q=${t}`)} className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full transition-colors border border-white/20">{t}</button>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 text-white py-10">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { label: 'Verified Vendors', value: '500+', icon: Shield },
            { label: 'Happy Customers', value: '10K+', icon: Users },
            { label: 'Cities Covered', value: '36+', icon: MapPin },
            { label: 'Avg Rating', value: '4.8★', icon: Star },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label}>
              <Icon size={20} className="mx-auto mb-2 text-rose-400" />
              <div className="text-2xl font-bold text-white">{value}</div>
              <div className="text-sm text-gray-400">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Browse Categories</h2>
            <p className="text-gray-500 text-sm mt-1">Find your perfect self-care service</p>
          </div>
          <Link to="/categories" className="flex items-center gap-1 text-rose-600 hover:text-rose-700 text-sm font-medium">View all <ArrowRight size={14} /></Link>
        </div>
        {loading ? <LoadingSpinner className="py-8" /> : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.slice(0, 12).map((cat: any) => (
              <Link key={cat.id} to={`/explore?category=${cat.slug}`} className="group flex flex-col items-center p-4 bg-white border border-gray-100 rounded-2xl hover:border-rose-200 hover:shadow-md transition-all">
                <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">{cat.icon || '💅'}</div>
                <span className="text-xs font-medium text-gray-700 text-center">{cat.name}</span>
                {cat._count && <span className="text-xs text-gray-400 mt-1">{cat._count.businesses} listings</span>}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Featured Businesses</h2>
              <p className="text-gray-500 text-sm mt-1">Hand-picked top self-care professionals</p>
            </div>
            <Link to="/featured" className="flex items-center gap-1 text-rose-600 hover:text-rose-700 text-sm font-medium">See all <ArrowRight size={14} /></Link>
          </div>
          {loading ? <LoadingSpinner className="py-8" /> : featured.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>No featured businesses yet.</p>
              <Link to="/register-business" className="text-rose-600 hover:underline text-sm mt-2 inline-block">Be the first to list yours →</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featured.map((biz: any) => <BusinessCard key={biz.id} business={biz} />)}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 py-16 text-center">
        <div className="bg-gradient-to-r from-rose-600 to-pink-600 rounded-3xl p-12 text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Grow Your Business?</h2>
          <p className="text-rose-100 mb-8 max-w-xl mx-auto">Join hundreds of beauty & wellness professionals on CasaCorona. Get discovered by thousands of customers across Nigeria.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register-business" className="bg-white text-rose-600 font-semibold px-8 py-3 rounded-xl hover:bg-rose-50 transition-colors">List Your Business</Link>
            <Link to="/explore" className="border border-white text-white font-semibold px-8 py-3 rounded-xl hover:bg-white/10 transition-colors">Explore Vendors</Link>
          </div>
        </div>
      </section>

      {/* Why Us */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-10">Why CasaCorona?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Verified Vendors', desc: 'Every business is vetted and verified by our team for quality and authenticity.' },
              { icon: Star, title: 'Real Reviews', desc: 'Honest reviews from real customers to help you make informed decisions.' },
              { icon: Clock, title: 'Easy Booking', desc: 'Connect with vendors instantly and book services without the hassle.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Icon size={22} className="text-rose-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
