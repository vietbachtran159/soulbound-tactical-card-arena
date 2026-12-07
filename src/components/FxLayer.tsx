import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';
import type { BattleState, CardData, CharacterData, CharacterInstance } from '../engine/types';
import { CardView } from './CardView';

interface Pt {
  x: number;
  y: number;
}

type FxKind = 'travel' | 'impact' | 'wave' | 'slash' | 'card' | 'banner' | 'soul' | 'revive' | 'buff';

interface FxItem {
  key: string;
  kind: FxKind;
  from?: Pt;
  to?: Pt;
  color: string;
  delay: number;
  duration: number;
  angle?: number;
  card?: CardData;
  owner?: CharacterData;
  glyph?: string;
  label?: string;
  sub?: string;
}

const EVENT_GAP = 150;
const CARD_GAP = 1050;
const MAX_FX = 36;

function distance(a: Pt, b: Pt) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function angleOf(a: Pt, b: Pt) {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

const BANNERS: Record<string, { glyph: string; label: string; color: string }> = {
  summon: { glyph: '龍', label: 'LONG GIÁNG THẾ', color: '#8fc7ff' },
  negate: { glyph: '⊘', label: 'VÔ HIỆU HÓA', color: '#e879f9' },
  upgrade: { glyph: '✦', label: 'NÂNG CẤP', color: '#f6e2a8' },
  revive: { glyph: '✚', label: 'HỒI SINH', color: '#7ef0b0' },
  combat: { glyph: '⚔', label: 'GIAO CHIẾN', color: '#ff9aa8' },
  swap: { glyph: '⇄', label: 'TRIỆU HỒI', color: '#c4a7ff' },
};

export function FxLayer({
  battle,
  stageRef,
  lowFx,
  animMode,
}: {
  battle: BattleState;
  stageRef: RefObject<HTMLDivElement>;
  lowFx: boolean;
  animMode: 'full' | 'reduced' | 'off';
}) {
  const [items, setItems] = useState<FxItem[]>([]);
  const lastRef = useRef(-1);
  const timers = useRef<number[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  useEffect(() => {
    const evts = battle.events;
    if (!evts.length) return;
    const latest = evts[evts.length - 1].id;
    if (lastRef.current < 0) {
      lastRef.current = latest;
      return;
    }
    const fresh = evts.filter((e) => e.id > lastRef.current);
    if (!fresh.length) return;
    lastRef.current = latest;

    const stage = stageRef.current;
    if (!stage) return;
    const box = stage.getBoundingClientRect();

    const rectOf = (el: Element | null): Pt | null => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    };
    const charEl = (uid?: string) => (uid ? stage.querySelector(`[data-char="${uid}"]`) : null);
    const charPos = (uid?: string) => rectOf(charEl(uid));
    const voidBox = rectOf(stage.querySelector('[data-void]'));
    const center = (): Pt => voidBox ?? { x: box.width / 2, y: box.height / 2 };

    const charOf = (uid?: string): CharacterInstance | undefined => {
      if (!uid) return undefined;
      return [...battle.p1.characters, ...battle.p2.characters].find((c) => c.uid === uid);
    };
    const dataOf = (uid?: string): CharacterData | undefined => {
      const c = charOf(uid);
      return c ? battle.data.characters.find((d) => d.id === c.charId) : undefined;
    };
    const colorOf = (uid?: string) => dataOf(uid)?.color ?? '#c7b3ff';

    const next: FxItem[] = [];
    let t = 0;
    let slashActive = false;
    let lastCardId: string | undefined;

    const push = (it: Omit<FxItem, 'key'>) => {
      next.push({ ...it, key: `fx_${battle.eventSeq}_${++seq.current}` });
    };

    for (const e of fresh) {
      const to = charPos(e.charUid);
      const from = charPos(e.sourceUid);

      if (e.type === 'card') {
        lastCardId = e.cardId;
        const card = e.cardId ? battle.data.cards.find((c) => c.id === e.cardId) : undefined;
        const owner = e.charUid ? dataOf(e.charUid) : undefined;
        if (card) push({ kind: 'card', card, owner, color: owner?.color ?? '#c7b3ff', delay: t, duration: 1050, from: center(), to: center() });
        t += CARD_GAP;
        continue;
      }

      if (e.type === 'damage' && to) {
        const meleeCard = lastCardId ? battle.data.cards.find((c) => c.id === lastCardId) : undefined;
        const melee = !slashActive && (!meleeCard || (meleeCard.tags.includes('attack') && meleeCard.targeting === 'enemy'));
        const reduced = animMode === 'reduced';
        const lunge = animMode !== 'off' && melee && !!from && distance(from, to) > 16;
        const collide = lunge ? (reduced ? 95 : 270) : 0;
        if (slashActive && from) {
          push({ kind: 'slash', from, to, color: '#ffd08a', delay: t, duration: 520, angle: angleOf(from, to) });
          if (!reduced) push({ kind: 'wave', to, color: '#ffd08a', delay: t + 120, duration: 700 });
        } else if (!lunge && from && !lowFx) {
          push({ kind: 'travel', from, to, color: colorOf(e.sourceUid), delay: t, duration: 340 });
        }
        push({ kind: 'impact', to, color: '#ff7a8a', delay: t + collide, duration: reduced || lowFx ? 320 : 520 });
        if (lunge && !reduced && !lowFx) {
          push({ kind: 'wave', to, color: '#ff7a8a', delay: t + collide + 40, duration: 700 });
        }
        slashActive = false;
        lastCardId = undefined;
        t += EVENT_GAP;
        continue;
      }

      if (e.type === 'heal' && to) {
        if (from && !lowFx) push({ kind: 'travel', from, to, color: '#7ef0b0', delay: t, duration: 520 });
        push({ kind: 'impact', to, color: '#7ef0b0', delay: t + (from && !lowFx ? 440 : 0), duration: 600 });
        t += EVENT_GAP;
        continue;
      }

      if (e.type === 'shield' && to) {
        const value = e.amount ?? 0;
        push({
          kind: 'impact',
          to,
          color: value < 0 ? '#d8f0ff' : '#7ec8ff',
          delay: t,
          duration: value < 0 ? 300 : 480,
          glyph: value < 0 ? '✧' : '◈',
        });
        t += 55;
        continue;
      }

      if (e.type === 'death' && to) {
        push({ kind: 'soul', to, color: '#a78bfa', delay: t, duration: 820 });
        t += EVENT_GAP;
        continue;
      }

      if (e.type === 'revive' && to) {
        const b = BANNERS.revive!;
        push({ kind: 'revive', to, color: b.color, delay: t, duration: 900 });
        push({ kind: 'banner', to, color: b.color, glyph: b.glyph, label: b.label, delay: t + 120, duration: 900 });
        t += EVENT_GAP;
        continue;
      }

      if (e.type === 'slash') {
        slashActive = true;
        const src = charPos(e.charUid);
        if (src) push({ kind: 'buff', to: src, color: '#ffb15c', delay: t, duration: 360 });
        t += 40;
        continue;
      }
      if (e.type === 'buff' && to && !lowFx) {
        push({ kind: 'buff', to, color: colorOf(e.charUid), delay: t, duration: 520 });
        t += 45;
        continue;
      }

      if (e.type === 'summon' || e.type === 'negate' || e.type === 'combat' || e.type === 'upgrade' || e.type === 'swap') {
        const b = BANNERS[e.type];
        if (b) {
          const at = e.type === 'negate' && to ? to : center();
          push({ kind: 'banner', to: at, color: b.color, glyph: b.glyph, label: b.label, delay: t, duration: e.type === 'summon' ? 950 : 760 });
          t += e.type === 'summon' ? 220 : 120;
        }
        continue;
      }

      if (e.type === 'info' && e.text === 'turn' && e.side) {
        const side = battle[e.side];
        push({
          kind: 'banner',
          to: center(),
          color: e.side === 'p1' ? '#8fe8ff' : '#ff9aa8',
          glyph: '◆',
          label: `LƯỢT · ${side.name.toUpperCase()}`,
          delay: t,
          duration: 820,
        });
        t += 200;
      }
    }

    if (!next.length) return;
    setItems((prev) => [...prev, ...next].slice(-MAX_FX));
    for (const it of next) {
      const timer = window.setTimeout(() => {
        setItems((prev) => prev.filter((p) => p.key !== it.key));
      }, it.delay + it.duration + 120);
      timers.current.push(timer);
    }
  }, [battle.events, battle, stageRef, lowFx, animMode]);

  return (
    <div data-fx-layer className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {items.map((it) => (
        <FxNode key={it.key} item={it} />
      ))}
    </div>
  );
}

function FxNode({ item }: { item: FxItem }) {
  const { kind, delay, duration, color } = item;

  if (kind === 'card' && item.card) {
    return (
      <div className="absolute left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2">
        <motion.div
          initial={{ opacity: 0, y: 90, scale: 0.35, rotate: -6 }}
          animate={{ opacity: [0, 1, 1, 0], y: [90, 0, -8, -22], scale: [0.35, 1.06, 1.02, 0.98], rotate: [-6, 0, 0, 0] }}
          transition={{ duration: duration / 1000, delay: delay / 1000, times: [0, 0.32, 0.72, 1], ease: 'easeOut' }}
          className="drop-shadow-[0_0_30px_rgba(154,123,255,0.65)]"
        >
          <CardView card={item.card} char={item.owner} size="sm" className="pointer-events-none" />
        </motion.div>
      </div>
    );
  }

  if (kind === 'travel' && item.from && item.to) {
    return (
      <motion.div
        className="absolute -ml-1.5 -mt-1.5"
        style={{ left: item.from.x, top: item.from.y }}
        initial={{ x: 0, y: 0, opacity: 0, scale: 0.6 }}
        animate={{ x: item.to.x - item.from.x, y: item.to.y - item.from.y, opacity: [0, 1, 1, 0.9], scale: [0.6, 1.1, 1, 1] }}
        transition={{ duration: duration / 1000, delay: delay / 1000, ease: 'easeInOut' }}
      >
        <span className="block h-3 w-3 rounded-full" style={{ background: color, boxShadow: `0 0 14px 3px ${color}` }} />
        <span className="absolute inset-0 -z-10 block h-3 w-3 rounded-full blur-md" style={{ background: color }} />
      </motion.div>
    );
  }

  if (kind === 'impact' && item.to) {
    return (
      <motion.div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: item.to.x, top: item.to.y }}
        initial={{ scale: 0.35, opacity: 0.95 }}
        animate={{ scale: [0.35, 1.55, 1.95], opacity: [0.95, 0.6, 0] }}
        transition={{ duration: duration / 1000, delay: delay / 1000, ease: 'easeOut' }}
      >
        <div
          className="relative flex h-14 w-14 items-center justify-center rounded-full border-2"
          style={{ borderColor: color, boxShadow: `0 0 24px ${color}aa, inset 0 0 18px ${color}55` }}
        >
          <span className="h-5 w-5 rounded-full blur-[1px]" style={{ background: `${color}88` }} />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 block h-1 w-1 rounded-full"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
            initial={{ x: 0, y: 0, opacity: 0 }}
            animate={{
              x: Math.cos((i / 6) * Math.PI * 2) * 34,
              y: Math.sin((i / 6) * Math.PI * 2) * 34,
              opacity: [0, 1, 0],
              scale: [0.8, 1, 0.5],
            }}
            transition={{ duration: (duration * 1.1) / 1000, delay: (delay + 40) / 1000, ease: 'easeOut' }}
          />
        ))}
        {item.glyph && (
          <span className="absolute inset-0 flex items-center justify-center text-lg font-bold" style={{ color, textShadow: `0 0 12px ${color}` }}>
            {item.glyph}
          </span>
        )}
      </motion.div>
    );
  }

  if (kind === 'wave' && item.to) {
    return (
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: item.to.x, top: item.to.y }}>
        {[0, 90].map((d, i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full border"
            style={{ borderColor: color, width: 96, height: 96, marginLeft: -48, marginTop: -48 }}
            initial={{ scale: 0.25, opacity: 0 }}
            animate={{ scale: [0.25, 1.5, 1.9], opacity: [0, 0.55, 0] }}
            transition={{ duration: (duration + d) / 1000, delay: (delay + d) / 1000, ease: 'easeOut' }}
          />
        ))}
      </div>
    );
  }

  if (kind === 'slash' && item.from && item.to) {
    const len = Math.min(170, Math.max(80, distance(item.from, item.to) * 0.8));
    return (
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: item.to.x, top: item.to.y, transform: `translate(-50%,-50%) rotate(${item.angle ?? 0}deg)` }}>
        {[0, 42].map((rot, i) => (
          <motion.div
            key={rot}
            className="absolute left-1/2 top-1/2 origin-left rounded-full"
            style={{
              width: len,
              height: 3,
              background: 'linear-gradient(90deg, transparent, #fff, #ffd08a, transparent)',
              boxShadow: '0 0 16px #ffb15c',
              transform: `translateY(-50%) rotate(${rot}deg)`,
              marginLeft: -len / 2,
            }}
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: [0, 1.1, 1], opacity: [0, 1, 0] }}
            transition={{ duration: duration / 1000, delay: (delay + i * 40) / 1000, ease: 'easeOut' }}
          />
        ))}
      </div>
    );
  }

  if (kind === 'banner' && item.to) {
    return (
      <motion.div
        className="absolute z-50 -translate-x-1/2 -translate-y-1/2 text-center"
        style={{ left: item.to.x, top: item.to.y }}
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.72, 1.06, 1, 1.12] }}
        transition={{ duration: duration / 1000, delay: delay / 1000, times: [0, 0.18, 0.72, 1] }}
      >
        <div className="font-display text-3xl font-bold sm:text-4xl" style={{ color, textShadow: `0 0 26px ${color}` }}>
          {item.glyph}
        </div>
        <p
          className="mt-0.5 whitespace-nowrap rounded-full border border-white/10 bg-abyss-950/85 px-2.5 py-0.5 font-display text-[9px] font-bold tracking-[0.22em] backdrop-blur"
          style={{ color }}
        >
          {item.label}
        </p>
      </motion.div>
    );
  }

  if ((kind === 'soul' || kind === 'revive' || kind === 'buff') && item.to) {
    const isSoul = kind === 'soul';
    const isRevive = kind === 'revive';
    const dots = isSoul ? 4 : isRevive ? 6 : 3;
    return (
      <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: item.to.x, top: item.to.y }}>
        {(isSoul || isRevive) && (
          <motion.div
            className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border"
            style={{ borderColor: color, boxShadow: `0 0 30px ${color}77` }}
            initial={{ scale: isSoul ? 1 : 0.4, opacity: 0.85 }}
            animate={{ scale: isSoul ? 1.7 : 2, opacity: 0 }}
            transition={{ duration: duration / 1000, delay: delay / 1000, ease: 'easeOut' }}
          />
        )}
        {Array.from({ length: dots }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 block h-1.5 w-1.5 rounded-full"
            style={{ background: color, boxShadow: `0 0 10px ${color}` }}
            initial={{ x: (i - (dots - 1) / 2) * 9, y: isRevive ? 28 : 8, opacity: 0 }}
            animate={{ y: isRevive ? -46 : isSoul ? -44 : -26, opacity: [0, 1, 0], scale: [0.6, 1.1, 0.8] }}
            transition={{ duration: duration / 1000, delay: (delay + i * 70) / 1000, ease: 'easeOut' }}
          />
        ))}
      </div>
    );
  }

  return null;
}
