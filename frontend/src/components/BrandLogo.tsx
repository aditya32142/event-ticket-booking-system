import { Link } from 'react-router-dom';

export function BrandLogo({
  to = '/',
  dark = false,
  subtitle,
}: {
  to?: string;
  dark?: boolean;
  subtitle?: string;
}) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-xs transition-transform duration-150 group-hover:scale-105 ${
          dark
            ? 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white border border-violet-400/40'
            : 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white'
        }`}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z" />
          <path d="M9 6v12" strokeDasharray="2 2" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          EVENTIX
        </span>
        {subtitle && (
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider mt-0.5 ${
              dark ? 'text-violet-300' : 'text-indigo-600'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
