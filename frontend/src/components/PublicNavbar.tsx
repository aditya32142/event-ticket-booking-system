import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <BrandLogo to="/" />

        <nav aria-label="Public navigation" className="hidden md:flex items-center gap-1">
          <a
            href="#events"
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            Events
          </a>
          <a
            href="#categories"
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            Categories
          </a>
          <Link
            to="/info/about"
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            About
          </Link>
          <Link
            to="/faq"
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            FAQ
          </Link>
          <Link
            to="/info/support"
            className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            Support
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle public menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 flex flex-col gap-2">
          <a
            href="#events"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-violet-50"
          >
            Events
          </a>
          <a
            href="#categories"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-violet-50"
          >
            Categories
          </a>
          <Link
            to="/info/about"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-violet-50"
          >
            About
          </Link>
          <Link
            to="/faq"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-violet-50"
          >
            FAQ
          </Link>
          <Link
            to="/info/support"
            onClick={() => setMenuOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-violet-50"
          >
            Support
          </Link>
          <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
            <Link
              to="/login"
              className="flex-1 text-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="flex-1 text-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Get started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
