import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { CardData, CardInstance, CharacterData } from '../engine/types';
import { CardView } from './CardView';

export interface DrawFlightItem {
  card: CardInstance;
  position: 'top' | 'bottom';
}

interface Props {
  items: DrawFlightItem[];
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  reduced: boolean;
  onDone: () => void;
}

// Rút bài: hằng số chỉnh nhanh (ms)
const DRAW_MS = 520;
const DRAW_STAGGER = 120;
const REDUCED_MS = 320;
const REDUCED_STAGGER = 60;
const CARD_W = 112;
const CARD_H = 160;

function centerOf(el: Element | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function DrawFlight({ items, cardOf, dataOf, reduced, onDone }: Props) {
  const [spots, setSpots] = useState<{ from: { x: number; y: number }; to: { x: number; y: number } }[]>([]);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useLayoutEffect(() => {
    const measure = () => {
      setSpots(
        items.map((it) => {
          const from = centerOf(document.querySelector(`[data-deck-stack="${it.position}"]`)) ?? {
            x: window.innerWidth - 60,
            y: window.innerHeight / 2,
          };
          const to =
            centerOf(
              it.position === 'bottom'
                ? document.querySelector(`[data-hand] [data-hand-card="${it.card.uid}"]`)
                : document.querySelector('[data-opponent-hand]'),
            ) ?? { x: window.innerWidth - 140, y: it.position === 'bottom' ? window.innerHeight - 90 : 90 };
          return { from, to };
        }),
      );
    };
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  useEffect(() => {
    const dur = reduced ? REDUCED_MS : DRAW_MS;
    const stagger = reduced ? REDUCED_STAGGER : DRAW_STAGGER;
    const total = (items.length - 1) * stagger + dur + 80;
    const t = window.setTimeout(() => doneRef.current(), total);
    return () => window.clearTimeout(t);
  }, [items.length, reduced]);

  if (!spots.length) return null;

  return (
    <div data-draw-flight className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {items.map((it, i) => {
        const spot = spots[i];
        if (!spot) return null;
        const dur = (reduced ? REDUCED_MS : DRAW_MS) / 1000;
        const delay = (i * (reduced ? REDUCED_STAGGER : DRAW_STAGGER)) / 1000;
        const faceUp = it.position === 'bottom';
        return (
          <motion.div
            key={it.card.uid}
            className="absolute left-0 top-0"
            style={{
              width: CARD_W,
              height: CARD_H,
              perspective: 1000,
              transformStyle: 'preserve-3d',
            }}
            initial={{
              x: spot.from.x - CARD_W / 2,
              y: spot.from.y - CARD_H / 2,
              scale: 0.55,
              opacity: 0.95,
              rotateY: 0,
            }}
            animate={{
              x: spot.to.x - CARD_W / 2,
              y: spot.to.y - CARD_H / 2,
              scale: 1,
              opacity: faceUp ? [0.95, 1, 1] : [0.95, 1, 1, 0],
              rotateY: faceUp ? 180 : 0,
            }}
            transition={{
              duration: dur,
              delay,
              times: faceUp ? [0, 0.5, 1] : [0, 0.2, 0.86, 1],
              ease: [0.22, 0.62, 0.3, 1],
            }}
          >
            <div
              className="absolute inset-0 overflow-hidden rounded-xl border-2 border-aurum-400/55 shadow-[0_18px_44px_-14px_rgba(0,0,0,0.95)]"
              style={{
                backfaceVisibility: 'hidden',
                background: 'linear-gradient(145deg,#191428,#0b0a14 55%,#201535)',
              }}
            >
              <div className="absolute inset-1.5 rounded-lg border border-aurum-400/20" />
              <div className="rune absolute inset-4 opacity-30" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <span className="font-display text-2xl font-extrabold tracking-[0.16em] text-aurum-300/90">SB</span>
                <span className="text-[7px] font-bold uppercase tracking-[0.3em] text-slate-500">Soulbound</span>
              </div>
              <div className="absolute inset-x-3 bottom-3 h-px bg-gradient-to-r from-transparent via-aurum-400/40 to-transparent" />
            </div>
            {faceUp && (
              <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                <CardView
                  card={cardOf(it.card.cardId)}
                  char={dataOf(it.card.charId)}
                  size="xs"
                  disableHover
                  className="pointer-events-none !shadow-[0_0_32px_-6px_rgba(233,196,106,0.4)]"
                />
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
