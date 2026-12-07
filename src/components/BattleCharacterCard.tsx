import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { BattleEvent, CharacterData, CharacterInstance } from '../engine/types';
import { ArtPortrait } from './ArtPortrait';
import { ROLE_SHORT, charEmblem, cn } from '../lib/ui';

interface Props {
  char: CharacterInstance;
  data: CharacterData;
  events?: BattleEvent[];
  onClick?: () => void;
  selected?: boolean;
  targetable?: boolean;
  hostile?: boolean;
  dimmed?: boolean;
  className?: string;
  ariaLabel?: string;
}

interface Floater {
  id: number;
  amount: number;
  type: string;
}

const FACE_POSITION = { objectPosition: '50% 12%' };

function StarEight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 0l2.4 6.1 6.1-2.4-2.4 6.1 6.1 2.4-6.1 2.4 2.4 6.1-6.1-2.4L12 24l-2.4-6.1L3.5 20.3l2.4-6.1L-.2 11.8l6.1-2.4-2.4-6.1 6.1 2.4L12 0z" />
    </svg>
  );
}

function SwordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 3.5L20 9l-8.6 8.6-3.4-3.4L16.6 5.6" />
      <path d="M16.6 5.6l1.8 1.8" />
      <path d="M7 12l5 5" />
      <path d="M4.6 14.4L2.5 21.5l7.1-2.1" />
    </svg>
  );
}

function DropIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 2.2c3.4 4.2 7 8.2 7 12.1A7 7 0 015 14.3c0-3.9 3.6-7.9 7-12.1z" />
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 2l8 3v6.4c0 4.7-3.2 8.3-8 10.6-4.8-2.3-8-5.9-8-10.6V5l8-3z" />
    </svg>
  );
}

