import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listAdminCustomers } from '../../api/adminApi';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';

export function AdminCustomersPage() {
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: listAdminCustomers,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (query.data ?? []).filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.username ?? '').toLowerCase().includes(q)
      );
    });
  }, [query.data, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Customer Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View registered customers, active bookings, and confirmed spend.
          </p>
        </div>

        <input
          type="search"
          aria-label="Search customers"
          placeholder="Search by name, username, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-72 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
      </div>

      {query.isLoading && (
        <div className="h-48 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      )}

      {query.isError && (
        <ErrorState
          message={query.error instanceof Error ? query.error.message : 'Failed to load customers'}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && filtered.length === 0 && (
        <EmptyState
          title="No customers found"
          description="No registered customers match your search."
        />
      )}

      {query.isSuccess && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Bookings</th>
                <th className="px-4 py-3.5">Confirmed</th>
                <th className="px-4 py-3.5">Total Spend</th>
                <th className="px-4 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    {c.username && <p className="text-xs text-violet-700">@{c.username}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{c.email}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-800">{c.totalBookings}</td>
                  <td className="px-4 py-3.5 font-semibold text-emerald-700">
                    {c.confirmedBookings}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {formatInrNumeric(c.totalSpent)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatLocalDateTime(c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
