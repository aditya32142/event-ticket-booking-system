export function CardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-label="Loading events"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
    >
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs animate-pulse space-y-4"
        >
          <div className="flex justify-between items-center">
            <div className="h-5 w-20 rounded-full bg-slate-200" />
            <div className="h-4 w-16 rounded bg-slate-200" />
          </div>
          <div className="h-6 w-3/4 rounded bg-slate-200" />
          <div className="space-y-2">
            <div className="h-4 w-2/3 rounded bg-slate-100" />
            <div className="h-4 w-1/2 rounded bg-slate-100" />
            <div className="h-4 w-1/3 rounded bg-slate-100" />
          </div>
          <div className="h-10 w-full rounded-lg bg-slate-200" />
        </div>
      ))}
    </div>
  );
}
