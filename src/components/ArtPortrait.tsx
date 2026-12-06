import { useState, type CSSProperties } from 'react';
import { cn } from '../lib/ui';

interface Props {
  src?: string;
  name: string;
  color: string;
  accent?: string;
  emblem: string;
  className?: string;
  imgClassName?: string;
  imgStyle?: CSSProperties;
  showRunes?: boolean;
}

export function ArtPortrait({ src, name, color, accent, emblem, className, imgClassName, imgStyle, showRunes = true }: Props) {
  const [failed, setFailed] = useState(false);
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const resolved = src
    ? /^(https?:|data:|blob:)/.test(src)
      ? src
      : `${base}/${src.replace(/^\//, '')}`
    : undefined;
  const hasImg = !!resolved && !failed;
  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{
        background: `radial-gradient(120% 90% at 50% 0%, ${color}33 0%, ${accent ?? color}14 45%, #0b0716 100%)`,
      }}
    >
      {hasImg ? (
        <img
          src={resolved}
          alt={name}
          draggable={false}
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover object-top', imgClassName)}
          style={imgStyle}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          {showRunes && <div className="rune absolute inset-0 opacity-70" />}
          <span
            className="relative select-none font-display text-5xl font-bold"
            style={{ color, textShadow: `0 0 24px ${color}88` }}
          >
            {emblem}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss-950 via-abyss-950/10 to-transparent" />
      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
    </div>
  );
}
