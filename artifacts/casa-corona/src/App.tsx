import { BrowserRouter, Routes, Route, Navigate, useSearchParams, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState } from 'react';
import { useAuthStore } from './stores/auth';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import BusinessDetailPage from './pages/BusinessDetailPage';
import CategoriesPage from './pages/CategoriesPage';
import FeaturedPage from './pages/FeaturedPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import VendorDashboardPage from './pages/VendorDashboardPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import RegisterBusinessPage from './pages/RegisterBusinessPage';
import MessagesPage from './pages/MessagesPage';
import ProfilePage from './pages/ProfilePage';
import SavedPage from './pages/SavedPage';
import NotificationsPage from './pages/NotificationsPage';
import NotFound from './pages/not-found';
import { authApi } from './lib/api';
import { toast } from 'sonner';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { accessToken } = useAuthStore();
  if (!accessToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, accessToken } = useAuthStore();
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!user || !['ADMIN', 'SUPER_ADMIN', 'MODERATOR'].includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Layout({ children, noFooter }: { children: React.ReactNode; noFooter?: boolean }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!noFooter && <Footer />}
    </div>
  );
}

function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="max-w-3xl mx-auto px-4 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">About CasaCorona</h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-8">
          CasaCorona is Nigeria's premier self-care marketplace, connecting beauty and wellness professionals with customers across the country.
        </p>
        <div className="grid md:grid-cols-3 gap-6 text-left">
          {[
            { title: 'Our Mission', body: 'To make quality self-care services accessible to everyone in Nigeria while empowering small beauty businesses to thrive digitally.' },
            { title: 'Our Vision', body: 'A Nigeria where every woman and man has easy access to trusted, affordable beauty and wellness services at their fingertips.' },
            { title: 'Our Values', body: 'Trust, authenticity, community, and excellence. We believe in the power of Nigerian beauty culture and supporting local businesses.' },
          ].map(({ title, body }) => (
            <div key={title} className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
              <p className="text-sm text-gray-600">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch {
      toast.error('Failed to send reset email');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Reset Password</h1>
        <p className="text-gray-500 text-sm mb-6">Enter your email to receive a reset code</p>
        {sent ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-3">📧</div>
            <h3 className="font-semibold text-gray-900">Check your email</h3>
            <p className="text-sm text-gray-500 mt-2">If an account exists, a reset code has been sent.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-rose-400" />
            <button type="submit" disabled={loading} className="w-full bg-rose-600 text-white py-3 rounded-xl font-medium hover:bg-rose-700 disabled:opacity-50 transition-colors">
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { fetchMe } = useAuthStore();

  useEffect(() => {
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    if (accessToken && refreshToken) {
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
      useAuthStore.setState({ accessToken, refreshToken });
      fetchMe().then(() => navigate('/dashboard'));
    } else {
      navigate('/login');
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Signing you in...</p>
      </div>
    </div>
  );
}

export default function App() {
  const { accessToken, fetchMe } = useAuthStore();

  useEffect(() => {
    if (accessToken) fetchMe();
  }, []);

  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Layout><HomePage /></Layout>} />
        <Route path="/explore" element={<Layout><ExplorePage /></Layout>} />
        <Route path="/business/:slug" element={<Layout><BusinessDetailPage /></Layout>} />
        <Route path="/categories" element={<Layout><CategoriesPage /></Layout>} />
        <Route path="/featured" element={<Layout><FeaturedPage /></Layout>} />
        <Route path="/about" element={<Layout><AboutPage /></Layout>} />

        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />

        {/* Protected */}
        <Route path="/dashboard" element={<RequireAuth><Layout><DashboardPage /></Layout></RequireAuth>} />
        <Route path="/vendor" element={<RequireAuth><Layout noFooter><VendorDashboardPage /></Layout></RequireAuth>} />
        <Route path="/register-business" element={<RequireAuth><Layout><RegisterBusinessPage /></Layout></RequireAuth>} />
        <Route path="/messages" element={<RequireAuth><Layout noFooter><MessagesPage /></Layout></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Layout><ProfilePage /></Layout></RequireAuth>} />
        <Route path="/saved" element={<RequireAuth><Layout><SavedPage /></Layout></RequireAuth>} />
        <Route path="/notifications" element={<RequireAuth><Layout><NotificationsPage /></Layout></RequireAuth>} />

        {/* Admin */}
        <Route path="/admin" element={<RequireAdmin><Layout><AdminDashboardPage /></Layout></RequireAdmin>} />
        <Route path="/admin/*" element={<RequireAdmin><Layout><AdminDashboardPage /></Layout></RequireAdmin>} />

        {/* 404 */}
        <Route path="*" element={<Layout><NotFound /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
