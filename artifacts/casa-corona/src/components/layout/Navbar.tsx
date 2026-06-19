import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import { Search, Menu, X, Bell, ShoppingBag, User, ChevronDown, LogOut, Settings, LayoutDashboard, Store, Heart } from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const location = useLocation();

  const navLinks = [
    { href: '/explore', label: 'Explore' },
    { href: '/categories', label: 'Categories' },
    { href: '/featured', label: 'Featured' },
    { href: '/about', label: 'About' },
  ];

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-rose-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">CC</span>
            </div>
            <span className="font-bold text-xl text-gray-900">Casa<span className="text-rose-600">Corona</span></span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(l => (
              <Link key={l.href} to={l.href} className={`text-sm font-medium transition-colors hover:text-rose-600 ${location.pathname.startsWith(l.href) ? 'text-rose-600' : 'text-gray-600'}`}>{l.label}</Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Link to="/explore" className="hidden md:flex items-center gap-1 text-gray-600 hover:text-rose-600 transition-colors">
              <Search size={18} />
            </Link>

            {user ? (
              <>
                <Link to="/notifications" className="relative text-gray-600 hover:text-rose-600">
                  <Bell size={20} />
                </Link>
                <div className="relative">
                  <button onClick={() => setUserMenuOpen(!userMenuOpen)} className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 rounded-full px-3 py-1.5 transition-colors">
                    {user.avatar ? (
                      <img src={user.avatar} className="w-6 h-6 rounded-full object-cover" alt="" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold">{user.firstName?.[0]}{user.lastName?.[0]}</div>
                    )}
                    <span className="text-sm font-medium text-gray-700 hidden md:block">{user.firstName}</span>
                    <ChevronDown size={14} className="text-gray-500" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                      <Link to="/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><LayoutDashboard size={14} /> Dashboard</Link>
                      <Link to="/saved" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><Heart size={14} /> Saved</Link>
                      {user.role === 'VENDOR' && (
                        <Link to="/vendor" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><Store size={14} /> Vendor Panel</Link>
                      )}
                      {['ADMIN','SUPER_ADMIN','MODERATOR'].includes(user.role) && (
                        <Link to="/admin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><Settings size={14} /> Admin</Link>
                      )}
                      <Link to="/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"><User size={14} /> Profile</Link>
                      <button onClick={() => { logout(); setUserMenuOpen(false); }} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                        <LogOut size={14} /> Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-rose-600 transition-colors">Log in</Link>
                <Link to="/register" className="text-sm font-medium bg-rose-600 text-white px-4 py-2 rounded-lg hover:bg-rose-700 transition-colors">Sign up</Link>
              </div>
            )}

            <button className="md:hidden text-gray-600" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 flex flex-col gap-3">
          {navLinks.map(l => (
            <Link key={l.href} to={l.href} onClick={() => setMobileOpen(false)} className="text-sm font-medium text-gray-700 py-2">{l.label}</Link>
          ))}
          {!user && (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-gray-700 py-2">Log in</Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="text-sm font-medium bg-rose-600 text-white px-4 py-2 rounded-lg text-center">Sign up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
