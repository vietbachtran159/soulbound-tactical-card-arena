import { useEffect, useRef } from 'react';
import type { BattleState } from '../engine/types';

export type AnimMode = 'full' | 'reduced' | 'off';

interface Props {
  battle: BattleState;
  stageRef: React.RefObject<HTMLDivElement>;
  mode: AnimMode;
  onBusyChange: (busy: boolean) => void;
}

// Lao va chạm: hằng số chỉnh nhanh (ms)
const EVENT_GAP = 150;
const ANTICIPATION_MS = 100;
const LUNGE_MS = 170;
const HITSTOP_MS = 60;
const RETURN_MS = 250;
const REDUCED_MS = 210;
const BUSY_BUFFER_MS = 60;

interface LungeOptions {
  src: HTMLElement;
  dst: HTMLElement;
  reduced: boolean;
}

function runLunge({ src, dst, reduced }: LungeOptions, register: (a: Animation) => void) {
  const a = src.getBoundingClientRect();
  const b = dst.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const dist = Math.hypot(dx, dy);
  if (dist < 16) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const halfSrc = (Math.abs(ux) * a.width + Math.abs(uy) * a.height) / 2;
  const halfDst = (Math.abs(ux) * b.width + Math.abs(uy) * b.height) / 2;
  const travel = Math.max(36, Math.min(dist * 0.9, dist - (halfSrc + halfDst) * 0.92));
  const tx = ux * travel;
  const ty = uy * travel;
  const back = Math.min(20, travel * 0.16);
  const willChange = src.style.willChange;
  src.style.willChange = 'transform';
  const release = () => {
    src.style.willChange = willChange;
  };

  if (reduced) {
    const anim = src.animate(
      [
        { transform: 'translate(0px, 0px)' },
        { transform: `translate(${tx}px, ${ty}px)`, offset: 0.55 },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: REDUCED_MS, easing: 'ease-in-out' },
    );
    register(anim);
    anim.finished
      .then(() => {
        release();
        anim.cancel();
      })
      .catch(release);
    return;
  }

  const antic = src.animate(
    [
      { transform: 'translate(0px, 0px)' },
      { transform: `translate(${-ux * back}px, ${-uy * back}px)` },
    ],
    { duration: ANTICIPATION_MS, easing: 'ease-out', fill: 'forwards' },
  );
  const lunge = src.animate(
    [
      { transform: `translate(${-ux * back}px, ${-uy * back}px)` },
      { transform: `translate(${tx}px, ${ty}px)` },
    ],
    { duration: LUNGE_MS, delay: ANTICIPATION_MS, easing: 'cubic-bezier(.55,.06,.85,.35)', fill: 'forwards' },
  );
  const backHome = src.animate(
    [
      { transform: `translate(${tx}px, ${ty}px)` },
      { transform: 'translate(0px, 0px)' },
    ],
    {
      duration: RETURN_MS,
      delay: ANTICIPATION_MS + LUNGE_MS + HITSTOP_MS,
      easing: 'cubic-bezier(.16,.84,.3,1)',
      fill: 'forwards',
    },
  );
  const shake = dst.animate(
    [
      { transform: 'translate(0px, 0px) rotate(0deg)' },
      { transform: `translate(${-ux * 4}px, ${-uy * 4}px) rotate(-0.5deg)` },
      { transform: `translate(${ux * 3}px, ${uy * 3}px) rotate(0.5deg)` },
      { transform: 'translate(0px, 0px) rotate(0deg)' },
    ],
    { duration: 200, delay: ANTICIPATION_MS + LUNGE_MS, easing: 'ease-out' },
  );
  [antic, lunge, backHome, shake].forEach(register);
  backHome.finished
    .then(() => {
      release();
      [antic, lunge, backHome, shake].forEach((a) => {
        try {
          a.cancel();
        } catch {
          /* ignore */
        }
      });
    })
    .catch(release);
}

