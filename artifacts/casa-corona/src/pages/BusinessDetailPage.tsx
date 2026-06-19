import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Star, Heart, Share2, MessageCircle, Phone, Globe, Instagram, Clock, Package, Scissors, Images, ArrowLeft, CheckCircle } from 'lucide-react';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StarRating from '../components/ui/StarRating';
import { businessApi, reviewApi, chatApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import { formatDate, formatRelativeTime, formatCurrency } from '../lib/utils';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const TABS = ['Overview', 'Services', 'Products', 'Portfolio', 'Reviews'];

export default function BusinessDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [business, setBusiness] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Overview');
  const [isSaved, setIsSaved] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewData, setReviewData] = useState({ rating: 5, title: '', text: '' });
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!slug) return;
    businessApi.get(slug).then(r => {
      setBusiness(r.data.data);
      setIsSaved(r.data.data.isSaved);
      setIsFollowing(r.data.data.isFollowing);
    }).finally(() => setLoading(false));
  }, [slug]);

  const handleSave = async () => {
    if (!user) { toast.error('Please login first'); return; }
    try { await businessApi.save(business.id); setIsSaved(!isSaved); toast.success(isSaved ? 'Removed' : 'Saved!'); }
    catch { toast.error('Failed'); }
  };

  const handleFollow = async () => {
    if (!user) { toast.error('Please login first'); return; }
    try { await businessApi.follow(business.id); setIsFollowing(!isFollowing); toast.success(isFollowing ? 'Unfollowed' : 'Following!'); }
    catch { toast.error('Failed'); }
  };

  const handleChat = async () => {
    if (!user) { navigate('/login'); return; }
    try {
      const r = await chatApi.start(business.id);
      navigate('/messages');
      toast.success('Chat started!');
    } catch { toast.error('Failed to start chat'); }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error('Login to review'); return; }
    setSubmittingReview(true);
    try {
      await reviewApi.create({ businessId: business.id, ...reviewData });
      toast.success('Review submitted!');
      const r = await businessApi.get(slug!);
      setBusiness(r.data.data);
      setReviewData({ rating: 5, title: '', text: '' });
    } catch (e: any) { toast.error(e.response?.data?.message || 'Failed'); }
    setSubmittingReview(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (!business) return <div className="min-h-screen flex items-center justify-center text-gray-500">Business not found</div>;

  const avgRating = business.reviews?.length ? business.reviews.reduce((a: number, r: any) => a + r.rating, 0) / business.reviews.length : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cover */}
      <div className="relative h-56 md:h-72 bg-gradient-to-br from-rose-400 to-pink-500 overflow-hidden">
        {business.coverImage && <img src={business.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-black/30" />
        <div className="absolute top-4 left-4">
          <Link to="/explore" className="flex items-center gap-1 text-white text-sm bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-white/30">
            <ArrowLeft size={14} /> Back
          </Link>
        </div>
        <div className="absolute top-4 right-4 flex gap-2">
          <button onClick={handleSave} className={`p-2 rounded-full backdrop-blur-sm transition-colors ${isSaved ? 'bg-rose-500 text-white' : 'bg-white/20 text-white'}`}><Heart size={16} /></button>
          <button onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }} className="p-2 rounded-full bg-white/20 backdrop-blur-sm text-white"><Share2 size={16} /></button>
        </div>
      </div>

      {/* Info */}
      <div className="max-w-5xl mx-auto px-4">
        <div className="bg-white rounded-2xl -mt-6 shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex gap-4">
            <div className="shrink-0">
              {business.logo ? (
                <img src={business.logo} alt={business.name} className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-sm" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-rose-100 flex items-center justify-center text-3xl border-4 border-white shadow-sm">💄</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
                  <p className="text-gray-500 text-sm">{business.category?.name}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <div className="flex items-center gap-1"><MapPin size={12} className="text-gray-400" /><span className="text-xs text-gray-500">{business.city}, {business.state}</span></div>
                    {business.verified && <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full"><CheckCircle size={11} /> Verified</span>}
                    {business.featured && <span className="text-xs text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">⭐ Featured</span>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-1">
                    <StarRating rating={avgRating} size={16} showValue />
                    <span className="text-xs text-gray-400">({business._count?.reviews || 0})</span>
                  </div>
                  <span className="text-xs text-gray-400">{business._count?.followers || 0} followers</span>
                </div>
              </div>
              {business.tagline && <p className="text-sm text-gray-600 mt-2 italic">"{business.tagline}"</p>}
              <div className="flex gap-2 mt-4 flex-wrap">
                <button onClick={handleChat} className="flex items-center gap-2 bg-rose-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors">
                  <MessageCircle size={14} /> Message
                </button>
                <button onClick={handleFollow} className={`flex items-center gap-2 border px-4 py-2 rounded-xl text-sm font-medium transition-colors ${isFollowing ? 'border-rose-600 text-rose-600' : 'border-gray-300 text-gray-700 hover:border-rose-300'}`}>
                  {isFollowing ? 'Following' : '+ Follow'}
                </button>
                {business.phone && (
                  <a href={`tel:${business.phone}`} className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-xl text-sm hover:border-gray-400 transition-colors">
                    <Phone size={14} /> Call
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white rounded-xl border border-gray-100 p-1 overflow-x-auto">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 min-w-[80px] text-sm font-medium py-2 rounded-lg transition-colors whitespace-nowrap ${tab === t ? 'bg-rose-600 text-white' : 'text-gray-600 hover:text-gray-900'}`}>{t}</button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="pb-12">
          {tab === 'Overview' && (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <h2 className="font-semibold text-gray-900 mb-3">About</h2>
                  <p className="text-gray-600 text-sm leading-relaxed">{business.description || business.shortBio || 'No description available.'}</p>
                </div>
                {business.services?.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Scissors size={16} /> Popular Services</h2>
                    <div className="space-y-3">
                      {business.services.slice(0, 4).map((s: any) => (
                        <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{s.name}</p>
                            <p className="text-xs text-gray-500">{s.duration ? `${s.duration} mins` : ''}</p>
                          </div>
                          {s.price && <span className="text-sm font-semibold text-rose-600">{formatCurrency(s.price)}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-5 border border-gray-100">
                  <h3 className="font-semibold text-gray-900 mb-3">Contact & Info</h3>
                  <div className="space-y-2 text-sm">
                    {business.address && <div className="flex gap-2 text-gray-600"><MapPin size={14} className="shrink-0 mt-0.5" />{business.address}</div>}
                    {business.phone && <div className="flex gap-2 text-gray-600"><Phone size={14} />{business.phone}</div>}
                    {business.website && <a href={business.website} target="_blank" rel="noreferrer" className="flex gap-2 text-blue-600 hover:underline"><Globe size={14} />{business.website}</a>}
                    {business.instagram && <a href={`https://instagram.com/${business.instagram}`} target="_blank" rel="noreferrer" className="flex gap-2 text-pink-600 hover:underline"><Instagram size={14} />@{business.instagram}</a>}
                  </div>
                </div>
                {business.openingHours && (
                  <div className="bg-white rounded-2xl p-5 border border-gray-100">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Clock size={14} /> Hours</h3>
                    <pre className="text-xs text-gray-600 whitespace-pre-wrap">{typeof business.openingHours === 'string' ? business.openingHours : JSON.stringify(business.openingHours, null, 2)}</pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'Services' && (
            <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
              {business.services?.length === 0 && <p className="text-center text-gray-500 py-12">No services listed yet.</p>}
              {business.services?.map((s: any) => (
                <div key={s.id} className="flex items-center gap-4 p-5">
                  {s.image && <img src={s.image} alt={s.name} className="w-14 h-14 rounded-xl object-cover" />}
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{s.name}</h3>
                    <p className="text-sm text-gray-500">{s.description}</p>
                    <div className="flex gap-3 mt-1 text-xs text-gray-400">
                      {s.duration && <span>{s.duration} mins</span>}
                      {s.isPopular && <span className="text-rose-600 font-medium">Popular</span>}
                    </div>
                  </div>
                  {s.price && <div className="text-right shrink-0"><p className="font-bold text-gray-900">{formatCurrency(s.price)}</p></div>}
                </div>
              ))}
            </div>
          )}

          {tab === 'Products' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {business.products?.length === 0 && <p className="col-span-4 text-center text-gray-500 py-12">No products listed.</p>}
              {business.products?.map((p: any) => (
                <div key={p.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-all">
                  <div className="h-40 bg-gray-50 flex items-center justify-center">
                    {p.images?.[0] ? <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" /> : <Package size={32} className="text-gray-300" />}
                  </div>
                  <div className="p-3">
                    <h3 className="text-sm font-medium text-gray-900 line-clamp-1">{p.name}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{p.description}</p>
                    {p.price && <p className="text-sm font-bold text-rose-600 mt-2">{formatCurrency(p.price)}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'Portfolio' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {business.portfolio?.length === 0 && <p className="col-span-3 text-center text-gray-500 py-12">No portfolio items.</p>}
              {business.portfolio?.map((item: any) => (
                <div key={item.id} className="relative rounded-xl overflow-hidden aspect-square bg-gray-100 hover:scale-[1.02] transition-transform">
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  {item.title && (
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                      <p className="text-white text-xs font-medium">{item.title}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'Reviews' && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900">{avgRating.toFixed(1)}</div>
                    <StarRating rating={avgRating} className="justify-center mt-1" />
                    <div className="text-xs text-gray-500 mt-1">{business._count?.reviews || 0} reviews</div>
                  </div>
                </div>
              </div>

              {/* Write Review */}
              {user && (
                <div className="bg-white rounded-2xl p-6 border border-gray-100">
                  <h3 className="font-semibold text-gray-900 mb-4">Write a Review</h3>
                  <form onSubmit={submitReview} className="space-y-3">
                    <div className="flex gap-2">
                      {[1,2,3,4,5].map(n => (
                        <button key={n} type="button" onClick={() => setReviewData(r => ({ ...r, rating: n }))} className={`text-xl ${n <= reviewData.rating ? 'text-amber-400' : 'text-gray-300'}`}>★</button>
                      ))}
                    </div>
                    <input value={reviewData.title} onChange={e => setReviewData(r => ({ ...r, title: e.target.value }))} placeholder="Review title" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-rose-400" />
                    <textarea value={reviewData.text} onChange={e => setReviewData(r => ({ ...r, text: e.target.value }))} placeholder="Share your experience..." rows={3} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-rose-400 resize-none" />
                    <button type="submit" disabled={submittingReview} className="bg-rose-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-rose-700 disabled:opacity-50 transition-colors">
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                </div>
              )}

              {/* Reviews List */}
              <div className="space-y-4">
                {business.reviews?.length === 0 && (
                  <div className="bg-white rounded-2xl p-8 border border-gray-100 text-center text-gray-500">No reviews yet. Be the first!</div>
                )}
                {business.reviews?.map((r: any) => (
                  <div key={r.id} className="bg-white rounded-2xl p-5 border border-gray-100">
                    <div className="flex items-start gap-3">
                      {r.user?.avatar ? <img src={r.user.avatar} className="w-8 h-8 rounded-full object-cover" alt="" /> : <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-sm font-bold">{r.user?.firstName?.[0]}</div>}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">{r.user?.firstName} {r.user?.lastName}</span>
                          <span className="text-xs text-gray-400">{formatRelativeTime(r.createdAt)}</span>
                        </div>
                        <StarRating rating={r.rating} size={12} className="mt-0.5" />
                        {r.title && <p className="text-sm font-medium text-gray-900 mt-1">{r.title}</p>}
                        <p className="text-sm text-gray-600 mt-1">{r.text}</p>
                        {r.vendorReply && (
                          <div className="bg-rose-50 rounded-lg p-3 mt-3">
                            <p className="text-xs font-medium text-rose-700 mb-1">Vendor Reply</p>
                            <p className="text-xs text-gray-600">{r.vendorReply}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
