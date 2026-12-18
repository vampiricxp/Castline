import { useEffect, useState } from 'react';
import { User } from 'lucide-react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  accent?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fallbackVariant?: 'initials' | 'silhouette';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

const ICON_SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-11 h-11',
};

export function Avatar({
  src,
  alt,
  initials,
  accent = 'bg-blue-600',
  size = 'md',
  fallbackVariant = 'initials',
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800 ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      />
    );
  }

  if (fallbackVariant === 'silhouette') {
    return (
      <div
        aria-label={alt}
        className={`${SIZE_CLASSES[size]} rounded-full shrink-0 flex items-center justify-center bg-zinc-300 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 select-none ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      >
        <User className={ICON_SIZE_CLASSES[size]} strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${SIZE_CLASSES[size]} ${accent} rounded-full shrink-0 flex items-center justify-center font-display font-semibold text-white tracking-tight select-none ring-1 ring-black/10 dark:ring-white/10 ${className}`}
    >
      {initials.slice(0, 2).toUpperCase()}
    </div>
  );
}

