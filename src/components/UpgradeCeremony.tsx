import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { CharacterData, CharacterInstance } from '../engine/types';
import { ArtPortrait } from './ArtPortrait';
import { charEmblem, cn } from '../lib/ui';

interface Props {
  char: CharacterInstance;
  data: CharacterData;
  hpGain: number;
  atkGain: number;
  newSkill: boolean;
  skipAnim?: boolean;
  onDone: () => void;
}

const PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  return { x: Math.cos(a) * 110, y: Math.sin(a) * 82 + 40, d: 2.45 + (i % 4) * 0.08 };
});

export function UpgradeCeremony({ char, data, hpGain, atkGain, newSkill, skipAnim, onDone }: Props) {
  const doneRef = useRef(false);
  const doneCb = useRef(onDone);
  doneCb.current = onDone;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    doneCb.current();
  };

  useEffect(() => {
    if (skipAnim) {
      finish();
      return;
    }
    const t = window.setTimeout(finish, 3400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipAnim]);

  if (skipAnim) return null;

  return (
    <div className="fixed inset-0 z-[88] flex items-center justify-center overflow-hidden" role="dialog" aria-label="Nâng cấp nhân vật">
      <motion.div
        className="absolute inset-0 bg-abyss-950/85 backdrop-blur-[4px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45 }}
      />
      <motion.div
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.7] }}
        transition={{ duration: 2.6, times: [0, 0.4, 1] }}
        style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(198,108,248,0.35), transparent 58%)' }}
      />

      <div className="relative flex flex-col items-center" style={{ perspective: 1200 }}>
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
          style={{ background: 'radial-gradient(circle, rgba(198,108,248,0.5), transparent 68%)' }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0.85, 0.4], scale: [0.6, 1.15, 1] }}
          transition={{ duration: 2.4, delay: 0.3 }}
        />

        <motion.div
          className="relative"
          animate={{ x: [0, 0, 0, 0, -5, 5, -3, 3, 0] }}
          transition={{ duration: 0.6, delay: 2.35, ease: 'easeInOut' }}
        >
          <motion.div
            className="relative"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ opacity: 0, y: 30, scale: 0.82, rotateY: 0 }}
            animate={{
              opacity: 1,
              y: [30, -20, -20, -20, 8, 0],
              scale: [0.82, 1.02, 1.02, 1.02, 1.04, 1],
              rotateY: [0, 0, 180, 180, 180, 180],
            }}
            transition={{ duration: 3.1, times: [0, 0.12, 0.42, 0.55, 0.84, 1], ease: [0.22, 0.8, 0.3, 1] }}
          >
          {/* card back */}
          <div
            className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-aurum-400/50"
            style={{
              backfaceVisibility: 'hidden',
              background: 'linear-gradient(145deg,#1c1430,#0b0a14 55%,#241538)',
              width: 200,
              height: 272,
            }}
          >
            <div className="absolute inset-2 rounded-xl border border-aurum-400/25" />
            <div className="rune absolute inset-5 opacity-40" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <span className="font-display text-4xl font-extrabold tracking-[0.18em] text-aurum-300/90">SB</span>
              <span className="text-[8px] font-bold uppercase tracking-[0.34em] text-slate-500">Soulbound</span>
            </div>
          </div>

          {/* card front */}
          <div
            className="relative overflow-hidden rounded-2xl border-2 border-fuchsia-300/70 bg-abyss-950 shadow-[0_30px_80px_-18px_rgba(123,44,246,0.9)]"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', width: 200, height: 272 }}
          >
            <ArtPortrait
              src={data.art}
              name={data.name}
              color={data.color}
              accent={data.accent}
              emblem={charEmblem(data.id)}
              className="absolute inset-0 h-full w-full"
              imgStyle={{ objectPosition: '50% 12%' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-abyss-950 via-transparent to-abyss-950/30" />
            <div className="absolute inset-x-3 bottom-3">
              <p className="truncate font-display text-sm font-bold text-white">{data.name}</p>
              <p className="truncate text-[9px] text-slate-300">{data.title}</p>
              <div className="mt-1 flex items-center justify-between text-[11px] font-bold">
                <span className="text-sky-200">ATK {char.atk}</span>
                <span className="text-rose-200">HP {char.hp}/{char.maxHp}</span>
              </div>
            </div>

            <motion.div
              className="pointer-events-none absolute inset-0 rounded-2xl"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0, 1, 1] }}
              transition={{ duration: 2.4, times: [0, 0.5, 0.62, 1] }}
              style={{
                background:
                  'linear-gradient(165deg, #D7C8FA 0%, #FA75F8 35%, #C66CF8 65%, #7B2CF6 100%)',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
                padding: 5,
              }}
            />
          </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2"
          initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{ opacity: [0, 0, 1], scale: [0.4, 0.4, 1], rotate: [0, 0, 360] }}
          transition={{ duration: 2.2, times: [0, 0.62, 1] }}
        >
          <StarEight className="h-10 w-10 text-fuchsia-100 drop-shadow-[0_0_18px_rgba(250,117,248,1)]" />
        </motion.div>

        <motion.div
          className="pointer-events-none absolute top-[40%] flex gap-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: [0, 0, 1, 1], y: [10, 10, -6, -18] }}
          transition={{ duration: 2.3, times: [0, 0.6, 0.75, 1] }}
        >
          <span className="rounded-full border border-emerald-300/50 bg-emerald-500/20 px-2.5 py-1 font-display text-sm font-bold text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.5)]">
            +{hpGain} HP
          </span>
          <span className="rounded-full border border-sky-300/50 bg-sky-500/20 px-2.5 py-1 font-display text-sm font-bold text-sky-200 shadow-[0_0_18px_rgba(56,189,248,0.5)]">
            +{atkGain} ATK
          </span>
        </motion.div>

        <motion.div
          className="pointer-events-none absolute left-1/2 top-[62%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-fuchsia-300/70"
          initial={{ opacity: 0, scale: 0.2 }}
          animate={{ opacity: [0, 0, 0.8, 0], scale: [0.2, 0.2, 1.9, 2.4] }}
          transition={{ duration: 2.2, times: [0, 0.72, 0.82, 1] }}
        />

        {!skipAnim &&
          PARTICLES.map((p, i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute left-1/2 top-[45%] h-1.5 w-1.5 rounded-full bg-fuchsia-300 shadow-[0_0_10px_rgba(250,117,248,0.9)]"
              initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0, 1, 0], x: p.x, y: p.y, scale: [0.4, 0.4, 1, 0.2] }}
              transition={{ duration: 0.9, delay: p.d, times: [0, 0.5, 0.7, 1], ease: 'easeOut' }}
            />
          ))}

        <motion.p
          className="mt-6 font-display text-xs font-bold uppercase tracking-[0.32em] text-fuchsia-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 1] }}
          transition={{ duration: 2, times: [0, 0.55, 0.8] }}
        >
          Tư cách Nhân vật chính đã xác lập
        </motion.p>

        <motion.p
          className={cn(
            'mt-2 text-center text-[11px] font-semibold',
            newSkill ? 'text-emerald-200' : 'text-slate-300',
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 1] }}
          transition={{ duration: 2.1, times: [0, 0.6, 0.85] }}
        >
          {newSkill ? `Mở khóa kỹ năng chính: ${data.skillName}` : `Kỹ năng chính đã mở: ${data.skillName}`}
        </motion.p>

        <motion.button
          className="btn-ghost pointer-events-auto mt-4 !px-3 !py-1.5 text-[11px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          onClick={finish}
        >
          Bỏ qua hoạt ảnh
        </motion.button>
      </div>
    </div>
  );
}

function StarEight({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn(className)} fill="currentColor">
      <path d="M12 0l2.4 6.1 6.1-2.4-2.4 6.1 6.1 2.4-6.1 2.4 2.4 6.1-6.1-2.4L12 24l-2.4-6.1L3.5 20.3l2.4-6.1L-.2 11.8l6.1-2.4-2.4-6.1 6.1 2.4L12 0z" />
    </svg>
  );
}
