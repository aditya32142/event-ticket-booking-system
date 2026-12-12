import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { user } = useAuth();
  const exploreBase = user ? '/explore' : '/';

  return (
    <footer className="bg-[#120d26] text-slate-300 border-t border-indigo-950/60 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 pb-10 border-b border-white/10">
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo to="/" dark subtitle="Live Events & Tickets" />
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Discover live concerts, flagship conferences, stadium matches, and grand theatre with
              atomic real-time seat locks and instant booking management.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3">
              Explore
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to={`${exploreBase}?category=concert`} className="hover:text-white transition-colors">
                  Concerts
                </Link>
              </li>
              <li>
                <Link to={`${exploreBase}?category=conference`} className="hover:text-white transition-colors">
                  Conferences
                </Link>
              </li>
              <li>
                <Link to={`${exploreBase}?category=sports`} className="hover:text-white transition-colors">
                  Sports
                </Link>
              </li>
              <li>
                <Link to={`${exploreBase}?category=theatre`} className="hover:text-white transition-colors">
                  Theatre
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3">
              Account
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-white transition-colors">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  My Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3">
              About &amp; Support
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/info/about" className="hover:text-white transition-colors">
                  About Eventix
                </Link>
              </li>
              <li>
                <Link to="/info/how-it-works" className="hover:text-white transition-colors">
                  How Booking Works
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/info/support" className="hover:text-white transition-colors">
                  Help &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3">
              Legal
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/info/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/info/terms" className="hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/info/refund-policy" className="hover:text-white transition-colors">
                  Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Eventix Ticketing Platform. All rights reserved.</p>
          <p>Live events, instant seat confirmation &amp; digital QR passes.</p>
        </div>
      </div>
    </footer>
  );
}
