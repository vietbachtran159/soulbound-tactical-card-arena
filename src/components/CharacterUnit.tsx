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
  dimmed?: boolean;
  compact?: boolean;
  hideHeader?: boolean;
}

interface Floater {
  id: number;
  amount: number;
  type: string;
}

export function CharacterUnit({
  char,
  data,
  events = [],
  onClick,
  selected,
  targetable,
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
  const isDan = char.charId === 'danheng';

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

  return (
    <motion.div
      layout
      animate={pulse ? { scale: [1, 1.025, 1] } : {}}
      transition={{ duration: 0.35 }}
      className={cn(
        'group relative w-full min-w-0 select-none rounded-xl border bg-abyss-900/70 transition-all duration-200',
        compact ? 'p-1' : 'p-2',
        char.role === 'main' ? 'border-aurum-400/50' : 'border-white/10',
        targetable && 'cursor-pointer hover:border-aurum-300/80 hover:shadow-gold',
        selected && 'ring-2 ring-aurum-300 shadow-gold scale-[1.02]',
        (dead || reserve) && 'opacity-55 grayscale',
        dimmed && 'opacity-40',
      )}
      onClick={onClick}
      style={!dead ? { boxShadow: compact ? undefined : `0 0 26px -14px ${data.color}` } : undefined}
    >
      {char.role === 'main' && (
        <div className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full border border-aurum-400/60 bg-abyss-950 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-aurum-300">
          ★ Chính
        </div>
      )}
      {!hideHeader && !compact && (
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className={cn('truncate text-[10px] font-semibold uppercase tracking-wider', char.side === 'p1' ? 'text-soul-300' : 'text-rose-300')}>
            {ROLE_SHORT[char.role]}
          </span>
          {char.inBattle && char.shield > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-sky-400/50 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
              ◈ {char.shield}
            </span>
          )}
        </div>
      )}

      <div className={cn('relative overflow-hidden rounded-lg', compact ? 'h-16' : 'h-24')}>
        <ArtPortrait
          src={data.art}
          name={data.name}
          color={data.color}
          accent={data.accent}
          emblem={charEmblem(data.id)}
          className="h-full w-full"
          imgClassName={char.side === 'p2' ? '' : ''}
        />
        {compact && (
          <div className="absolute inset-x-1 top-1 z-10 flex items-start justify-between gap-1">
            <span className={cn('rounded bg-black/55 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider backdrop-blur', char.side === 'p1' ? 'text-soul-200' : 'text-rose-200')}>
              {ROLE_SHORT[char.role]}
            </span>
            {char.inBattle && char.shield > 0 && (
              <span className="rounded-full border border-sky-400/50 bg-sky-500/25 px-1 py-0.5 text-[9px] font-bold text-sky-100 backdrop-blur">
                ◈ {char.shield}
              </span>
            )}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-1.5 pb-1">
          <span className="max-w-[70%] truncate font-display text-[11px] font-bold text-white drop-shadow">
            {data.name}
          </span>
          <span className="rounded bg-black/60 px-1 text-[10px] font-bold text-rose-300">⚔ {char.atk}</span>
        </div>

        <AnimatePresence>
          {floats.map((f) => (
            <motion.span
              key={f.id}
              initial={{ opacity: 0, y: 6, scale: 0.7 }}
              animate={{ opacity: 1, y: -20, scale: 1.1 }}
              exit={{ opacity: 0, y: -34 }}
              transition={{ duration: 0.85 }}
              className={cn(
                'pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-xs font-extrabold shadow-lg',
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

      <div className={cn('space-y-1', compact && 'mt-0.5 space-y-0.5')}>
        <div className="stat-bar">
          <motion.div
            className={cn('h-full rounded-full bg-gradient-to-r', dead ? 'from-slate-600 to-slate-500' : tone.bar)}
            animate={{ width: `${hpPct}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-semibold">
          <span className={dead ? 'text-slate-500' : 'text-slate-300'}>
            {char.hp}/{char.maxHp}
          </span>
          <div className="flex items-center gap-1">
            {char.permAtk + char.permHp > 0 && <span className="text-aurum-300">+{char.permHp}/{char.permAtk}</span>}
            {char.milkteaLinked && <span className="text-amber-300">🧋</span>}
          </div>
        </div>
        {(statuses.length > 0 || compact) && (
          <div className={cn('flex flex-wrap gap-1', compact && 'h-[14px] flex-nowrap overflow-hidden')}>
            {statuses.map((s) => (
              <span key={s.label} className={cn('rounded bg-white/[0.06] px-1 py-0.5 font-semibold', compact ? 'text-[8px]' : 'text-[9px]', s.color)}>
                {s.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
