import { useEffect, useRef, useState } from 'react';
import type { CardData, CardInstance, CharacterData } from '../engine/types';
import { CardView } from './CardView';
import { cn } from '../lib/ui';

interface Props {
  hand: CardInstance[];
  hiddenUids: Set<string>;
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  handReason: (uid: string) => string | undefined;
  selectedCardUid?: string;
  startCard: (inst: CardInstance) => void;
}

// Tay bài: các hằng số chỉnh nhanh
export const HAND_CARD_W = 112;
const MIN_OVERLAP = 0.55;
const MAX_OVERLAP = 0.7;
const HOVER_SCALE = 1.6;
const HOVER_LIFT = 26;
const HOVER_MS = 170;

export function HandColumn({ hand, hiddenUids, cardOf, dataOf, handReason, selectedCardUid, startCard }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [tapped, setTapped] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerType = useRef<'mouse' | 'touch' | 'pen'>('mouse');

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = hand.length;
  const overlap =
    n <= 1
      ? 0
      : Math.min(MAX_OVERLAP, Math.max(MIN_OVERLAP, 1 - (width - HAND_CARD_W) / ((n - 1) * HAND_CARD_W)));
  const step = HAND_CARD_W * (1 - overlap);
  const pull = HAND_CARD_W - step;
  const activeUid = hovered ?? tapped;

  return (
    <div ref={rootRef} data-hand className="relative w-full select-none">
      <div className="mb-1 flex items-center justify-end gap-1.5">
        <span className="rounded-full border border-white/10 bg-abyss-950/70 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 backdrop-blur">
          Bài tay <span className="font-display text-[11px] text-white">{n}</span>
        </span>
      </div>

      {n === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.015] px-3 py-4 text-center text-[10px] text-slate-500">
          Không còn bài trên tay.
        </p>
      ) : (
        <div className="flex items-end justify-end" style={{ height: 160 }}>
          {hand.map((inst, i) => {
            const card = cardOf(inst.cardId);
            const owner = dataOf(inst.charId);
            const reason = handReason(inst.uid);
            const hidden = hiddenUids.has(inst.uid);
            const active = activeUid === inst.uid;
            return (
              <div
                key={inst.uid}
                data-hand-card={inst.uid}
                className={cn('shrink-0', hidden && 'invisible')}
                style={{
                  width: HAND_CARD_W,
                  marginLeft: i === 0 ? 0 : -pull,
                  zIndex: active ? 80 : i + 1,
                  transform: active ? `translateY(-${HOVER_LIFT}px) scale(${HOVER_SCALE})` : 'none',
                  transformOrigin: 'bottom center',
                  transition: `transform ${HOVER_MS}ms ease-out`,
                }}
                onMouseEnter={() => setHovered(inst.uid)}
                onMouseLeave={() => setHovered((h) => (h === inst.uid ? null : h))}
                onPointerDown={(e) => {
                  pointerType.current = e.pointerType === 'touch' || e.pointerType === 'pen' ? e.pointerType : 'mouse';
                }}
                onPointerCancel={() => setTapped(null)}
                onClickCapture={(e) => {
                  if (pointerType.current !== 'mouse' && tapped !== inst.uid) {
                    e.preventDefault();
                    e.stopPropagation();
                    setTapped(inst.uid);
                    return;
                  }
                  if (pointerType.current !== 'mouse') setTapped(null);
                }}
              >
                <CardView
                  card={card}
                  char={owner}
                  size="xs"
                  disableHover
                  disabled={!!reason}
                  reason={reason}
                  selected={selectedCardUid === inst.uid}
                  onClick={() => startCard(inst)}
                  className={cn('!shadow-[0_10px_24px_-12px_rgba(0,0,0,0.9)]', reason && '!opacity-100')}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
