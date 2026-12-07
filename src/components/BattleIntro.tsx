import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { BattleState, CardData, CardInstance, CharacterData, CharacterInstance } from '../engine/types';
import { ArtPortrait } from './ArtPortrait';
import { CardDrawSequence } from './CardDrawSequence';
import { Progress } from './ui';
import { charEmblem, cn } from '../lib/ui';

interface Props {
  battle: BattleState;
  cards: CardInstance[];
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  onDone: () => void;
}

type Stage = 'intro' | 'draw' | 'reveal';

export function BattleIntro({ battle, cards, cardOf, dataOf, onDone }: Props) {
  const [stage, setStage] = useState<Stage>('intro');
  const doneRef = useRef(false);
  const doneCb = useRef(onDone);
  doneCb.current = onDone;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    doneCb.current();
  };

  useEffect(() => {
    if (stage !== 'intro') return;
    const t = window.setTimeout(() => setStage(cards.length ? 'draw' : 'reveal'), 700);
    return () => window.clearTimeout(t);
  }, [stage, cards.length]);

  useEffect(() => {
    if (stage !== 'reveal') return;
    const t = window.setTimeout(finish, 2800);
    return () => window.clearTimeout(t);
  }, [stage]);

  if (stage === 'draw') {
    return (
      <CardDrawSequence
        cards={cards}
        cardOf={cardOf}
        dataOf={dataOf}
        sideName={battle.p1.name}
        position="bottom"
        onDone={() => setStage('reveal')}
        onSkip={finish}
      />
    );
  }

  if (stage === 'reveal') {
    const p1Main = battle.p1.characters.find((c) => c.role === 'main') ?? battle.p1.characters[0];
    const p2Main = battle.p2.characters.find((c) => c.role === 'main') ?? battle.p2.characters[0];
    return (
      <div className="fixed inset-0 z-[90] overflow-hidden" role="dialog" aria-label="Nhân vật chính xuất trận">
        <div className="absolute inset-0 bg-abyss-950/93 backdrop-blur-sm" />
        <div className="pointer-events-none absolute inset-0 bg-radial-arena opacity-80" />
        <div className="rune pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.12]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-abyss-950 to-transparent" />

        <div className="relative flex h-full flex-col items-center justify-center px-3 py-6 sm:px-6">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.34em] text-aurum-400">SOULBOUND · ARENA</p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-[0.18em] text-white sm:text-2xl">TRẬN ĐẤU BẮT ĐẦU</h2>
            <p className="mt-1 text-[10px] text-slate-500">{battle.p1.name} vs {battle.p2.name}</p>
          </motion.div>

          <div className="relative mt-4 grid w-full max-w-5xl grid-cols-2 items-stretch gap-3 sm:mt-6 sm:gap-6">
            {p1Main && (
              <RevealPanel
                char={p1Main}
                data={dataOf(p1Main.charId)}
                sideLabel="Người chơi"
                sideName={battle.p1.name}
                tone="soul"
                delay={0.12}
              />
            )}
            {p2Main && (
              <RevealPanel
                char={p2Main}
                data={dataOf(p2Main.charId)}
                sideLabel="Đối thủ"
                sideName={battle.p2.name}
                tone="rose"
                delay={0.42}
              />
            )}
            <motion.div
              initial={{ opacity: 0, scale: 0.3, rotate: -12 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ delay: 0.95, type: 'spring', stiffness: 220, damping: 16 }}
              className="pointer-events-none absolute left-1/2 top-[42%] z-20 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-aurum-300/60 bg-abyss-950/90 shadow-[0_0_50px_-4px_rgba(233,196,106,0.8)] sm:h-20 sm:w-20">
                <span className="absolute inset-1 rounded-full border border-aurum-400/20" />
                <span className="font-display text-lg font-extrabold tracking-wider text-aurum-200 sm:text-2xl">VS</span>
              </div>
            </motion.div>
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.25 }}
            className="mt-5 text-center text-[10px] leading-relaxed text-slate-500"
          >
            HP · ATK · kỹ năng được lấy trực tiếp từ nhân vật Chính hiện tại.
          </motion.p>
        </div>

        <button className="btn-ghost absolute bottom-4 left-1/2 -translate-x-1/2 !px-4 !py-1.5 text-[11px]" onClick={finish}>
          Bỏ qua mở đầu
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[88] overflow-hidden" role="dialog" aria-label="Mở đầu trận đấu">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.55 }}
        className="absolute inset-0 bg-gradient-to-b from-abyss-950 via-abyss-950/70 to-abyss-950"
      />
      <div className="pointer-events-none absolute inset-0 bg-radial-arena opacity-70" />
      <div className="rune pointer-events-none absolute left-1/2 top-1/2 h-[62vmin] w-[62vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.14]" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative flex h-full flex-col items-center justify-center px-4 text-center"
      >
        <p className="text-[9px] font-bold uppercase tracking-[0.36em] text-aurum-400">SOULBOUND · ARENA</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-[0.16em] text-white sm:text-3xl">ĐẤU TRƯỜNG ĐANG MỞ</h2>
        <p className="mt-2 text-xs text-slate-400">Xáo Deck · chia bài · triệu hồi nhân vật Chính</p>
        <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-3 text-left">
          {[battle.p1, battle.p2].map((st, i) => (
            <div key={st.side} className={cn('rounded-xl border bg-abyss-950/70 px-3 py-2', i === 0 ? 'border-soul-400/25' : 'border-rose-400/20')}>
              <p className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-500">{i === 0 ? 'Deck người chơi' : 'Deck đối thủ'}</p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <p className="truncate text-[11px] font-semibold text-slate-300">{st.name}</p>
                <p className="font-display text-lg font-bold text-white">{st.deck.length}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
      <button className="btn-ghost absolute bottom-4 left-1/2 -translate-x-1/2 !px-4 !py-1.5 text-[11px]" onClick={finish}>
        Bỏ qua mở đầu
      </button>
    </div>
  );
}

function RevealPanel({
  char,
  data,
  sideLabel,
  sideName,
  tone,
  delay,
}: {
  char: CharacterInstance;
  data: CharacterData;
  sideLabel: string;
  sideName: string;
  tone: 'soul' | 'rose';
  delay: number;
}) {
  const left = tone === 'soul';
  const hpPct = Math.max(0, Math.min(100, (char.hp / Math.max(1, char.maxHp)) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, x: left ? -70 : 70, rotateY: left ? 10 : -10 }}
      animate={{ opacity: 1, x: 0, rotateY: left ? 3 : -3 }}
      transition={{ delay, duration: 0.6, ease: 'easeOut' }}
      style={{ transformPerspective: 1100 }}
      className={cn(
        'relative overflow-hidden rounded-2xl border bg-abyss-900/85 p-2.5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:p-4',
        left ? 'border-soul-400/35' : 'border-rose-400/30',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn('rounded px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.22em]', left ? 'bg-soul-500/15 text-soul-300' : 'bg-rose-500/15 text-rose-200')}>
          {sideLabel}
        </span>
        <span className="rounded border border-aurum-400/40 bg-aurum-500/15 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.18em] text-aurum-200">MAIN</span>
      </div>

      <div className="relative mt-2 h-[clamp(118px,25vh,240px)] overflow-hidden rounded-xl border border-white/10">
        <ArtPortrait
          src={data.art}
          name={data.name}
          color={data.color}
          accent={data.accent}
          emblem={charEmblem(data.id)}
          className="h-full w-full"
          imgStyle={{ objectPosition: '50% 18%' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss-950 via-abyss-950/15 to-transparent" />
        {!char.alive && (
          <div className="absolute inset-0 flex items-center justify-center bg-abyss-950/70">
            <span className="rounded border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-200">Đã gục</span>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <motion.p
            initial={{ opacity: 0, x: left ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: delay + 0.2, duration: 0.4 }}
            className="truncate font-display text-base font-bold text-white sm:text-xl"
          >
            {data.name}
          </motion.p>
          <p className="truncate text-[9px] uppercase tracking-[0.18em] text-slate-500">{data.title}</p>
        </div>
        <span className={cn('shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold', left ? 'border-soul-400/30 bg-soul-500/10 text-soul-300' : 'border-rose-400/30 bg-rose-500/10 text-rose-200')}>
          ATK {char.atk}
        </span>
      </div>

      <div className="mt-2">
        <div className="flex items-center justify-between text-[9px] font-semibold text-slate-400">
          <span>HP</span>
          <span className="text-white">{char.hp} / {char.maxHp}</span>
        </div>
        <Progress
          value={hpPct}
          max={100}
          className="mt-1 h-1.5"
          barClass={left ? 'from-soul-500 to-arcane-400' : 'from-rose-600 to-orange-400'}
        />
      </div>

      <div className="mt-2 flex items-start gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: `${data.color}22`, color: data.color, boxShadow: `0 0 14px ${data.color}44` }}
        >
          {charEmblem(data.id)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold text-slate-200">{data.skillName}</p>
          <p className="line-clamp-2 text-[9px] leading-snug text-slate-500">{data.skillText}</p>
        </div>
      </div>

      <p className="mt-1.5 truncate text-right text-[8px] uppercase tracking-[0.16em] text-slate-600">{sideName}</p>
    </motion.div>
  );
}
