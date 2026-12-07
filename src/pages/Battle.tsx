import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBattleStore } from '../store/battleStore';
import { CardView } from '../components/CardView';
import { ArtPortrait } from '../components/ArtPortrait';
import { BattleCharacterCard } from '../components/BattleCharacterCard';
import { HandColumn } from '../components/HandColumn';
import { FxLayer } from '../components/FxLayer';
import { BattleIntro } from '../components/BattleIntro';
import { CardDrawSequence } from '../components/CardDrawSequence';
import { UpgradeCeremony } from '../components/UpgradeCeremony';
import { BattleToast, Modal, Progress } from '../components/ui';
import { canPlayCard, canSeraphineRevive, otherSide, validTargetUids } from '../engine/battle';
import type { BattleEvent, BattleState, CardInstance, CharacterData, CharacterInstance, LogEntry, Role, Side, SideState } from '../engine/types';
import { DIFFICULTY_LABELS, MODE_LABELS, charEmblem, cn, formatDuration } from '../lib/ui';

interface PickState {
  cardUid: string;
  cardId: string;
  name: string;
  kind: 'ally' | 'enemy' | 'twoAllies' | 'deadAlly';
  valid: string[];
  chosen: string[];
}

interface CeremonyState {
  side: Side;
  uid: string;
  hpGain: number;
  atkGain: number;
  newSkill: boolean;
}

