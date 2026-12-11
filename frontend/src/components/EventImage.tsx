import { useState } from 'react';

export function EventImage({
  src,
  alt,
  gradient,
  className = '',
  imgClassName = '',
}: {
  src: string;
  alt: string;
  gradient: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`}>
      {!failed && (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
          loading="lazy"
        />
      )}
    </div>
  );
}