export function BattleCharacterCard({
  char,
  data,
  events = [],
  onClick,
  selected,
  targetable,
  hostile,
  dimmed,
  className,
  ariaLabel,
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
      window.setTimeout(() => setFloats((f) => f.filter((x) => !ids.has(x.id))), 1300);
    }
    setPulse((p) => p + 1);
  }, [events, char.uid]);

  const dead = !char.alive;
  const reserve = !char.inBattle;
  const isMain = char.isMainCharacter;

  const hpPct = Math.max(0, Math.min(100, (char.hp / Math.max(1, char.maxHp)) * 100));
  const statStroke = { WebkitTextStroke: '2px #07030d', paintOrder: 'stroke fill' as const };

  const counters: { key: string; icon: string; value: number; title: string; tone: string }[] = [];
  if (char.humor > 0) counters.push({ key: 'humor', icon: '🎭', value: char.humor, title: 'Hài hước', tone: 'text-pink-200' });
  if (char.grace > 0) counters.push({ key: 'grace', icon: '✦', value: char.grace, title: 'Ân điển', tone: 'text-emerald-200' });
  if (char.milktea > 0) counters.push({ key: 'milktea', icon: '🧋', value: char.milktea, title: `Milktea (${char.slashThreshold})`, tone: 'text-amber-200' });
  if (char.slashCount > 0) counters.push({ key: 'slash', icon: '⚔', value: char.slashCount, title: 'Số lần Chém', tone: 'text-orange-200' });
  if (char.debuffs > 0) counters.push({ key: 'debuff', icon: '▼', value: char.debuffs, title: 'Suy yếu', tone: 'text-rose-200' });

  const stances: string[] = [];
  if (char.milkteaLinked) stances.push('Trà sữa');
  if (char.negateStance) stances.push('Negate');
  if (char.quickStance) stances.push('Quick');

  const interactive = !!onClick;

  return (
    <motion.div
      layout
      animate={pulse ? { scale: [1, 1.02, 1] } : {}}
      transition={{ duration: 0.4 }}
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={(e) => {
        if (!interactive) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick!();
        }
      }}
      aria-label={ariaLabel ?? `${data.name} · ${ROLE_SHORT[char.role]} · ATK ${char.atk} · HP ${char.hp}/${char.maxHp}`}
      className={cn(
        'group relative w-full min-w-0 select-none',
        interactive && 'cursor-pointer',
        dimmed && !targetable && 'opacity-40',
        selected && 'scale-[1.015]',
        className,
      )}
    >
      {isMain && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -top-[13px] left-1/2 z-30 -translate-x-1/2"
          animate={{ rotate: 360 }}
          transition={{ duration: 64, repeat: Infinity, ease: 'linear' }}
        >
          <StarEight className="h-6 w-6 text-fuchsia-200 drop-shadow-[0_0_10px_rgba(250,117,248,0.95)]" />
        </motion.div>
      )}

      <div
        className={cn(
          'relative rounded-2xl p-[2.5px] transition duration-200',
          isMain
            ? 'bg-[linear-gradient(165deg,#D7C8FA_0%,#FA75F8_35%,#C66CF8_65%,#7B2CF6_100%)] shadow-[0_0_30px_-8px_rgba(198,108,248,0.85)]'
            : 'bg-white/10',
          targetable && hostile && 'ring-2 ring-rose-400/80 shadow-[0_0_28px_-4px_rgba(251,113,133,0.9)]',
          targetable && !hostile && 'ring-2 ring-emerald-300/70 shadow-[0_0_24px_-6px_rgba(110,231,183,0.8)]',
          selected && 'ring-2 ring-aurum-300',
        )}
      >
        <div className="relative aspect-[3/4] [container-type:inline-size]">
          <div className="absolute inset-0 overflow-hidden rounded-[14px] bg-abyss-950">
          <ArtPortrait
            src={data.art}
            name={data.name}
            color={data.color}
            accent={data.accent}
            emblem={charEmblem(data.id)}
            className="absolute inset-0 h-full w-full"
            imgStyle={FACE_POSITION}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss-950 via-abyss-950/25 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-abyss-950/45 via-transparent to-transparent" />

          <div className="absolute inset-x-1.5 top-1.5 z-20 flex items-start justify-between gap-1">
            <span
              className={cn(
                'rounded border px-1 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] backdrop-blur-sm',
                char.side === 'p1'
                  ? 'border-soul-400/30 bg-abyss-950/75 text-soul-300'
                  : 'border-rose-400/30 bg-abyss-950/75 text-rose-300',
              )}
            >
              {ROLE_SHORT[char.role]}
            </span>

            {counters.length > 0 && (
              <div className="flex flex-col items-end gap-[3px]">
                {counters.slice(0, 5).map((c) => (
                  <span
                    key={c.key}
                    title={c.title}
                    className={cn(
                      'flex h-[18px] min-w-[22px] items-center justify-center gap-0.5 rounded-md border border-white/15 bg-abyss-950/85 px-1 font-display text-[10px] font-bold leading-none backdrop-blur-sm',
                      c.tone,
                    )}
                  >
                    <span className="text-[8px] leading-none opacity-90">{c.icon}</span>
                    {c.value}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-9 pb-1.5">
            {stances.length > 0 && (
              <div className="mb-1 flex flex-wrap gap-0.5">
                {stances.map((s) => (
                  <span key={s} className="rounded bg-white/10 px-1 py-px text-[7px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur-sm">
                    {s}
                  </span>
                ))}
              </div>
            )}
            <p className="truncate text-center font-display text-[11px] font-bold tracking-wide text-white drop-shadow min-[1700px]:text-xs">
              {data.name}
            </p>
            <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-white/15">
              <motion.div
                className={cn('h-full rounded-full bg-gradient-to-r', dead ? 'from-slate-600 to-slate-500' : char.side === 'p1' ? 'from-soul-500 to-arcane-400' : 'from-rose-500 to-aurum-400')}
                animate={{ width: `${hpPct}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>

          <AnimatePresence>
            {floats.map((f) => (
              <motion.span
                key={f.id}
                initial={{ opacity: 0, y: 8, scale: 0.7 }}
                animate={{ opacity: 1, y: -24, scale: 1.12 }}
                exit={{ opacity: 0, y: -38 }}
                transition={{ duration: 0.9 }}
                className={cn(
                  'pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-xs font-extrabold shadow-lg',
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
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-abyss-950/80">
              <span className="text-[10px] font-bold uppercase tracking-widest text-rose-300">Đã gục</span>
              {char.reviveIn > 0 && <span className="mt-0.5 text-[9px] text-slate-300">Hồi sinh: {char.reviveIn} lượt</span>}
            </div>
          )}
          {!dead && reserve && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-abyss-950/70">
              <span className="rounded border border-white/20 bg-black/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-slate-300">Dự bị</span>
            </div>
          )}

          {targetable && hostile && (
            <div className="pointer-events-none absolute left-1/2 top-1 z-30 -translate-x-1/2 rounded-full border border-rose-400/70 bg-rose-950/95 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.14em] text-rose-200">
              Mục tiêu
            </div>
          )}
          </div>

          <div
            className="absolute z-30 flex items-center justify-center rounded-xl border border-sky-300/60 bg-abyss-950/95 shadow-[0_3px_12px_rgba(0,0,0,0.8)] backdrop-blur-sm"
            style={{ width: '13cqw', height: '13cqw', left: '-3.5%', bottom: '-3.5%' }}
            title={`ATK ${char.atk} (gốc ${char.baseAtk})`}
          >
            <SwordIcon className="absolute h-[70%] w-[70%] text-sky-300/90" />
            <span className="relative mt-[2%] font-display text-[7cqw] font-extrabold leading-none text-white" style={statStroke}>
              {char.atk}
            </span>
          </div>

          <div className="absolute z-30 flex flex-col items-center gap-[1cqw]" style={{ right: '-3.5%', bottom: '-3.5%' }}>
            {char.inBattle && char.shield > 0 && (
              <div
                className="relative flex items-center justify-center rounded-full border border-emerald-300/60 bg-abyss-950/95 shadow-[0_0_12px_rgba(74,222,128,0.5)]"
                style={{ width: '9.5cqw', height: '9.5cqw' }}
                title={`Shield ${char.shield}`}
              >
                <ShieldIcon className="absolute h-[74%] w-[74%] text-emerald-400/90" />
                <span className="relative font-display text-[4.6cqw] font-extrabold leading-none text-white" style={statStroke}>
                  {char.shield}
                </span>
              </div>
            )}
            <div
              className="relative flex items-center justify-center"
              style={{ width: '13cqw', height: '16cqw' }}
              title={`HP ${char.hp}/${char.maxHp} (gốc ${char.baseHp})`}
            >
              <DropIcon className="absolute h-full w-full text-rose-500 drop-shadow-[0_3px_10px_rgba(244,63,94,0.65)]" />
              <span className="relative mt-[8%] font-display text-[6.4cqw] font-extrabold leading-none text-white" style={statStroke}>
                {char.hp}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