export function CombatMotion({ battle, stageRef, mode, onBusyChange }: Props) {
  const lastRef = useRef(-1);
  const lastBattle = useRef<string | null>(null);
  const timers = useRef<number[]>([]);
  const animations = useRef<Animation[]>([]);
  const busyTimer = useRef<number | null>(null);
  const busyCb = useRef(onBusyChange);
  busyCb.current = onBusyChange;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      if (busyTimer.current) window.clearTimeout(busyTimer.current);
      timers.current = [];
      animations.current.forEach((a) => {
        try {
          a.cancel();
        } catch {
          /* ignore */
        }
      });
      animations.current = [];
      busyCb.current(false);
    };
  }, []);

  useEffect(() => {
    if (mode === 'off') return;
    const events = battle.events;
    if (!events.length) return;
    const latest = events[events.length - 1].id;
    if (lastBattle.current !== battle.id) {
      lastBattle.current = battle.id;
      lastRef.current = latest;
      return;
    }
    if (lastRef.current < 0) {
      lastRef.current = latest;
      return;
    }
    const fresh = events.filter((e) => e.id > lastRef.current);
    if (!fresh.length) return;
    lastRef.current = latest;

    const stage = stageRef.current;
    if (!stage) return;

    let t = 0;
    let lastCardId: string | undefined;
    let slashActive = false;

    for (const e of fresh) {
      if (e.type === 'card') {
        lastCardId = e.cardId;
        continue;
      }
      if (e.type === 'slash') {
        slashActive = true;
        continue;
      }
      if (e.type !== 'damage' || !e.charUid || !e.sourceUid) continue;
      const melee = !slashActive && (!lastCardId || (() => {
        const card = battle.data.cards.find((c) => c.id === lastCardId);
        return !!card && card.tags.includes('attack') && card.targeting === 'enemy';
      })());
      slashActive = false;
      if (!melee || e.sourceUid === e.charUid) {
        t += EVENT_GAP;
        continue;
      }
      const src = stage.querySelector<HTMLElement>(`[data-char="${e.sourceUid}"]`);
      const dst = stage.querySelector<HTMLElement>(`[data-char="${e.charUid}"]`);
      const srcMotion = src?.querySelector<HTMLElement>('[data-char-motion]');
      const dstMotion = dst?.querySelector<HTMLElement>('[data-char-motion]');
      if (!src || !dst || !srcMotion || !dstMotion) {
        t += EVENT_GAP;
        continue;
      }

      const delay = t;
      const reducedNow = modeRef.current === 'reduced';
      const total = reducedNow ? REDUCED_MS : ANTICIPATION_MS + LUNGE_MS + HITSTOP_MS + RETURN_MS;

      busyCb.current(true);
      if (busyTimer.current) window.clearTimeout(busyTimer.current);
      busyTimer.current = window.setTimeout(() => busyCb.current(false), delay + total + BUSY_BUFFER_MS);

      const timer = window.setTimeout(() => {
        if (!stage.isConnected || !srcMotion.isConnected || !dstMotion.isConnected) return;
        const prevSrcZ = src.style.zIndex;
        const prevSectionZ = (src.closest('[data-arena]') as HTMLElement | null)?.style.zIndex ?? '';
        src.style.zIndex = '45';
        const section = src.closest('[data-arena]') as HTMLElement | null;
        if (section) section.style.zIndex = '30';
        const cleanup = () => {
          src.style.zIndex = prevSrcZ;
          if (section) section.style.zIndex = prevSectionZ;
        };
        runLunge(
          { src: srcMotion, dst: dstMotion, reduced: reducedNow },
          (a) => animations.current.push(a),
        );
        const end = reducedNow ? REDUCED_MS : ANTICIPATION_MS + LUNGE_MS + HITSTOP_MS + RETURN_MS;
        window.setTimeout(() => {
          cleanup();
        }, end + 10);
      }, delay);
      timers.current.push(timer);
      t += EVENT_GAP;
    }
  }, [battle.events, battle.id, battle.data.cards, mode, stageRef]);

  return null;
}
