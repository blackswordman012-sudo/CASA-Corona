import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-20">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-rose-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">CC</span>
            </div>
            <span className="font-bold text-xl text-white">Casa<span className="text-rose-400">Corona</span></span>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">Nigeria's premier self-care marketplace. Discover, connect, and book beauty & wellness professionals near you.</p>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-3">Explore</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/explore" className="hover:text-white transition-colors">All Businesses</Link></li>
            <li><Link to="/categories" className="hover:text-white transition-colors">Categories</Link></li>
            <li><Link to="/featured" className="hover:text-white transition-colors">Featured Vendors</Link></li>
            <li><Link to="/explore?city=Lagos" className="hover:text-white transition-colors">Lagos</Link></li>
            <li><Link to="/explore?city=Abuja" className="hover:text-white transition-colors">Abuja</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-3">For Vendors</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/register-business" className="hover:text-white transition-colors">List Your Business</Link></li>
            <li><Link to="/vendor" className="hover:text-white transition-colors">Vendor Dashboard</Link></li>
            <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-3">Company</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 px-4 py-4 text-center text-xs text-gray-500 max-w-7xl mx-auto">
        © {new Date().getFullYear()} Casa Corona. All rights reserved. Made with ♥ in Nigeria.
      </div>
    </footer>
  );
}
