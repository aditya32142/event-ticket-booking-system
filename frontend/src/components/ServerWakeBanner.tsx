export function ServerWakeBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs sm:text-sm font-medium text-amber-900"
    >
      Waking up the server from sleep — this first request can take up to a minute. Thank you for
      your patience.
    </div>
  );
}
