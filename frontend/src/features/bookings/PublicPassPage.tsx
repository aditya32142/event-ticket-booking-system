import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getPublicPass } from '../../api/bookingsApi';
import { BrandLogo } from '../../components/BrandLogo';
import { ErrorState } from '../../components/ErrorState';
import { TicketPassCard } from './TicketPassCard';

export function PublicPassPage() {
  const { ticketCode = '' } = useParams();

  const passQuery = useQuery({
    queryKey: ['public-pass', ticketCode],
    queryFn: () => getPublicPass(ticketCode),
    enabled: Boolean(ticketCode),
    retry: false,
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo to="/" subtitle="Verified Pass" />
          <Link
            to="/"
            className="text-xs font-semibold text-violet-700 hover:text-violet-800"
          >
            Explore Eventix →
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8">
        {passQuery.isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading official Eventix pass...
          </div>
        )}

        {passQuery.isError && (
          <ErrorState
            message="We could not find a matching Eventix pass for this QR code."
            onRetry={() => void passQuery.refetch()}
          />
        )}

        {passQuery.isSuccess && (
          <TicketPassCard
            booking={passQuery.data}
            attendeeName={passQuery.data.attendeeName}
          />
        )}
      </main>
    </div>
  );
}