export function Battle() {
  const battle = useBattleStore((s) => s.battle);
  const playCard = useBattleStore((s) => s.playCard);
  const selectAttacker = useBattleStore((s) => s.selectAttacker);
  const chooseDefender = useBattleStore((s) => s.chooseDefender);
  const endTurn = useBattleStore((s) => s.endTurn);
  const upgrade = useBattleStore((s) => s.upgrade);
  const skipUpgrade = useBattleStore((s) => s.skipUpgrade);
  const swap = useBattleStore((s) => s.swap);
  const seraphineRevive = useBattleStore((s) => s.seraphineRevive);
  const giveUp = useBattleStore((s) => s.giveUp);
  const clearBattle = useBattleStore((s) => s.clearBattle);
  const navigate = useNavigate();

  const [pick, setPick] = useState<PickState | null>(null);
  const [attackMode, setAttackMode] = useState(false);
  const [reviveMode, setReviveMode] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [graveSide, setGraveSide] = useState<Side | null>(null);
  const [ceremony, setCeremony] = useState<CeremonyState | null>(null);
  const [upgradeHover, setUpgradeHover] = useState<string | null>(null);
  const [lowFx, setLowFx] = useState(() => {
    try {
      return localStorage.getItem('sb-lowfx') === '1';
    } catch {
      return false;
    }
  });
  const [skipAnim, setSkipAnim] = useState(() => {
    try {
      return localStorage.getItem('sb-skipanim') === '1';
    } catch {
      return false;
    }
  });
  const [introDoneFor, setIntroDoneFor] = useState<string | null>(null);
  const [drawQueue, setDrawQueue] = useState<CardInstance[]>([]);
  const seenEvents = useRef(-1);
  const stageRef = useRef<HTMLDivElement>(null);

  const battleId = battle?.id;
  const focusSide: Side = battle ? (battle.p2.isAI ? 'p1' : battle.turn) : 'p1';
  const introDone = !!battle && (skipAnim || introDoneFor === battle.id);
  const initialCards = useMemo(() => (battle ? battle.p1.hand.slice() : []), [battleId]);
  const hiddenUids = useMemo(() => {
    const hidden = new Set<string>();
    if (!battle) return hidden;
    if (!introDone) battle.p1.hand.forEach((c) => hidden.add(c.uid));
    drawQueue.forEach((c) => hidden.add(c.uid));
    return hidden;
  }, [battle, introDone, drawQueue]);

  useEffect(() => {
    seenEvents.current = battle?.eventSeq ?? 0;
    setDrawQueue([]);
    setCeremony(null);
  }, [battleId]);

  useEffect(() => {
    if (!battle) return;
    const latest = battle.eventSeq;
    if (seenEvents.current < 0) {
      seenEvents.current = latest;
      return;
    }
    const fresh = battle.events.filter((e) => e.id > seenEvents.current);
    if (!fresh.length) return;
    seenEvents.current = latest;
    if (!introDone || skipAnim) return;
    const cards = fresh
      .filter((e) => e.type === 'draw' && e.side === focusSide && e.cards?.length)
      .flatMap((e) => e.cards ?? []);
    if (!cards.length) return;
    setDrawQueue((prev) => {
      const seen = new Set(prev.map((c) => c.uid));
      const add = cards.filter((c) => !seen.has(c.uid));
      return add.length ? [...prev, ...add] : prev;
    });
  }, [battle?.events, battle?.eventSeq, battle?.id, focusSide, introDone, skipAnim]);

  useEffect(() => {
    if (!battle?.winner) return;
    setIntroDoneFor(battle.id);
    setDrawQueue([]);
    setCeremony(null);
  }, [battle?.winner, battle?.id]);

  const toggleAnim = () => {
    const next = !skipAnim;
    setSkipAnim(next);
    try {
      localStorage.setItem('sb-skipanim', next ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (next && battle) {
      setIntroDoneFor(battle.id);
      setDrawQueue([]);
      setCeremony(null);
    }
  };

  const toggleFx = () => {
    setLowFx((v) => {
      const next = !v;
      try {
        localStorage.setItem('sb-lowfx', next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    if (!battle) navigate('/modes', { replace: true });
  }, [battle, navigate]);

  const activeTurn = battle?.turn;
  useEffect(() => {
    setPick(null);
    setAttackMode(false);
    setReviveMode(false);
    setSwapOpen(false);
    setUpgradeHover(null);
  }, [battleId, activeTurn]);

  if (!battle) return null;

  const p2 = battle.p2;
  const hotseat = !p2.isAI;
  const bottomSide: Side = hotseat ? battle.turn : 'p1';
  const topSide = otherSide(bottomSide);
  const me = battle[bottomSide];
  const foe = battle[topSide];
  const isMyTurn = battle.turn === bottomSide;
  const pending = battle.pending;
  const defenderSide = pending?.kind === 'defender' ? otherSide(pending.attackerSide) : null;
  const defenderValid = pending?.kind === 'defender' ? pending.validUids : [];
  const dataOf = (charId: string) => battle.data.characters.find((c) => c.id === charId)!;
  const cardOf = (cardId: string) => battle.data.cards.find((c) => c.id === cardId)!;
  const hand = me.hand;
  const animating = !introDone || drawQueue.length > 0 || !!ceremony;

  const avatarOf = (st: SideState) => {
    const c = st.characters.find((x) => x.role === 'main') ?? st.characters[0];
    return c ? { char: c, data: dataOf(c.charId) } : undefined;
  };
  const meAvatar = avatarOf(me);
  const foeAvatar = avatarOf(foe);
  const selecting = !!pick || attackMode || reviveMode || !!defenderSide;

  const reviveCheck = canSeraphineRevive(battle, bottomSide);

  const handReason = (uid: string): string | undefined => {
    if (animating) return 'Đang hoạt ảnh';
    if (battle.winner) return 'Trận đã kết thúc';
    if (!isMyTurn) return 'Chưa đến lượt của bạn';
    if (pending) return 'Đang chờ hành động khác';
    const r = canPlayCard(battle, bottomSide, uid);
    return r.ok ? undefined : r.reason;
  };

  const startCard = (inst: CardInstance) => {
    if (animating || !isMyTurn || pending || battle.winner) return;
    if (pick) return;
    const card = cardOf(inst.cardId);
    const check = canPlayCard(battle, bottomSide, inst.uid);
    if (!check.ok) {
      playCard(inst.uid, []);
      return;
    }
    if (card.targeting === 'none') {
      playCard(inst.uid, []);
      return;
    }
    const valid = validTargetUids(battle, bottomSide, card);
    setPick({
      cardUid: inst.uid,
      cardId: card.id,
      name: card.name,
      kind: card.targeting,
      valid,
      chosen: [],
    });
    setAttackMode(false);
    setReviveMode(false);
  };

  const onCharClick = (c: CharacterInstance) => {
    if (animating) return;
    if (defenderSide && c.side === defenderSide && defenderValid.includes(c.uid)) {
      chooseDefender(c.uid);
      return;
    }
    if (!isMyTurn || pending || battle.winner) return;

    if (reviveMode) {
      if (c.side === bottomSide && !c.alive && c.inBattle) {
        seraphineRevive(c.uid);
        setReviveMode(false);
      }
      return;
    }
    if (attackMode) {
      if (c.side === bottomSide && c.alive && c.inBattle) {
        selectAttacker(c.uid);
        setAttackMode(false);
      }
      return;
    }
    if (pick && pick.valid.includes(c.uid)) {
      if (pick.kind === 'twoAllies') {
        const chosen = pick.chosen.includes(c.uid)
          ? pick.chosen.filter((u) => u !== c.uid)
          : [...pick.chosen, c.uid];
        if (chosen.length >= 2) {
          playCard(pick.cardUid, chosen.slice(0, 2));
          setPick(null);
        } else {
          setPick({ ...pick, chosen });
        }
      } else {
        playCard(pick.cardUid, [c.uid]);
        setPick(null);
      }
    }
  };

  const targetableUids = new Set<string>([
    ...defenderValid,
    ...(pick ? pick.valid : []),
  ]);

  const canTarget = (c: CharacterInstance) => {
    if (targetableUids.has(c.uid)) return true;
    if (attackMode && c.side === bottomSide && c.alive && c.inBattle) return true;
    if (reviveMode && c.side === bottomSide && !c.alive && c.inBattle) return true;
    return false;
  };

  const reserve = me.characters.find((c) => c.role === 'reserve');
  const mainChar = me.characters.find((c) => c.role === 'main');
  const swapCost = battle.rules.swapCost;
  const reserveDeckSize = reserve ? Object.values(reserve.cardQty).reduce((s, n) => s + n, 0) : 0;
  const upgradeCandidates = me.characters.filter((c) => c.alive && c.inBattle);
  const eligibleUpgrades = upgradeCandidates.filter((c) => !c.upgraded);

  const handleUpgrade = (uid: string) => {
    if (animating || battle.phase !== 'upgrade') return;
    const side = bottomSide;
    const before = battle[side].characters.find((c) => c.uid === uid);
    if (!before || before.upgraded) return;
    upgrade(uid);
    const nb = useBattleStore.getState().battle;
    if (!nb || nb === battle) return;
    const after = nb[side].characters.find((c) => c.uid === uid);
    if (!after?.upgraded) return;
    setUpgradeHover(null);
    if (!nb.winner && !skipAnim) {
      setCeremony({
        side,
        uid,
        hpGain: nb.rules.upgradeHp,
        atkGain: nb.rules.upgradeAtk,
        newSkill: !before.mainSkillUnlocked,
      });
    }
  };

  const statusLine = (() => {
    if (battle.winner) return 'Trận đấu đã kết thúc';
    if (ceremony) return 'Nhân vật chính thức thăng cấp…';
    if (animating) return 'Đang lật bài…';
    if (pending?.kind === 'defender' && defenderSide) return `${battle[defenderSide].name}: chọn nhân vật phòng thủ!`;
    if (battle.phase === 'upgrade') return `${me.name} nhận điểm nâng cấp — chọn nhân vật!`;
    if (pick) return `Chọn mục tiêu cho ${pick.name}${pick.kind === 'twoAllies' ? ` (${pick.chosen.length}/2)` : ''}`;
    if (attackMode) return 'Chọn nhân vật tấn công';
    if (reviveMode) return 'Chọn đồng minh đã gục để hồi sinh';
    if (isMyTurn) return me.attackUsed ? `${me.name}: đã tấn công` : `Lượt của ${me.name}`;
    return 'Đối thủ đang suy nghĩ...';
  })();

  const cancelSelection = () => {
    setPick(null);
    setAttackMode(false);
    setReviveMode(false);
  };

  const ceremonyChar = ceremony ? battle[ceremony.side].characters.find((c) => c.uid === ceremony.uid) : undefined;
  const ceremonyData = ceremonyChar ? dataOf(ceremonyChar.charId) : undefined;
  const upgradeHoverChar = upgradeHover ? upgradeCandidates.find((c) => c.uid === upgradeHover) : undefined;
  const hoveredSkillData = upgradeHoverChar ? dataOf(upgradeHoverChar.charId) : undefined;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-abyss-950 text-slate-200 lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-radial-arena opacity-70" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(154,123,255,0.12),transparent_55%)]" />
      <BattleToast />

      <div className="relative mx-auto flex w-full max-w-[1920px] flex-1 flex-col px-2 pb-2 pt-1 sm:px-3 lg:min-h-0">
        {/* top bar */}
        <div className="mb-0.5 flex flex-wrap items-center gap-2">
          <button
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:text-white"
            onClick={() => setLeaveOpen(true)}
          >
            ← Rời trận
          </button>
          <span className="chip">{MODE_LABELS[battle.mode]}</span>
          {battle.p2.isAI ? (
            <span className="chip text-aurum-300">AI · {DIFFICULTY_LABELS[battle.difficulty]}</span>
          ) : (
            <span className="chip text-emerald-300">2 người · chuyền máy</span>
          )}
          <span className="ml-auto hidden text-[10px] uppercase tracking-[0.25em] text-slate-500 sm:block">SOULBOUND · ARENA</span>
          <button
            className={cn(
              'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition',
              lowFx
                ? 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                : 'border-arcane-400/30 bg-arcane-500/10 text-arcane-200 hover:bg-arcane-500/20',
            )}
            onClick={toggleFx}
            title="Bật/tắt hiệu ứng kỹ năng nặng (dành cho máy yếu)"
          >
            ✦ FX · {lowFx ? 'Thấp' : 'Cao'}
          </button>
          <button
            className={cn(
              'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition',
              skipAnim
                ? 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                : 'border-aurum-400/30 bg-aurum-500/10 text-aurum-200 hover:bg-aurum-500/20',
            )}
            onClick={toggleAnim}
            title="Bật/tắt hoạt ảnh mở đầu trận, rút bài và nâng cấp"
          >
            ◇ Anim · {skipAnim ? 'Tắt' : 'Bật'}
          </button>
          <button
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
            onClick={() => setLogOpen(true)}
          >
            Nhật ký
          </button>
          <button className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20" onClick={() => giveUp()}>
            Bỏ cuộc
          </button>
        </div>

        {/* command bar — kept outside the center void */}
        <div className="relative z-10 mb-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-white/[0.08] bg-abyss-900/75 px-2.5 py-0.5 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            <span className={cn('h-2 w-2 shrink-0 rounded-full', isMyTurn ? 'animate-pulse bg-emerald-400' : 'animate-pulse bg-rose-400')} />
            <p className="text-center text-xs font-semibold text-slate-200">{statusLine}</p>
            <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">Hiệp {battle.round}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {pending?.kind === 'defender' ? (
              <span className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-200">
                Chọn phòng thủ trên sân
              </span>
            ) : (
              <>
                <button
                  className="btn-ghost !px-2 !py-1 text-[11px]"
                  disabled={animating || !isMyTurn || !!pending || battle.winner !== null || reviveCheck.ok === false}
                  title={reviveCheck.ok ? 'Hồi sinh đồng minh bằng Ân điển' : reviveCheck.reason}
                  onClick={() => {
                    setReviveMode(true);
                    setPick(null);
                    setAttackMode(false);
                  }}
                >
                  ✚ Hồi sinh
                </button>
                <button
                  className="btn-ghost !px-2 !py-1 text-[11px]"
                  disabled={animating || !isMyTurn || !!pending || !!battle.winner}
                  onClick={() => {
                    setSwapOpen(true);
                    setPick(null);
                    setAttackMode(false);
                  }}
                >
                  ⇄ Thay ({swapCost} SP)
                </button>
                <button
                  className={cn('btn-primary !px-2.5 !py-1 text-[11px]', attackMode && 'ring-2 ring-aurum-300')}
                  disabled={animating || !isMyTurn || !!pending || !!battle.winner || me.attackUsed || battle.phase === 'upgrade'}
                  onClick={() => {
                    setAttackMode(true);
                    setPick(null);
                    setReviveMode(false);
                  }}
                >
                  ⚔ Tấn công
                </button>
                <button
                  className="btn-gold !px-2.5 !py-1 text-[11px]"
                  disabled={animating || !isMyTurn || !!pending || !!battle.winner || battle.phase === 'upgrade'}
                  onClick={() => endTurn()}
                >
                  Kết thúc lượt →
                </button>
              </>
            )}
            {isMyTurn && !battle.winner && (pick || attackMode || reviveMode) && (
              <button
                className="rounded-md border border-white/15 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white"
                onClick={cancelSelection}
              >
                Hủy
              </button>
            )}
          </div>
        </div>

        <main className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={stageRef}
            data-stage
            className="relative grid flex-1 grid-cols-1 gap-2 lg:min-h-0 lg:grid-cols-[232px_minmax(0,1fr)_276px] xl:grid-cols-[248px_minmax(0,1fr)_296px]"
          >
            {/* left zone — opponent */}
            <aside className="order-3 flex min-h-0 flex-col gap-2 lg:order-1 lg:overflow-y-auto lg:pr-0.5">
              {foeAvatar && (
                <SideDock
                  key={`${battle.id}-${foe.side}`}
                  st={foe}
                  battle={battle}
                  data={foeAvatar.data}
                  char={foeAvatar.char}
                  align="left"
                />
              )}
              <OpponentHand st={foe} />
              <div className="flex items-center justify-between gap-2 px-1">
                <Pile
                  icon="⚰"
                  label="Mộ"
                  count={foe.graveyard.length}
                  tone="border-rose-500/25"
                  onClick={() => setGraveSide(foe.side)}
                />
                <p className="text-right text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Deck <span className="font-display text-xs font-bold text-white">{foe.deck.length}</span>
                  <span className="mx-2 text-white/10">|</span>
                  Tay <span className="font-display text-xs font-bold text-white">{foe.hand.length}</span>
                </p>
              </div>
            </aside>

            {/* center zone — battlefield */}
            <div className="order-1 flex min-h-0 flex-col justify-center gap-1 lg:order-2">
              <div className="mb-1 flex items-center gap-1.5 lg:hidden" data-mobile-hp>
                <div className="panel flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1">
                  <span className="shrink-0 text-[9px] font-bold text-rose-300">Đ</span>
                  <span className="min-w-0 truncate text-[10px] font-semibold text-white">{foe.name}</span>
                  <Progress
                    value={Math.max(0, Math.min(100, (foe.hp / Math.max(1, battle.rules.playerHp)) * 100))}
                    max={100}
                    className="h-1 min-w-[28px] flex-1"
                    barClass="from-rose-600 to-orange-400"
                  />
                  <span className="shrink-0 font-display text-[10px] font-bold text-white">{foe.hp}</span>
                </div>
                <span className="shrink-0 text-[9px] font-bold text-slate-600">VS</span>
                <div className="panel flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1">
                  <span className="shrink-0 text-[9px] font-bold text-soul-300">B</span>
                  <span className="min-w-0 truncate text-[10px] font-semibold text-white">{me.name}</span>
                  <Progress
                    value={Math.max(0, Math.min(100, (me.hp / Math.max(1, battle.rules.playerHp)) * 100))}
                    max={100}
                    className="h-1 min-w-[28px] flex-1"
                    barClass="from-soul-500 to-arcane-400"
                  />
                  <span className="shrink-0 font-display text-[10px] font-bold text-white">{me.hp}</span>
                </div>
              </div>

              <div className="hidden items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.3em] text-rose-300/70 lg:flex">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-rose-400/40" />
                {foe.name}
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-rose-400/40" />
              </div>

              <ArenaRow
                st={foe}
                battle={battle}
                position="top"
                mySide={bottomSide}
                selecting={selecting}
                dataOf={dataOf}
                canTarget={canTarget}
                onCharClick={onCharClick}
                selectedUid={pending?.kind === 'defender' ? pending.attackerUid : undefined}
              />

              {/* independent center void reserved for combat FX */}
              <div data-void className="relative my-1 h-[clamp(64px,12vh,150px)] w-full shrink-0 overflow-hidden" aria-hidden>
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,5,14,0.92),rgba(7,5,14,0.55)_60%,transparent)]" />
                <div className="rune absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.16]" />
                <div className="absolute left-1/2 top-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white/15" />
              </div>

              <ArenaRow
                st={me}
                battle={battle}
                position="bottom"
                mySide={bottomSide}
                selecting={selecting}
                dataOf={dataOf}
                canTarget={canTarget}
                onCharClick={onCharClick}
                selectedUid={pending?.kind === 'defender' ? pending.attackerUid : undefined}
              />

              <div className="flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.3em] text-soul-300/70">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-soul-400/40" />
                {me.name}
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-soul-400/40" />
              </div>
            </div>

            {/* right zone — player identity + hand */}
            <aside className="order-2 flex min-h-0 flex-col gap-2 lg:order-3">
              {meAvatar && (
                <SideDock
                  key={`${battle.id}-${me.side}`}
                  st={me}
                  battle={battle}
                  data={meAvatar.data}
                  char={meAvatar.char}
                  align="right"
                />
              )}

              <div className="flex items-center gap-1.5">
                <ReserveChip
                  char={reserve}
                  data={reserve ? dataOf(reserve.charId) : undefined}
                  onClick={
                    !animating && isMyTurn && !pending && !battle.winner && reserve?.alive
                      ? () => {
                          setSwapOpen(true);
                          setPick(null);
                          setAttackMode(false);
                        }
                      : undefined
                  }
                />
                <Pile
                  icon="⚰"
                  label="Mộ"
                  count={me.graveyard.length}
                  tone="border-rose-500/25"
                  onClick={() => setGraveSide(me.side)}
                />
              </div>

              <div className="flex min-h-0 flex-1 flex-col">
                <HandColumn
                  hand={hand}
                  hiddenUids={hiddenUids}
                  cardOf={cardOf}
                  dataOf={dataOf}
                  handReason={handReason}
                  selectedCardUid={pick?.cardUid}
                  startCard={startCard}
                />
              </div>
            </aside>

            <FxLayer battle={battle} stageRef={stageRef} lowFx={lowFx} />
          </div>
        </main>
      </div>

      {/* log drawer */}
      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Nhật ký trận đấu" width="max-w-md">
        <LogList log={battle.log} />
      </Modal>

      {/* graveyard */}
      <Modal
        open={!!graveSide}
        onClose={() => setGraveSide(null)}
        title={graveSide ? `Mộ — ${battle[graveSide].name}` : 'Mộ'}
        subtitle={graveSide ? `${battle[graveSide].graveyard.length} lá bài đã được sử dụng` : undefined}
        width="max-w-4xl"
      >
        {graveSide && battle[graveSide].graveyard.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Mộ đang trống.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {graveSide &&
              battle[graveSide].graveyard.map((inst) => (
                <div key={inst.uid} className="flex justify-center">
                  <CardView card={cardOf(inst.cardId)} char={dataOf(inst.charId)} size="sm" />
                </div>
              ))}
          </div>
        )}
      </Modal>

      {/* leave confirm */}
      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Rời trận đấu?"
        subtitle="Trận đang diễn ra sẽ bị hủy và không được tính."
        width="max-w-sm"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setLeaveOpen(false)}>Ở lại</button>
            <button
              className="btn-danger"
              onClick={() => {
                clearBattle();
                navigate('/modes');
              }}
            >
              Rời trận
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-400">Bạn có thể quay lại đấu với cấu hình khác bất cứ lúc nào.</p>
      </Modal>

      {/* swap modal */}
      <Modal
        open={swapOpen}
        onClose={() => setSwapOpen(false)}
        title="Luân chuyển Chính / Dự bị"
        subtitle={`Chỉ thay nhân vật Chính hiện tại · ${swapCost} SP · Nhân vật cũ xuống Dự bị và giữ toàn bộ nâng cấp.`}
        width="max-w-2xl"
      >
        {!reserve || !mainChar ? (
          <p className="text-sm text-slate-400">Không có nhân vật Chính hoặc Dự bị hợp lệ.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <div className="rounded-xl border border-sky-400/35 bg-sky-500/[0.06] p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-sky-300">Chính hiện tại → Dự bị</p>
                <p className="mt-1 font-display text-sm font-bold text-white">{dataOf(mainChar.charId).name}</p>
                <p className="text-[11px] text-slate-400">
                  HP {mainChar.hp}/{mainChar.maxHp} · ATK {mainChar.atk} · {mainChar.alive ? 'Còn sống' : `Hồi sinh sau ${mainChar.reviveIn} lượt`}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1 text-[9px]">
                  {mainChar.isMainCharacter && <span className="rounded bg-aurum-500/15 px-1.5 py-0.5 font-semibold text-aurum-300">★ Nhân vật chính</span>}
                  {mainChar.upgraded && <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">Đã nâng cấp</span>}
                  {mainChar.permHp + mainChar.permAtk > 0 && (
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-slate-300">+{mainChar.permHp} HP / +{mainChar.permAtk} ATK</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-center text-lg text-aurum-300">⇄</div>
              <div className="rounded-xl border border-aurum-400/35 bg-aurum-500/[0.06] p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-aurum-300">Dự bị → Chính</p>
                <p className="mt-1 font-display text-sm font-bold text-white">{dataOf(reserve.charId).name}</p>
                <p className="text-[11px] text-slate-400">
                  HP {reserve.hp}/{reserve.maxHp} · ATK {reserve.atk} · {reserve.alive ? 'Sẵn sàng' : `Đã gục (hồi ${reserve.reviveIn})`}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1 text-[9px]">
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-slate-300">{reserveDeckSize} lá vào Deck</span>
                  {reserve.isMainCharacter && <span className="rounded bg-aurum-500/15 px-1.5 py-0.5 font-semibold text-aurum-300">★ Đã mở khóa Chính</span>}
                  {reserve.upgraded && <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">Đã nâng cấp</span>}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-400">
              Thu hồi toàn bộ {hand.length} lá trên tay, loại bài chưa dùng của {dataOf(mainChar.charId).name}, thêm {reserveDeckSize} lá
              của {dataOf(reserve.charId).name}, xáo trộn và rút lại {hand.length} lá. Bài đã dùng của cả hai vẫn nằm trong Mộ.
            </div>

            {!reserve.alive && (
              <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
                Nhân vật dự bị đã gục — chỉ có thể thay sau khi hồi sinh.
              </p>
            )}
            {me.sp < swapCost && (
              <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
                Không đủ SP: cần {swapCost}, hiện có {me.sp}. Kết thúc lượt để nhận SP cơ bản của lượt sau.
              </p>
            )}

            <div className="flex items-center justify-between">
              <p className={cn('text-[11px]', me.sp < swapCost ? 'text-rose-300' : 'text-slate-400')}>
                SP hiện có: {me.sp}/{me.spMax} · Cấp lượt này: {me.spGranted}
              </p>
              <div className="flex gap-2">
                <button className="btn-ghost" onClick={() => setSwapOpen(false)}>Hủy</button>
                <button
                  className="btn-gold"
                  disabled={!reserve.alive || me.sp < swapCost}
                  onClick={() => {
                    if (!reserve || !mainChar) return;
                    if (swap(reserve.uid, mainChar.uid)) setSwapOpen(false);
                  }}
                >
                  Xác nhận (−{swapCost} SP)
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* upgrade modal */}
      <Modal
        open={battle.phase === 'upgrade' && pending?.kind === 'upgrade' && pending.side === bottomSide}
        title={`Điểm nâng cấp · còn ${me.upgradesLeft}`}
        subtitle={`Mỗi nhân vật chỉ nhận một lần: +${battle.rules.upgradeHp} HP, +${battle.rules.upgradeAtk} ATK vĩnh viễn và mở khóa Nhân vật chính. Vị trí hiện tại không thay đổi.`}
        width="max-w-3xl"
        closable={false}
        footer={<button className="btn-ghost" onClick={skipUpgrade}>Bỏ qua điểm nâng cấp</button>}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {upgradeCandidates.map((c) => {
            const d = dataOf(c.charId);
            const locked = c.upgraded;
            const hovered = upgradeHover === c.uid;
            return (
              <motion.div
                key={c.uid}
                role="button"
                tabIndex={locked ? -1 : 0}
                aria-disabled={locked}
                whileHover={locked ? {} : { y: -2 }}
                onMouseEnter={() => setUpgradeHover(c.uid)}
                onMouseLeave={() => setUpgradeHover((h) => (h === c.uid ? null : h))}
                onClick={() => {
                  if (!locked) handleUpgrade(c.uid);
                }}
                onKeyDown={(e) => {
                  if (locked) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleUpgrade(c.uid);
                  }
                }}
                className={cn(
                  'rounded-2xl border p-2 transition',
                  locked
                    ? 'cursor-not-allowed border-white/10 bg-white/[0.015] opacity-60'
                    : 'cursor-pointer border-white/10 bg-white/[0.03] hover:border-aurum-400/60',
                  hovered && !locked && 'border-aurum-400/60 bg-aurum-500/[0.05]',
                )}
              >
                <div className="mx-auto w-full max-w-[154px]">
                  <BattleCharacterCard char={c} data={d} />
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                    <span className="text-slate-400">
                      HP <span className="font-semibold text-white">{c.hp}/{c.maxHp}</span>
                      {!locked && (
                        <>
                          <span className="mx-1 text-aurum-400">→</span>
                          <span className="font-bold text-emerald-300">
                            {c.hp + battle.rules.upgradeHp}/{c.maxHp + battle.rules.upgradeHp}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="text-slate-400">
                      ATK <span className="font-semibold text-white">{c.atk}</span>
                      {!locked && (
                        <>
                          <span className="mx-1 text-aurum-400">→</span>
                          <span className="font-bold text-emerald-300">{c.atk + battle.rules.upgradeAtk}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[9px]">
                    {c.isMainCharacter && <span className="rounded bg-aurum-500/15 px-1.5 py-0.5 font-semibold text-aurum-300">★ Đã có tư cách Chính</span>}
                    {c.mainSkillUnlocked ? (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-semibold text-sky-300">Kỹ năng chính đã mở</span>
                    ) : (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">Mở khóa: {d.skillName}</span>
                    )}
                    {locked && <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-300">Đã nhận nâng cấp</span>}
                  </div>
                </div>
              </motion.div>
            );
          })}
          {upgradeCandidates.length === 0 && (
            <p className="text-sm text-slate-400">Không còn nhân vật trên sân để nâng cấp.</p>
          )}
          {upgradeCandidates.length > 0 && eligibleUpgrades.length === 0 && (
            <p className="text-sm text-slate-400 sm:col-span-2 lg:col-span-3">
              Tất cả nhân vật trên sân đã nhận nâng cấp. Bạn có thể bỏ qua điểm này.
            </p>
          )}
        </div>

        <div className="mt-3 min-h-[62px] rounded-xl border border-white/10 bg-abyss-900/70 p-2.5">
          {hoveredSkillData ? (
            <>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-aurum-300">
                {hoveredSkillData.skillName}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{hoveredSkillData.skillText}</p>
            </>
          ) : (
            <p className="text-[11px] leading-relaxed text-slate-500">
              Rê chuột lên một nhân vật để xem chi tiết kỹ năng chính sẽ được mở khóa khi nâng cấp.
            </p>
          )}
        </div>
      </Modal>

      {/* game over */}
      <Modal
        open={!!battle.winner}
        title={battle.winner === 'p1' ? 'CHIẾN THẮNG' : 'THẤT BẠI'}
        subtitle={battle.winReason ?? undefined}
        width="max-w-md"
        closable={false}
        footer={
          <>
            <button className="btn-ghost" onClick={() => navigate('/history')}>Lịch sử</button>
            <button className="btn-ghost" onClick={() => { clearBattle(); navigate('/'); }}>Trang chủ</button>
            <button className="btn-gold" onClick={() => { clearBattle(); navigate('/modes'); }}>Đấu lại</button>
          </>
        }
      >
        <div className="space-y-3 text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              'mx-auto flex h-20 w-20 items-center justify-center rounded-full text-4xl',
              battle.winner === 'p1' ? 'bg-aurum-500/15 text-aurum-300 shadow-gold' : 'bg-rose-500/10 text-rose-300',
            )}
          >
            {battle.winner === 'p1' ? '★' : '☠'}
          </motion.div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Hiệp" value={String(battle.round)} />
            <Stat label="Tổng lượt" value={String(battle.p1.turnCount + battle.p2.turnCount)} />
            <Stat label="Thời gian" value={formatDuration(Date.now() - battle.startedAt)} />
          </div>
          <p className="text-xs text-slate-400">
            {battle.winner === 'p1' ? 'Linh hồn của bạn đã chiến thắng đấu trường.' : 'Hãy điều chỉnh đội hình và thử lại.'}
          </p>
        </div>
      </Modal>

      {!introDone && (
        <BattleIntro
          key={battle.id}
          battle={battle}
          cards={initialCards}
          cardOf={cardOf}
          dataOf={dataOf}
          onDone={() => setIntroDoneFor(battle.id)}
        />
      )}

      {introDone && drawQueue.length > 0 && !ceremony && (
        <CardDrawSequence
          key={drawQueue[0]?.uid ?? 'draw'}
          cards={drawQueue}
          cardOf={cardOf}
          dataOf={dataOf}
          sideName={me.name}
          position="bottom"
          onDone={() => setDrawQueue([])}
          onSkip={() => setDrawQueue([])}
        />
      )}

      {ceremony && ceremonyChar && ceremonyData && (
        <UpgradeCeremony
          key={`${battle.id}-${ceremony.uid}`}
          char={ceremonyChar}
          data={ceremonyData}
          hpGain={ceremony.hpGain}
          atkGain={ceremony.atkGain}
          newSkill={ceremony.newSkill}
          skipAnim={skipAnim}
          onDone={() => setCeremony(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
      <p className="text-[9px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="font-display text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function roleOrder(role: Role) {
  return role === 'main' ? 0 : role === 'support1' ? 1 : role === 'support2' ? 2 : 3;
}

function SummonSlot({ st, events }: { st: SideState; events: BattleEvent[] }) {
  const long = st.long;
  const [pulse, setPulse] = useState(0);
  const last = useRef(0);

  useEffect(() => {
    const fresh = events.filter((e) => e.type === 'summon' && e.side === st.side && e.id > last.current);
    if (!fresh.length) return;
    last.current = fresh[fresh.length - 1].id;
    setPulse((p) => p + 1);
  }, [events, st.side]);

  return (
    <motion.div
      data-summon
      animate={pulse ? { scale: [1, 1.07, 1] } : {}}
      transition={{ duration: 0.45 }}
      className={cn(
        'flex h-[76px] w-[54px] shrink-0 flex-col items-center justify-center rounded-xl border px-1 py-1 text-center transition',
        long
          ? 'border-violet-400/50 bg-violet-500/[0.08] shadow-[0_0_28px_-12px_rgba(167,139,250,0.75)]'
          : 'border-dashed border-white/10 bg-white/[0.015]',
      )}
    >
      <span className={cn('font-display leading-none', long ? 'text-xl text-violet-200' : 'text-xl text-slate-700')}>龍</span>
      <p className={cn('mt-1 text-[7px] font-bold uppercase leading-tight tracking-wider', long ? 'text-violet-100' : 'text-slate-600')}>
        {long ? `Long${long.level >= 2 ? '+' : ''}` : 'Triệu hồi'}
      </p>
      <p className="mt-0.5 text-[6px] leading-tight text-slate-500">
        {long ? (long.echo ? 'Echo ×2' : `+${long.level >= 2 ? 5 : 2} khiên`) : 'Chưa có'}
      </p>
    </motion.div>
  );
}

function Pile({
  icon,
  label,
  count,
  tone,
  tilt,
  onClick,
}: {
  icon: string;
  label: string;
  count: number;
  tone: string;
  tilt?: string;
  onClick?: () => void;
}) {
  return (
    <div
      data-pile={label.toLowerCase()}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (!onClick) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      title={onClick ? `Xem ${label.toLowerCase()}` : undefined}
      className={cn(
        'relative flex h-[50px] w-[50px] shrink-0 select-none flex-col items-center justify-center gap-0.5 rounded-lg border bg-abyss-900/80 px-1 py-1 text-center transition',
        tone,
        tilt,
        onClick && 'cursor-pointer hover:rotate-0 hover:border-white/30',
      )}
    >
      <span className="absolute inset-x-1.5 top-1 h-1 rounded-full bg-white/[0.06]" />
      <span className="text-[10px] leading-none text-slate-400">{icon}</span>
      <span className="font-display text-sm font-bold leading-none text-white">{count}</span>
      <span className="text-[6px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</span>
    </div>
  );
}

function ArenaRow({
  st,
  battle,
  position,
  mySide,
  selecting,
  dataOf,
  canTarget,
  onCharClick,
  selectedUid,
}: {
  st: SideState;
  battle: BattleState;
  position: 'top' | 'bottom';
  mySide: Side;
  selecting: boolean;
  dataOf: (charId: string) => CharacterData;
  canTarget: (c: CharacterInstance) => boolean;
  onCharClick: (c: CharacterInstance) => void;
  selectedUid?: string;
}) {
  const isTop = position === 'top';
  const field = [...st.characters]
    .filter((c) => c.inBattle)
    .sort((a, b) => roleOrder(a.role) - roleOrder(b.role));
  const deck = <Pile icon="🂠" label="Deck" count={st.deck.length} tone="border-white/10" />;
  const summon = <SummonSlot st={st} events={battle.events} />;

  return (
    <section data-arena={position} className={cn('relative w-full', isTop ? 'pt-0.5' : 'pb-0.5')}>
      <div className="flex w-full items-center justify-center gap-1.5 sm:gap-3">
        <div className="hidden w-[58px] shrink-0 flex-col items-center gap-1 sm:flex">
          {isTop ? deck : summon}
        </div>

        <div className="mx-auto grid w-full max-w-[540px] grid-cols-3 gap-1.5 sm:gap-2 [@media(min-height:940px)]:max-w-[620px]">
          {[0, 1, 2].map((i) => {
            const c = field[i];
            if (!c) {
              return (
                <div
                  key={`empty-${i}`}
                  className="flex aspect-[3/4] w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] text-center"
                >
                  <span className="font-display text-2xl leading-none text-slate-700">◌</span>
                  <p className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-600">Nhân vật</p>
                </div>
              );
            }
            const targetable = canTarget(c);
            return (
              <div key={c.uid} data-char={c.uid} className="min-w-0">
                <BattleCharacterCard
                  char={c}
                  data={dataOf(c.charId)}
                  events={battle.events}
                  targetable={targetable}
                  hostile={c.side !== mySide}
                  dimmed={selecting}
                  selected={selectedUid === c.uid}
                  onClick={() => onCharClick(c)}
                />
              </div>
            );
          })}
        </div>

        <div className="hidden w-[58px] shrink-0 flex-col items-center gap-1 sm:flex">
          {isTop ? summon : deck}
        </div>
      </div>
    </section>
  );
}

function SideDock({
  st,
  battle,
  data,
  char,
  align,
}: {
  st: SideState;
  battle: BattleState;
  data: CharacterData;
  char: CharacterInstance;
  align: 'left' | 'right';
}) {
  const p1 = st.side === 'p1';
  const rules = battle.rules;
  const prev = useRef(st.hp);
  const [flash, setFlash] = useState<'hit' | 'heal' | null>(null);
  const [delta, setDelta] = useState(0);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    const diff = st.hp - prev.current;
    prev.current = st.hp;
    if (diff === 0) return;
    setDelta(diff);
    setFlash(diff < 0 ? 'hit' : 'heal');
    setBump((b) => b + 1);
    const t = window.setTimeout(() => setFlash(null), 760);
    return () => window.clearTimeout(t);
  }, [st.hp]);

  const hpPct = Math.max(0, Math.min(100, (st.hp / Math.max(1, rules.playerHp)) * 100));
  const low = hpPct <= 30;
  const active = battle.turn === st.side && !battle.winner;
  const right = align === 'right';

  return (
    <div
      data-hud
      className={cn(
        'panel relative overflow-hidden p-2.5',
        p1 ? 'border-soul-500/25' : 'border-rose-500/20',
      )}
    >
      <div className={cn('flex items-center gap-2.5', right && 'flex-row-reverse text-right')}>
        <motion.div
          key={bump}
          animate={
            bump
              ? flash === 'hit'
                ? { scale: [1, 0.94, 1.02, 1], x: [0, -3, 2, 0], rotate: [0, -1.5, 1, 0] }
                : { scale: [1, 1.05, 1] }
              : {}
          }
          transition={{ duration: 0.45 }}
          className="relative h-[58px] w-[58px] shrink-0 overflow-hidden rounded-xl border-2"
          style={{
            borderColor: low ? '#fb7185cc' : `${data.color}aa`,
            boxShadow: low
              ? '0 0 26px -4px rgba(251,113,133,0.9), inset 0 0 20px rgba(251,113,133,0.18)'
              : `0 0 26px -6px ${data.color}aa, inset 0 0 20px ${data.color}22`,
          }}
        >
          <ArtPortrait
            src={data.art}
            name={data.name}
            color={data.color}
            accent={data.accent}
            emblem={charEmblem(data.id)}
            className="h-full w-full"
            imgStyle={{ objectPosition: '50% 14%' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss-950/80 via-transparent to-transparent" />
          <span
            className={cn(
              'pointer-events-none absolute bottom-0.5 left-0.5 rounded px-1 text-[7px] font-bold tracking-[0.14em]',
              char.isMainCharacter ? 'bg-fuchsia-500/25 text-fuchsia-100' : 'bg-abyss-950/70 text-slate-400',
            )}
            title={char.isMainCharacter ? 'Đã mở khóa tư cách Nhân vật chính' : 'Chưa mở khóa tư cách Nhân vật chính'}
          >
            {char.isMainCharacter ? '★ MAIN' : 'MAIN?'}
          </span>
          {!char.alive && (
            <span className="absolute inset-0 flex items-center justify-center bg-abyss-950/80 text-[9px] font-bold uppercase tracking-widest text-rose-300">
              Gục
            </span>
          )}
          {flash && (
            <motion.div
              key={`f-${bump}`}
              className={cn('pointer-events-none absolute inset-0', flash === 'hit' ? 'bg-rose-500/40' : 'bg-emerald-400/30')}
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.65 }}
            />
          )}
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className={cn('flex items-center gap-1.5', right && 'justify-end')}>
            <span
              className={cn(
                'shrink-0 rounded border px-1 py-0.5 font-display text-[8px] font-bold',
                p1 ? 'border-soul-400/40 bg-soul-500/10 text-soul-300' : 'border-rose-400/30 bg-rose-500/10 text-rose-300',
              )}
            >
              {st.isAI ? 'AI' : st.side === 'p1' ? 'P1' : 'P2'}
            </span>
            <p className="truncate text-sm font-bold text-white">{st.name}</p>
          </div>
          <div className={cn('mt-0.5 flex items-baseline gap-1', right && 'justify-end')}>
            <span className={cn('font-display text-lg font-extrabold leading-none', low ? 'text-rose-300' : 'text-white')}>{st.hp}</span>
            <span className="text-[10px] font-semibold text-slate-500">/ {rules.playerHp} HP</span>
            {flash && (
              <motion.span
                key={`d-${bump}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: [0, 1, 0], y: -12 }}
                transition={{ duration: 0.9 }}
                className={cn('ml-1 font-display text-[11px] font-bold', delta < 0 ? 'text-rose-300' : 'text-emerald-300')}
              >
                {delta > 0 ? `+${delta}` : delta}
              </motion.span>
            )}
          </div>
          <Progress
            value={hpPct}
            max={100}
            className="mt-1 h-1.5"
            barClass={p1 ? 'from-soul-500 to-arcane-400' : 'from-rose-600 to-orange-400'}
          />
        </div>
      </div>

      <div className={cn('mt-2 flex flex-wrap items-center gap-1.5', right && 'justify-end')}>
        <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-500">SP</span>
        <div className="flex items-center gap-[2px]">
          {Array.from({ length: Math.min(st.spMax, 10) }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'h-1.5 w-1.5 rounded-full border transition',
                i < st.sp ? 'border-aurum-300/70 bg-aurum-400 shadow-[0_0_5px_rgba(233,196,106,0.6)]' : 'border-white/15 bg-white/5',
              )}
            />
          ))}
        </div>
        <span className="rounded border border-aurum-400/30 bg-aurum-500/10 px-1 py-0.5 font-display text-[10px] font-bold text-aurum-300">
          {st.sp}/{st.spMax}
        </span>
        <span
          className={cn(
            'ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider',
            active ? 'bg-emerald-500/10 text-emerald-300' : 'bg-white/5 text-slate-500',
          )}
        >
          <span className={cn('h-1 w-1 rounded-full', active ? 'animate-pulse bg-emerald-400' : 'bg-slate-600')} />
          {active ? 'Lượt này' : 'Chờ'}
        </span>
      </div>
      <div className={cn('mt-1 flex flex-wrap items-center gap-1.5 text-[9px] text-slate-500', right && 'justify-end')}>
        <span className="rounded bg-white/5 px-1.5 py-0.5 font-semibold">{st.turnCount} lượt</span>
        <span className="rounded bg-aurum-500/10 px-1.5 py-0.5 font-semibold text-aurum-300">+{st.spGranted} SP</span>
        {st.attackUsed && <span className="rounded bg-white/5 px-1.5 py-0.5">đã đánh</span>}
        {st.side === battle.p1.side && st.upgradesLeft > 0 && (
          <span className="rounded bg-fuchsia-500/10 px-1.5 py-0.5 font-semibold text-fuchsia-300">nâng cấp ×{st.upgradesLeft}</span>
        )}
      </div>
    </div>
  );
}

function OpponentHand({ st }: { st: SideState }) {
  const count = st.hand.length;
  const prev = useRef(count);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [flying, setFlying] = useState<{ id: number; from: { x: number; y: number }; to: { x: number; y: number }; rot: number }[]>([]);

  useEffect(() => {
    const diff = count - prev.current;
    prev.current = count;
    if (diff <= 0) return;
    const raf = requestAnimationFrame(() => {
      const deck = document.querySelector('[data-arena="top"] [data-pile="deck"]');
      const hand = wrapRef.current?.getBoundingClientRect();
      const dr = deck?.getBoundingClientRect();
      if (!dr || dr.width === 0 || !hand) return;
      const from = { x: dr.left + dr.width / 2, y: dr.top + dr.height / 2 };
      const to = { x: hand.left + Math.min(hand.width - 26, 40), y: hand.top + 26 };
      const items = Array.from({ length: Math.min(diff, 4) }).map((_, i) => ({
        id: Date.now() + i,
        from,
        to,
        rot: (i % 2 === 0 ? -1 : 1) * (4 + i * 3),
      }));
      setFlying((f) => [...f, ...items]);
      window.setTimeout(() => {
        setFlying((f) => f.filter((x) => !items.some((it) => it.id === x.id)));
      }, 1500);
    });
    return () => cancelAnimationFrame(raf);
  }, [count, st.side]);

  const shown = Math.min(count, 6);

  return (
    <>
      <div ref={wrapRef} data-opponent-hand className="panel relative flex items-center gap-2 p-2">
        <div className="relative h-[52px] w-[96px] shrink-0">
          {Array.from({ length: shown }).map((_, i) => (
            <div
              key={i}
              className="absolute top-0 flex h-[50px] w-[34px] items-center justify-center overflow-hidden rounded-md border border-aurum-400/40 bg-[linear-gradient(145deg,#1c1430,#0b0a14_55%,#241538)] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.9)]"
              style={{ left: i * 11, transform: `rotate(${(i - (shown - 1) / 2) * 3}deg)` }}
            >
              <span className="absolute inset-1 rounded border border-aurum-400/15" />
              <span className="font-display text-[9px] font-bold tracking-[0.12em] text-aurum-300/80">SB</span>
            </div>
          ))}
          {count === 0 && (
            <div className="flex h-[50px] w-[34px] items-center justify-center rounded-md border border-dashed border-white/10 text-[8px] text-slate-600">
              0
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">Bài úp</p>
          <p className="font-display text-lg font-extrabold leading-tight text-white">
            {count} <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">lá</span>
          </p>
          <p className="truncate text-[9px] text-slate-500">Chỉ lưng bài — không lộ nội dung</p>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-0 z-[85]">
        {flying.map((f) => (
          <motion.div
            key={f.id}
            className="absolute flex h-[50px] w-[34px] items-center justify-center overflow-hidden rounded-md border border-aurum-400/50 bg-[linear-gradient(145deg,#1c1430,#0b0a14_55%,#241538)] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.9)]"
            initial={{ x: f.from.x - 17, y: f.from.y - 25, opacity: 0, scale: 0.6, rotate: 0 }}
            animate={{ x: f.to.x - 17, y: f.to.y - 25, opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.92], rotate: f.rot }}
            transition={{ duration: 1.1, times: [0, 0.15, 0.82, 1], ease: 'easeInOut' }}
          >
            <span className="absolute inset-1 rounded border border-aurum-400/20" />
            <span className="font-display text-[9px] font-bold tracking-[0.12em] text-aurum-300/80">SB</span>
          </motion.div>
        ))}
      </div>
    </>
  );
}

function ReserveChip({
  char,
  data,
  onClick,
}: {
  char?: CharacterInstance;
  data?: CharacterData;
  onClick?: () => void;
}) {
  if (!char || !data) {
    return (
      <div data-reserve className="flex h-[50px] flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] text-[9px] font-bold uppercase tracking-widest text-slate-600">
        Không có dự bị
      </div>
    );
  }
  return (
    <button
      type="button"
      data-reserve
      onClick={onClick}
      disabled={!onClick}
      title={onClick ? 'Bấm để thay nhân vật dự bị' : undefined}
      className={cn(
        'flex h-[50px] min-w-0 flex-1 items-center gap-1.5 rounded-xl border bg-abyss-900/60 p-1 text-left transition',
        onClick
          ? 'cursor-pointer border-aurum-400/40 hover:border-aurum-300 hover:bg-aurum-500/[0.08]'
          : 'cursor-default border-white/10',
      )}
    >
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/10">
        <ArtPortrait
          src={data.art}
          name={data.name}
          color={data.color}
          accent={data.accent}
          emblem={charEmblem(data.id)}
          className="h-full w-full"
        />
        {!char.alive && (
          <span className="absolute inset-0 flex items-center justify-center bg-abyss-950/75 text-[8px] font-bold uppercase text-rose-300">Gục</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-500">Dự bị</p>
        <p className="flex min-w-0 items-center gap-1 font-display text-[11px] font-bold text-white">
          <span className="truncate">{data.name}</span>
          {char.isMainCharacter && (
            <span title="Đã mở khóa Nhân vật chính vĩnh viễn" className="shrink-0 rounded bg-aurum-500/15 px-1 text-[8px] font-bold text-aurum-300">
              ★
            </span>
          )}
        </p>
        <p className="truncate text-[9px] text-slate-400">
          HP {char.hp}/{char.maxHp}
          {!char.alive && char.reviveIn > 0 ? ` · hồi ${char.reviveIn}` : ''}
        </p>
      </div>
    </button>
  );
}

function LogList({ log }: { log: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log.length]);
  return (
    <div ref={ref} className="max-h-[60vh] space-y-1 overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed">
      {log.map((e) => (
        <p
          key={e.id}
          className={cn(
            'rounded px-1.5 py-0.5',
            e.type === 'system' && 'text-aurum-300',
            e.type === 'attack' && 'text-rose-200',
            e.type === 'card' && 'text-arcane-200',
            e.type === 'death' && 'bg-rose-500/10 text-rose-300',
            e.type === 'revive' && 'text-emerald-300',
            e.type === 'upgrade' && 'text-amber-300',
            e.type === 'negate' && 'text-fuchsia-300',
            e.type === 'info' && 'text-slate-400',
          )}
        >
          {e.side && <span className={cn('mr-1 font-bold', e.side === 'p1' ? 'text-soul-300' : 'text-rose-400')}>{e.side === 'p1' ? 'B' : 'Đ'}</span>}
          {e.text}
        </p>
      ))}
    </div>
  );
}
