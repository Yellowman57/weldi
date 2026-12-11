import { useState } from 'react';
import { Sprout } from 'lucide-react';

interface SpecimenImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SpecimenImage({ src, alt, className = '' }: SpecimenImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF1EC] text-[#5A655A] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 stroke-[1.5] text-[#2D6A4F] mb-2" />
        <span className="text-xs font-medium text-center line-clamp-2 max-w-[16ch]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
