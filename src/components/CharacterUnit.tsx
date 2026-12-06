import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { BattleEvent, CharacterData, CharacterInstance } from '../engine/types';
import { ArtPortrait } from './ArtPortrait';
import { ROLE_SHORT, charEmblem, cn, sideTone } from '../lib/ui';

interface Props {
  char: CharacterInstance;
  data: CharacterData;
  events?: BattleEvent[];
  onClick?: () => void;
  selected?: boolean;
  targetable?: boolean;
  hostile?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  hideHeader?: boolean;
}

interface Floater {
  id: number;
  amount: number;
  type: string;
}

const FACE_POSITION = { objectPosition: '50% 16%' };

export function CharacterUnit({
  char,
  data,
  events = [],
  onClick,
  selected,
  targetable,
  hostile,
  dimmed,
  compact,
  hideHeader,
}: Props) {
  const [floats, setFloats] = useState<Floater[]>([]);
  const lastId = useRef(0);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const fresh = events.filter((e) => e.charUid === char.uid && e.id > lastId.current);
    if (!fresh.length) return;
    lastId.current = Math.max(...fresh.map((e) => e.id));
    const numeric = fresh.filter((e) => e.amount !== undefined).map((e) => ({ id: e.id, amount: e.amount!, type: e.type }));
    if (numeric.length) {
      setFloats((f) => [...f, ...numeric].slice(-4));
      const ids = new Set(numeric.map((n) => n.id));
      setTimeout(() => setFloats((f) => f.filter((x) => !ids.has(x.id))), 1200);
    }
    setPulse((p) => p + 1);
  }, [events, char.uid]);

  const hpPct = Math.max(0, Math.min(100, (char.hp / Math.max(1, char.maxHp)) * 100));
  const tone = sideTone(char.side);
  const dead = !char.alive;
  const reserve = !char.inBattle;
  const isHanabi = char.charId === 'hanabi';
  const isMarch = char.charId === 'march7';
  const isSera = char.charId === 'seraphine';

  const statuses: { label: string; color: string }[] = [];
  if (isHanabi) statuses.push({ label: `🎭 ${char.humor}`, color: 'text-pink-300' });
  if (isSera) statuses.push({ label: `✦ ${char.grace}/10`, color: 'text-emerald-300' });
  if (isMarch) {
    statuses.push({ label: `🧋 ${char.milktea}/${char.slashThreshold}`, color: 'text-amber-300' });
    statuses.push({ label: `⚔ ${char.slashCount}`, color: 'text-orange-300' });
  }
  if (char.milkteaLinked) statuses.push({ label: 'Trà sữa', color: 'text-amber-300' });
  if (char.negateStance) statuses.push({ label: 'Negate', color: 'text-fuchsia-300' });
  if (char.quickStance) statuses.push({ label: 'Quick', color: 'text-cyan-300' });
  if (char.debuffs > 0) statuses.push({ label: `▼ ${char.debuffs}`, color: 'text-rose-300' });

  const portraitH = compact ? 'h-[88px] min-[1500px]:h-[96px] min-[1700px]:h-[104px]' : 'h-28';

  return (
    <motion.div
      layout
      animate={pulse ? { scale: [1, 1.022, 1] } : {}}
      transition={{ duration: 0.35 }}
      className={cn(
        'group relative w-full min-w-0 select-none rounded-xl border bg-abyss-900/70 transition-all duration-200',
        compact ? 'p-1' : 'p-2',
        char.role === 'main' ? 'border-aurum-400/50' : 'border-white/10',
        targetable && hostile && 'cursor-pointer ring-2 ring-rose-400/70 shadow-[0_0_26px_-6px_rgba(251,113,133,0.85)]',
        targetable && !hostile && 'cursor-pointer hover:border-aurum-300/80 hover:shadow-gold',
        selected && 'ring-2 ring-aurum-300 shadow-gold scale-[1.02]',
        (dead || reserve) && 'opacity-55 grayscale',
        dimmed && !targetable && 'opacity-40',
      )}
      onClick={onClick}
      style={!dead ? { boxShadow: targetable && hostile ? undefined : `0 0 26px -14px ${data.color}` } : undefined}
    >
      {targetable && hostile && (
        <div className="pointer-events-none absolute -top-2 right-1 z-20 flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-950/95 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.55)]">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-rose-400" />
          Mục tiêu
        </div>
      )}

      {char.role === 'main' && (
        <div className="absolute -top-1.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-aurum-400/60 bg-abyss-950 px-1.5 py-px text-[8px] font-bold uppercase tracking-[0.15em] text-aurum-300">
          ★ Chính
        </div>
      )}

      {!compact && !hideHeader && (
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className={cn('truncate text-[10px] font-semibold uppercase tracking-wider', char.side === 'p1' ? 'text-soul-300' : 'text-rose-300')}>
            {ROLE_SHORT[char.role]}
          </span>
        </div>
      )}

      <div className={cn('relative overflow-hidden rounded-lg bg-abyss-950', portraitH)}>
        <ArtPortrait
          src={data.art}
          name={data.name}
          color={data.color}
          accent={data.accent}
          emblem={charEmblem(data.id)}
          className="h-full w-full"
          imgStyle={FACE_POSITION}
        />

        {/* role + shield stays on the frame edges, never over the face */}
        <div className="absolute inset-x-1 top-1 z-10 flex items-start justify-between gap-1">
          <span
            className={cn(
              'rounded border border-white/10 bg-black/60 px-1 py-0.5 font-bold uppercase tracking-wider backdrop-blur-sm',
              compact ? 'text-[8px] min-[1700px]:text-[9px]' : 'text-[10px]',
              char.side === 'p1' ? 'text-soul-200' : 'text-rose-200',
            )}
          >
            {ROLE_SHORT[char.role]}
          </span>
          {char.inBattle && char.shield > 0 && (
            <span
              className={cn(
                'rounded-full border border-sky-400/50 bg-sky-500/30 px-1 py-0.5 font-bold text-sky-100 backdrop-blur-sm',
                compact ? 'text-[8px] min-[1700px]:text-[9px]' : 'text-[10px]',
              )}
            >
              ◈ {char.shield}
            </span>
          )}
        </div>

        {targetable && hostile && (
          <>
            <span className="pointer-events-none absolute inset-0 z-20 rounded-lg ring-2 ring-inset ring-rose-400/80" />
            <span className="pointer-events-none absolute left-1/2 top-1.5 z-10 -translate-x-1/2">
              <span className="block h-1.5 w-1.5 animate-ping rounded-full bg-rose-400" />
            </span>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-1 bg-gradient-to-t from-abyss-950 via-abyss-950/80 to-transparent px-1.5 pb-1 pt-5">
          <span className={cn('min-w-0 truncate font-display font-bold text-white drop-shadow', compact ? 'text-[11px] min-[1700px]:text-xs' : 'text-sm')}>
            {data.name}
          </span>
          <span
            className={cn(
              'shrink-0 rounded border border-rose-400/30 bg-rose-500/20 px-1 py-px font-bold text-rose-100 backdrop-blur-sm',
              compact ? 'text-[9px] min-[1700px]:text-[10px]' : 'text-[11px]',
            )}
          >
            ⚔ {char.atk}
          </span>
        </div>

        <AnimatePresence>
          {floats.map((f) => (
            <motion.span
              key={f.id}
              initial={{ opacity: 0, y: 6, scale: 0.7 }}
              animate={{ opacity: 1, y: -22, scale: 1.15 }}
              exit={{ opacity: 0, y: -36 }}
              transition={{ duration: 0.85 }}
              className={cn(
                'pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-xs font-extrabold shadow-lg',
                f.type === 'damage'
                  ? 'bg-rose-600/90 text-white'
                  : f.type === 'heal'
                    ? 'bg-emerald-500/90 text-white'
                    : f.type === 'shield'
                      ? 'bg-sky-500/90 text-white'
                      : 'bg-arcane-500/90 text-white',
              )}
            >
              {f.type === 'damage' ? `-${f.amount}` : f.type === 'heal' ? `+${f.amount}` : f.type === 'shield' ? (f.amount >= 0 ? `◈+${f.amount}` : `◈${f.amount}`) : `+${f.amount}`}
            </motion.span>
          ))}
        </AnimatePresence>

        {dead && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-abyss-950/75">
            <span className="text-[10px] font-bold uppercase tracking-widest text-rose-300">Đã gục</span>
            {char.reviveIn > 0 && <span className="mt-0.5 text-[10px] text-slate-300">Hồi sinh: {char.reviveIn} lượt</span>}
          </div>
        )}
        {!dead && reserve && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-abyss-950/70">
            <span className="rounded border border-white/20 bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-300">
              Dự bị
            </span>
          </div>
        )}
      </div>

      {/* footer: HP and statuses stay below the illustration */}
      <div className={cn('mt-1 space-y-[3px]', !compact && 'mt-2 space-y-1')}>
        <div className="flex items-center gap-1.5">
          <div className="stat-bar h-1 flex-1">
            <motion.div
              className={cn('h-full rounded-full bg-gradient-to-r', dead ? 'from-slate-600 to-slate-500' : tone.bar)}
              animate={{ width: `${hpPct}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
          <span
            className={cn(
              'shrink-0 font-semibold leading-none',
              compact ? 'text-[9px] min-[1700px]:text-[10px]' : 'text-[11px]',
              dead ? 'text-slate-500' : 'text-slate-200',
            )}
          >
            {char.hp}/{char.maxHp}
          </span>
        </div>
        <div className={cn('flex items-center gap-1 overflow-hidden', compact ? 'h-[13px] flex-nowrap' : 'min-h-[14px] flex-wrap')}>
          {statuses.map((s) => (
            <span
              key={s.label}
              className={cn('whitespace-nowrap rounded bg-white/[0.07] px-1 font-semibold', compact ? 'text-[8px]' : 'text-[9px]', s.color)}
            >
              {s.label}
            </span>
          ))}
          {char.isMainCharacter && char.role !== 'main' && (
            <span
              title="Đã mở khóa Nhân vật chính vĩnh viễn"
              className={cn('whitespace-nowrap rounded bg-aurum-500/15 px-1 font-semibold text-aurum-300', compact ? 'text-[8px]' : 'text-[9px]')}
            >
              ★ NC
            </span>
          )}
          {char.permAtk + char.permHp > 0 && (
            <span className={cn('whitespace-nowrap rounded bg-aurum-500/10 px-1 font-semibold text-aurum-300', compact ? 'text-[8px]' : 'text-[9px]')}>
              +{char.permHp}/{char.permAtk}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
