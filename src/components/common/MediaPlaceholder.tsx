import { useState } from 'react';

export interface MediaPlaceholderProps {
  imageSrc?: string;
  imageAlt?: string;
  imageFit?: 'cover' | 'contain';
  aspectRatio?: '4 / 5' | '4 / 3' | '3 / 4' | '1 / 1';
  tone?: 'sage' | 'soft';
  priority?: boolean;
  className?: string;
}

export function MediaPlaceholder({
  imageSrc,
  imageAlt = '',
  imageFit = 'cover',
  aspectRatio = '4 / 5',
  tone = 'sage',
  priority = false,
  className = '',
}: MediaPlaceholderProps) {
  // Remember which source failed, so a different image in the same slot still gets its chance.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-sm border border-rule ${
        tone === 'soft' || (showImage && imageFit === 'contain') ? 'bg-sage-soft' : 'bg-sage'
      } ${className}`.trim()}
      style={{ aspectRatio }}
      data-media-state={showImage ? 'loaded' : 'empty'}
      aria-hidden={showImage ? undefined : true}
    >
      {showImage ? (
        <img
          src={imageSrc}
          alt={imageAlt}
          className={`absolute inset-0 h-full w-full object-center ${
            imageFit === 'contain'
              ? 'object-contain p-[clamp(0.9rem,2vw,1.5rem)] drop-shadow-[0_10px_18px_rgba(37,40,32,0.12)]'
              : 'object-cover'
          }`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setFailedSrc(imageSrc ?? null)}
        />
      ) : null}
    </div>
  );
}
