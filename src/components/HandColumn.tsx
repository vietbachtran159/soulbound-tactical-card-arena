import { useRef, useState } from 'react';
import type { CardData, CardInstance, CharacterData } from '../engine/types';
import { CardView } from './CardView';
import { TAG_LABELS, cn } from '../lib/ui';

interface Props {
  hand: CardInstance[];
  hiddenUids: Set<string>;
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  handReason: (uid: string) => string | undefined;
  selectedCardUid?: string;
  startCard: (inst: CardInstance) => void;
}

export function HandColumn({ hand, hiddenUids, cardOf, dataOf, handReason, selectedCardUid, startCard }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const holdTimer = useRef<number | null>(null);
  const holdFired = useRef(false);

  const visible = hand.filter((c) => !hiddenUids.has(c.uid));
  const n = visible.length;
  const preview = visible.find((c) => c.uid === (hovered ?? held));

  const startHold = (uid: string) => {
    holdFired.current = false;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      holdFired.current = true;
      setHeld(uid);
    }, 400);
  };
  const endHold = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHeld(null);
  };

  return (
    <div data-hand className="relative flex min-h-0 w-full flex-col lg:flex-1">
      <div className="mb-1 flex items-center justify-between gap-2 px-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
          Bài trên tay <span className="text-white">{n}</span>
        </p>
        <p className="hidden text-[9px] text-slate-500 xl:block">Rê / giữ để xem</p>
      </div>

      {n === 0 ? (
        <p className="py-6 text-center text-[11px] text-slate-500">Không còn bài trên tay.</p>
      ) : (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:min-h-0 lg:flex-1 lg:flex-col lg:items-center lg:gap-0 lg:overflow-y-auto lg:overflow-x-hidden lg:pb-2 lg:pr-1">
          {visible.map((inst, i) => {
            const card = cardOf(inst.cardId);
            const owner = dataOf(inst.charId);
            const reason = handReason(inst.uid);
            const isPreview = preview?.uid === inst.uid;
            return (
              <div
                key={inst.uid}
                className={cn(
                  'relative shrink-0 transition-transform duration-200 ease-out lg:-mt-[96px] lg:first:mt-0',
                  isPreview ? 'lg:z-50 lg:scale-[1.06]' : 'lg:z-10',
                )}
                style={{ zIndex: isPreview ? 50 : i + 1 }}
                onMouseEnter={() => setHovered(inst.uid)}
                onMouseLeave={() => setHovered((h) => (h === inst.uid ? null : h))}
                onPointerDown={() => startHold(inst.uid)}
                onPointerUp={endHold}
                onPointerCancel={endHold}
                onPointerLeave={endHold}
                onContextMenu={(e) => e.preventDefault()}
                onClickCapture={(e) => {
                  if (holdFired.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    holdFired.current = false;
                    window.setTimeout(() => {
                      holdFired.current = false;
                    }, 0);
                  }
                }}
              >
                <CardView
                  card={card}
                  char={owner}
                  size="sm"
                  disabled={!!reason}
                  reason={reason}
                  selected={selectedCardUid === inst.uid}
                  onClick={() => startCard(inst)}
                  className={cn('shadow-[0_10px_24px_-12px_rgba(0,0,0,0.9)]', reason && '!opacity-100')}
                />
              </div>
            );
          })}
        </div>
      )}

      {preview && (
        <div className="pointer-events-none absolute bottom-4 right-[calc(100%+12px)] z-[60] hidden w-[226px] lg:block">
          <div className="rounded-2xl border border-arcane-400/30 bg-abyss-950/95 p-2 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl">
            <CardView card={cardOf(preview.cardId)} char={dataOf(preview.charId)} size="lg" className="!w-full" />
            <div className="mt-1.5 space-y-1 px-0.5">
              <div className="flex flex-wrap items-center gap-1">
                <span className="rounded bg-aurum-400/15 px-1.5 py-0.5 text-[9px] font-bold text-aurum-300">{cardOf(preview.cardId).cost} SP</span>
                {cardOf(preview.cardId).tags.map((t) => (
                  <span key={t} className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-slate-300">
                    {TAG_LABELS[t]}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-slate-400">
                Thuộc <span className="font-semibold text-slate-200">{dataOf(preview.charId).name}</span>
              </p>
              {handReason(preview.uid) ? (
                <p className="text-[10px] font-semibold text-rose-300">Không dùng được: {handReason(preview.uid)}</p>
              ) : (
                <p className="text-[10px] font-semibold text-emerald-300">Sẵn sàng sử dụng</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
