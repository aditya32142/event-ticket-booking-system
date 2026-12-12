import { useEffect, useRef, useState } from 'react';

export function EventImage({
  src,
  fallbackSrc,
  alt,
  gradient,
  className = '',
  imgClassName = '',
  priority = false,
  width = 800,
  height = 450,
}: {
  src: string;
  fallbackSrc?: string;
  alt: string;
  gradient: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [activeSrc, setActiveSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setFailed(false);
    const el = imgRef.current;
    setLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [src]);

  function handleError() {
    if (fallbackSrc && activeSrc !== fallbackSrc) {
      setActiveSrc(fallbackSrc);
      setLoaded(false);
      return;
    }
    setFailed(true);
  }

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`}>
      {!loaded && !failed && (
        <div
          data-testid="event-image-skeleton"
          aria-hidden="true"
          className="absolute inset-0 z-0 animate-pulse bg-slate-200/35"
        />
      )}
      {!failed ? (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'low'}
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`relative z-10 h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 flex items-center justify-center text-white/40"
        >
          <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
