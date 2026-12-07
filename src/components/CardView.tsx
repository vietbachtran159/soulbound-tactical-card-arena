import { motion } from 'framer-motion';
import type { CardData, CharacterData } from '../engine/types';
import { ArtPortrait } from './ArtPortrait';
import { TAG_COLORS, TAG_LABELS, cardAccent, charEmblem, cn } from '../lib/ui';

type Size = 'xs' | 'sm' | 'md' | 'lg';

interface Props {
  card: CardData;
  char?: CharacterData;
  size?: Size;
  disabled?: boolean;
  reason?: string;
  selected?: boolean;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  className?: string;
  showFull?: boolean;
  disableHover?: boolean;
}

const SIZES: Record<Size, { wrap: string; art: string; name: string; desc: string; cost: string }> = {
  xs: { wrap: 'w-[112px] h-[160px] p-1.5', art: 'h-[60px]', name: 'text-[9px]', desc: 'text-[8px] leading-snug', cost: 'h-5 w-5 text-[10px]' },
  sm: { wrap: 'w-[124px] h-[178px] p-1.5', art: 'h-[70px]', name: 'text-[10px]', desc: 'text-[9px] leading-snug', cost: 'h-6 w-6 text-[11px]' },
  md: { wrap: 'w-[150px] h-[214px] p-2', art: 'h-[88px]', name: 'text-[11px]', desc: 'text-[10px] leading-snug', cost: 'h-7 w-7 text-xs' },
  lg: { wrap: 'w-[190px] h-[272px] p-2.5', art: 'h-[122px]', name: 'text-sm', desc: 'text-[11px] leading-relaxed', cost: 'h-8 w-8 text-sm' },
};

export function CardView({
  card,
  char,
  size = 'md',
  disabled,
  reason,
  selected,
  onClick,
  onDragStart,
  className,
  showFull,
  disableHover,
}: Props) {
  const accent = cardAccent(card);
  const colors = TAG_COLORS[accent];
  const s = SIZES[size];
  const emblem = charEmblem(card.charId);
  const color = char?.color ?? '#9a7bff';

  return (
    <motion.div
      whileHover={disabled || disableHover ? {} : { y: -8, scale: 1.05, zIndex: 40 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      draggable={!disabled}
      onDragStartCapture={onDragStart}
      onClick={onClick}
      title={reason ?? card.desc}
      className={cn(
        'group relative z-0 flex shrink-0 cursor-pointer flex-col rounded-xl border bg-abyss-900/90 text-left transition-shadow',
        s.wrap,
        disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-white/30',
        selected ? 'ring-2 ring-aurum-300' : '',
        disabled ? '' : colors.glow,
        className,
      )}
      style={{
        borderColor: selected ? '#e9c46a' : 'rgba(255,255,255,0.12)',
        boxShadow: disabled ? undefined : `0 10px 30px -18px ${color}`,
      }}
    >
      {/* cost */}
      <div
        className={cn(
          'absolute -left-1.5 -top-1.5 z-20 flex items-center justify-center font-display font-extrabold text-abyss-950',
          s.cost,
        )}
        style={{
          background: 'linear-gradient(140deg,#f6e2a8,#e9c46a 45%,#a97c22)',
          clipPath: 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))',
        }}
      >
        {card.cost}
      </div>

      <div className={cn('relative overflow-hidden rounded-md', s.art)}>
        <ArtPortrait
          src={char?.art}
          name={char?.name ?? card.name}
          color={color}
          accent={char?.accent}
          emblem={emblem}
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss-950/90 via-transparent to-transparent" />
        <div className="absolute bottom-1 left-1.5 right-1.5 flex items-end justify-between gap-1">
          <span className={cn('font-display font-bold leading-tight text-white drop-shadow', s.name)}>{card.name}</span>
          <span className={cn('shrink-0 rounded border px-1 py-0.5 text-[9px] font-bold', colors.border, colors.bg, colors.text)}>
            {TAG_LABELS[card.tags[0] ?? 'buff']}
          </span>
        </div>
      </div>

      <div className="mt-1 flex flex-1 flex-col">
        <div className="mb-0.5 flex items-center gap-1">
          {card.tags.slice(0, 3).map((t) => (
            <span key={t} className={cn('text-[9px] font-bold leading-none', TAG_COLORS[t].text)} title={TAG_LABELS[t]}>
              {t === 'attack' ? '⚔' : t === 'buff' ? '✦' : t === 'heal' ? '✚' : t === 'shield' ? '◈' : t === 'summon' ? '龍' : t === 'negate' ? '⊘' : t === 'quick' ? '⚡' : '↻'}
            </span>
          ))}
          {card.requires?.oncePerBattle && <span className="text-[8px] text-slate-400">1/trận</span>}
        </div>
        <p className={cn('flex-1 text-slate-300', showFull ? '' : 'line-clamp-4', s.desc)}>{card.desc}</p>
        {disabled && reason && (
          <p className="mt-0.5 line-clamp-1 text-[9px] font-semibold text-rose-300">{reason}</p>
        )}
      </div>

      {disabled && (
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-abyss-950/35" />
      )}
    </motion.div>
  );
}
