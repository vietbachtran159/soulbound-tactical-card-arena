import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { CardData, CardInstance, CharacterData } from '../engine/types';
import { CardView } from './CardView';
import { charEmblem, cn } from '../lib/ui';

type Phase = 'drawing' | 'revealing' | 'moving';

const CARD_W = 190;
const CARD_H = 272;

interface Props {
  cards: CardInstance[];
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  sideName: string;
  position: 'top' | 'bottom';
  onDone: () => void;
  onSkip: () => void;
}

function centerOf(el: Element | null): { x: number; y: number } | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function CardDrawSequence({ cards, cardOf, dataOf, sideName, position, onDone, onSkip }: Props) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('drawing');
  const [deckPos, setDeckPos] = useState<{ x: number; y: number } | null>(null);
  const [handPos, setHandPos] = useState<{ x: number; y: number } | null>(null);
  const cardsRef = useRef(cards);
  const doneRef = useRef(false);
  const doneCb = useRef(onDone);
  cardsRef.current = cards;
  doneCb.current = onDone;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    doneCb.current();
  };

  useEffect(() => {
    const measure = () => {
      const deck = document.querySelector(`[data-arena="${position}"] [data-pile="deck"]`);
      const hand = document.querySelector('[data-hand]');
      setDeckPos(
        centerOf(deck) ?? {
          x: window.innerWidth * (position === 'bottom' ? 0.82 : 0.18),
          y: window.innerHeight * (position === 'bottom' ? 0.72 : 0.22),
        },
      );
      const handBox = hand?.getBoundingClientRect();
      setHandPos(
        handBox
          ? { x: handBox.left + handBox.width / 2, y: handBox.top + Math.min(92, handBox.height / 2) }
          : { x: window.innerWidth / 2, y: window.innerHeight - 110 },
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [position]);

  useEffect(() => {
    if (index >= cardsRef.current.length) {
      finish();
      return;
    }
    setPhase('drawing');
    const t1 = window.setTimeout(() => setPhase('revealing'), 380);
    const t2 = window.setTimeout(() => setPhase('moving'), 380 + 900);
    const t3 = window.setTimeout(() => {
      if (index + 1 < cardsRef.current.length) {
        setPhase('drawing');
        setIndex(index + 1);
      } else {
        finish();
      }
    }, 380 + 900 + 430 + 90);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [index]);

  const current = cards[index];
  if (!current) return null;

  const card = cardOf(current.cardId);
  const owner = dataOf(current.charId);
  const center = { x: window.innerWidth / 2, y: window.innerHeight * 0.41 };
  const target = !deckPos || !handPos ? center : phase === 'moving' ? handPos : center;
  const scale = phase === 'drawing' ? 0.3 : phase === 'revealing' ? 1 : 0.3;
  const opacity = phase === 'moving' ? 0.45 : 1;
  const color = owner.color || '#9a7bff';

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden" role="dialog" aria-label="Hiệu ứng rút bài">
      <div className="absolute inset-0 bg-abyss-950/72 backdrop-blur-[3px]" />
      <div className="pointer-events-none absolute inset-0 bg-radial-arena opacity-80" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-abyss-950 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-1.5 pt-5 sm:pt-7">
        <p className="rounded-full border border-white/10 bg-abyss-950/80 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.28em] text-slate-300 backdrop-blur">
          Rút bài · {sideName}
        </p>
        <p className="font-display text-[11px] font-bold text-aurum-300">
          {Math.min(index + 1, cards.length)} / {cards.length}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <motion.div
          key={`glow-${index}`}
          initial={{ opacity: 0, scale: 0.55 }}
          animate={{ opacity: phase === 'drawing' ? 0.15 : [0.15, 0.7, 0.35], scale: phase === 'drawing' ? 0.6 : 1.15 }}
          transition={{ duration: 0.7 }}
          className="absolute h-[360px] w-[360px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${color}55, transparent 68%)` }}
        />
        <div className="absolute h-[300px] w-[300px] rounded-full border border-white/[0.06]" />
        <div className="absolute h-[430px] w-[430px] rounded-full border border-white/[0.035]" />
      </div>

      {deckPos && handPos && (
        <motion.div
          key={current.uid}
          className="pointer-events-none absolute left-0 top-0"
          style={{ width: CARD_W, height: CARD_H, perspective: 1100, transformStyle: 'preserve-3d' }}
          initial={{
            x: deckPos.x - CARD_W / 2,
            y: deckPos.y - CARD_H / 2,
            scale: 0.3,
            opacity: 0.7,
            rotateY: 0,
          }}
          animate={{
            x: target.x - CARD_W / 2,
            y: target.y - CARD_H / 2,
            scale,
            opacity,
            rotateY: phase === 'drawing' ? 0 : 180,
          }}
          transition={{
            duration: phase === 'drawing' ? 0.38 : phase === 'revealing' ? 0.52 : 0.42,
            ease: phase === 'moving' ? 'easeIn' : 'easeInOut',
          }}
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-xl border-2 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)]"
            style={{
              backfaceVisibility: 'hidden',
              borderColor: 'rgba(233,196,106,0.55)',
              background: 'linear-gradient(145deg,#191428,#0b0a14 55%,#201535)',
            }}
          >
            <div className="absolute inset-2 rounded-lg border border-aurum-400/20" />
            <div className="rune absolute inset-5 opacity-30" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <span className="font-display text-4xl font-extrabold tracking-[0.18em] text-aurum-300/90">SB</span>
              <span className="text-[8px] font-bold uppercase tracking-[0.34em] text-slate-500">Soulbound</span>
            </div>
            <div className="absolute inset-x-4 bottom-4 h-px bg-gradient-to-r from-transparent via-aurum-400/40 to-transparent" />
          </div>
          <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <CardView card={card} char={owner} size="lg" className="pointer-events-none !shadow-[0_0_45px_-6px_rgba(233,196,106,0.35)]" />
          </div>
        </motion.div>
      )}

      {phase !== 'drawing' && (
        <motion.div
          key={`info-${index}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-none absolute inset-x-0 flex justify-center"
          style={{ top: `calc(41% + ${CARD_H / 2 + 18}px)` }}
        >
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-abyss-950/85 px-3 py-1.5 backdrop-blur">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
              style={{ background: `${color}22`, color, boxShadow: `0 0 12px ${color}66` }}
            >
              {charEmblem(current.charId)}
            </span>
            <span className="text-[10px] font-semibold text-slate-300">{owner.name}</span>
            <span className="text-[9px] uppercase tracking-widest text-slate-500">vừa rút được</span>
          </div>
        </motion.div>
      )}

      <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 sm:bottom-6">
        <div className="flex items-center gap-1">
          {cards.map((c, i) => (
            <span
              key={c.uid}
              className={cn('h-1 rounded-full transition-all', i === index ? 'w-5 bg-aurum-300' : i < index ? 'w-2 bg-aurum-400/50' : 'w-2 bg-white/15')}
            />
          ))}
        </div>
        <button className="btn-ghost pointer-events-auto !px-3 !py-1.5 text-[11px]" onClick={onSkip}>
          Bỏ qua hiệu ứng
        </button>
      </div>
    </div>
  );
}
