import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useBattleStore } from '../store/battleStore';
import { CardView } from '../components/CardView';
import { CharacterUnit } from '../components/CharacterUnit';
import { ArtPortrait } from '../components/ArtPortrait';
import { BattleToast, Modal, Progress } from '../components/ui';
import { canPlayCard, canSeraphineRevive, otherSide, validTargetUids } from '../engine/battle';
import type { BattleEvent, BattleState, CardData, CardInstance, CharacterData, CharacterInstance, LogEntry, Role, Side, SideState } from '../engine/types';
import { DIFFICULTY_LABELS, MODE_LABELS, charEmblem, cn, formatDuration } from '../lib/ui';

interface PickState {
  cardUid: string;
  cardId: string;
  name: string;
  kind: 'ally' | 'enemy' | 'twoAllies' | 'deadAlly';
  valid: string[];
  chosen: string[];
}

export function Battle() {
  const battle = useBattleStore((s) => s.battle);
  const playCard = useBattleStore((s) => s.playCard);
  const selectAttacker = useBattleStore((s) => s.selectAttacker);
  const chooseDefender = useBattleStore((s) => s.chooseDefender);
  const endTurn = useBattleStore((s) => s.endTurn);
  const upgrade = useBattleStore((s) => s.upgrade);
  const swap = useBattleStore((s) => s.swap);
  const seraphineRevive = useBattleStore((s) => s.seraphineRevive);
  const giveUp = useBattleStore((s) => s.giveUp);
  const clearBattle = useBattleStore((s) => s.clearBattle);
  const navigate = useNavigate();

  const [pick, setPick] = useState<PickState | null>(null);
  const [attackMode, setAttackMode] = useState(false);
  const [reviveMode, setReviveMode] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [outgoingUid, setOutgoingUid] = useState<string>('');
  const [logOpen, setLogOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [graveSide, setGraveSide] = useState<Side | null>(null);

  useEffect(() => {
    if (!battle) navigate('/modes', { replace: true });
  }, [battle, navigate]);

  const battleId = battle?.id;
  const activeTurn = battle?.turn;
  useEffect(() => {
    setPick(null);
    setAttackMode(false);
    setReviveMode(false);
    setSwapOpen(false);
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

  const reviveCheck = canSeraphineRevive(battle, bottomSide);

  const handReason = (uid: string): string | undefined => {
    if (battle.winner) return 'Trận đã kết thúc';
    if (!isMyTurn) return 'Chưa đến lượt của bạn';
    if (pending) return 'Đang chờ hành động khác';
    const r = canPlayCard(battle, bottomSide, uid);
    return r.ok ? undefined : r.reason;
  };

  const startCard = (inst: CardInstance) => {
    if (!isMyTurn || pending || battle.winner) return;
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
  const fieldChars = me.characters.filter((c) => c.inBattle);
  const outgoingCandidates = fieldChars;
  const swapCost = battle.rules.swapCost;

  const statusLine = (() => {
    if (battle.winner) return 'Trận đấu đã kết thúc';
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

  return (
    <div className="relative flex min-h-screen flex-col bg-abyss-950 text-slate-200">
      <div className="pointer-events-none fixed inset-0 bg-radial-arena opacity-70" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(154,123,255,0.12),transparent_55%)]" />
      <BattleToast />
      <FxBanner events={battle.events} />

      <div className="relative mx-auto flex w-full max-w-[1800px] flex-1 flex-col px-2 pb-0.5 pt-2 sm:px-3">
        {/* top bar */}
        <div className="mb-2 flex flex-wrap items-center gap-2">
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
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
            onClick={() => setLogOpen(true)}
          >
            Nhật ký
          </button>
          <button className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20" onClick={() => giveUp()}>
            Bỏ cuộc
          </button>
        </div>

        <main className="flex min-h-0 flex-1 flex-col justify-center gap-0.5">
          <ArenaSide
            st={foe}
            battle={battle}
            position="top"
            dataOf={dataOf}
            canTarget={canTarget}
            onCharClick={onCharClick}
            selectedUid={pending?.kind === 'defender' ? pending.attackerUid : undefined}
            onGraveClick={() => setGraveSide(foe.side)}
          />

          <div className="relative z-10 mx-auto flex w-full max-w-[1150px] flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-white/[0.08] bg-abyss-900/75 px-2.5 py-0.5 backdrop-blur">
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
                    disabled={!isMyTurn || !!pending || battle.winner !== null || reviveCheck.ok === false}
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
                    disabled={!isMyTurn || !!pending || !!battle.winner}
                    onClick={() => {
                      setSwapOpen(true);
                      setOutgoingUid(outgoingCandidates.find((c) => !c.alive)?.uid ?? '');
                      setPick(null);
                      setAttackMode(false);
                    }}
                  >
                    ⇄ Thay ({swapCost} SP)
                  </button>
                  <button
                    className={cn('btn-primary !px-2.5 !py-1 text-[11px]', attackMode && 'ring-2 ring-aurum-300')}
                    disabled={!isMyTurn || !!pending || !!battle.winner || me.attackUsed || battle.phase === 'upgrade'}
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
                    disabled={!isMyTurn || !!pending || !!battle.winner || battle.phase === 'upgrade'}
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

          <ArenaSide
            st={me}
            battle={battle}
            position="bottom"
            dataOf={dataOf}
            canTarget={canTarget}
            onCharClick={onCharClick}
            selectedUid={pending?.kind === 'defender' ? pending.attackerUid : undefined}
            onGraveClick={() => setGraveSide(me.side)}
            onReserveClick={
              isMyTurn && !pending && !battle.winner && reserve?.alive
                ? () => {
                    setSwapOpen(true);
                    setOutgoingUid(outgoingCandidates.find((c) => !c.alive)?.uid ?? '');
                    setPick(null);
                    setAttackMode(false);
                  }
                : undefined
            }
          />
        </main>

        <HandFan
          hand={hand}
          cardOf={cardOf}
          dataOf={dataOf}
          handReason={handReason}
          pick={pick}
          startCard={startCard}
          attackMode={attackMode}
        />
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
        title="Thay nhân vật dự bị"
        subtitle={`Tiêu hao ${swapCost} SP · Thu hồi bài trên tay, xáo trộn và rút lại đúng số lá.`}
        width="max-w-2xl"
      >
        {!reserve ? (
          <p className="text-sm text-slate-400">Không có nhân vật dự bị.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="label">Nhân vật vào sân</p>
              <div className="flex items-center gap-2 rounded-xl border border-aurum-400/40 bg-aurum-500/[0.06] p-2">
                <span className="text-lg">{reserve.alive ? '✦' : '✕'}</span>
                <div>
                  <p className="text-sm font-semibold text-white">{dataOf(reserve.charId).name}</p>
                  <p className="text-[11px] text-slate-400">HP {reserve.hp}/{reserve.maxHp} · ATK {reserve.atk}</p>
                </div>
                <span className="ml-auto text-[10px] text-aurum-300">{hand.length} lá sẽ được rút lại</span>
              </div>
            </div>
            <div>
              <p className="label">Chọn nhân vật bị thay</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {outgoingCandidates.map((c) => (
                  <button
                    key={c.uid}
                    onClick={() => setOutgoingUid(c.uid)}
                    className={cn(
                      'rounded-xl border p-2 text-left text-xs transition',
                      outgoingUid === c.uid ? 'border-aurum-400/70 bg-aurum-500/10' : 'border-white/10 bg-white/[0.02] hover:border-white/25',
                    )}
                  >
                    <p className="font-semibold text-white">{dataOf(c.charId).name}</p>
                    <p className="text-[10px] text-slate-400">{c.alive ? 'Còn sống' : 'Đã gục'} · {c.role === 'main' ? 'Chính' : 'Hỗ trợ'}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <p className={cn('text-[11px]', me.sp < swapCost ? 'text-rose-300' : 'text-slate-400')}>
                SP hiện có: {me.sp}/{me.spMax}
              </p>
              <div className="flex gap-2">
                <button className="btn-ghost" onClick={() => setSwapOpen(false)}>Hủy</button>
                <button
                  className="btn-gold"
                  disabled={!outgoingUid || me.sp < swapCost}
                  onClick={() => {
                    if (!reserve || !outgoingUid) return;
                    swap(reserve.uid, outgoingUid);
                    setSwapOpen(false);
                  }}
                >
                  Triệu hồi (−{swapCost} SP)
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* upgrade modal */}
      <Modal
        open={battle.phase === 'upgrade' && pending?.kind === 'upgrade' && pending.side === bottomSide}
        title="Điểm nâng cấp"
        subtitle={`Chọn một nhân vật: +${battle.rules.upgradeHp} HP, +${battle.rules.upgradeAtk} ATK vĩnh viễn và trở thành nhân vật chính mới.`}
        width="max-w-2xl"
        closable={false}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {me.characters
            .filter((c) => c.alive && c.inBattle)
            .map((c) => {
              const d = dataOf(c.charId);
              return (
                <motion.button
                  key={c.uid}
                  whileHover={{ scale: 1.015 }}
                  onClick={() => upgrade(c.uid)}
                  className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-aurum-400/60"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-white">{d.name}</p>
                    <span className="text-[10px] text-slate-400">{c.role === 'main' ? 'Đang là chính' : 'Hỗ trợ'}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <span className="text-slate-400">
                      HP <span className="font-semibold text-white">{c.hp}/{c.maxHp}</span>
                      <span className="mx-1 text-aurum-400">→</span>
                      <span className="font-bold text-emerald-300">{c.hp + battle.rules.upgradeHp}/{c.maxHp + battle.rules.upgradeHp}</span>
                    </span>
                    <span className="text-slate-400">
                      ATK <span className="font-semibold text-white">{c.atk}</span>
                      <span className="mx-1 text-aurum-400">→</span>
                      <span className="font-bold text-emerald-300">{c.atk + battle.rules.upgradeAtk}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10px] text-aurum-300">Nhận skill chính: {d.skillName}</p>
                </motion.button>
              );
            })}
          {me.characters.filter((c) => c.alive && c.inBattle).length === 0 && (
            <p className="text-sm text-slate-400">Không còn nhân vật có thể nâng cấp.</p>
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

function SlotPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-[104px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] px-1 text-center">
      <span className="font-display text-2xl leading-none text-slate-700">◌</span>
      <p className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-600">{label}</p>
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
        'flex h-[104px] w-[70px] shrink-0 flex-col items-center justify-center rounded-xl border px-1 py-1 text-center transition sm:w-[88px]',
        long
          ? 'border-violet-400/50 bg-violet-500/[0.08] shadow-[0_0_28px_-12px_rgba(167,139,250,0.75)]'
          : 'border-dashed border-white/10 bg-white/[0.015]',
      )}
    >
      <span className={cn('font-display leading-none', long ? 'text-2xl text-violet-200' : 'text-2xl text-slate-700')}>龍</span>
      <p className={cn('mt-1 text-[8px] font-bold uppercase leading-tight tracking-wider sm:text-[9px]', long ? 'text-violet-100' : 'text-slate-600')}>
        {long ? `Long${long.level >= 2 ? '+' : ''}` : 'Triệu hồi'}
      </p>
      <p className="mt-0.5 text-[7px] leading-tight text-slate-500">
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
        'relative flex h-[84px] w-[56px] shrink-0 select-none flex-col items-center justify-center gap-0.5 rounded-lg border bg-abyss-900/80 px-1 py-1 text-center transition sm:h-[92px] sm:w-[64px]',
        tone,
        tilt,
        onClick && 'cursor-pointer hover:rotate-0 hover:border-white/30',
      )}
    >
      <span className="absolute inset-x-1.5 top-1 h-1 rounded-full bg-white/[0.06]" />
      <span className="text-sm leading-none text-slate-400 sm:text-base">{icon}</span>
      <span className="font-display text-base font-bold leading-none text-white">{count}</span>
      <span className="text-[7px] font-bold uppercase tracking-[0.2em] text-slate-500 sm:text-[8px]">{label}</span>
    </div>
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
      <div data-reserve className="flex h-[50px] w-[168px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] text-[9px] font-bold uppercase tracking-widest text-slate-600 sm:w-[200px]">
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
        'flex h-[50px] w-[168px] items-center gap-2 rounded-xl border bg-abyss-900/60 p-1 text-left transition sm:w-[200px]',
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
        <p className="truncate font-display text-xs font-bold text-white">{data.name}</p>
        <p className="text-[10px] text-slate-400">
          HP {char.hp}/{char.maxHp}
          {!char.alive && char.reviveIn > 0 ? ` · hồi ${char.reviveIn}` : ''}
        </p>
      </div>
    </button>
  );
}

function ArenaSide({
  st,
  battle,
  position,
  dataOf,
  canTarget,
  onCharClick,
  selectedUid,
  onReserveClick,
  onGraveClick,
}: {
  st: SideState;
  battle: BattleState;
  position: 'top' | 'bottom';
  dataOf: (charId: string) => CharacterData;
  canTarget: (c: CharacterInstance) => boolean;
  onCharClick: (c: CharacterInstance) => void;
  selectedUid?: string;
  onReserveClick?: () => void;
  onGraveClick?: () => void;
}) {
  const isTop = position === 'top';
  const field = [...st.characters]
    .filter((c) => c.inBattle)
    .sort((a, b) => roleOrder(a.role) - roleOrder(b.role));
  const reserve = st.characters.find((c) => !c.inBattle);

  const deck = <Pile icon="🂠" label="Deck" count={st.deck.length} tone="border-white/10" />;
  const summon = <SummonSlot st={st} events={battle.events} />;

  const battleRow = (
    <div className="grid grid-cols-[minmax(52px,0.35fr)_minmax(0,3fr)_minmax(52px,0.35fr)] items-center gap-1 sm:gap-2">
      <div className="justify-self-start">{isTop ? deck : summon}</div>
      <div className="mx-auto grid w-full max-w-[860px] grid-cols-3 gap-1.5 sm:gap-2.5">
        {[0, 1, 2].map((i) => {
          const c = field[i];
          if (!c) return <SlotPlaceholder key={`empty-${i}`} label="Nhân vật" />;
          return (
            <div key={c.uid} data-char={c.uid} className="min-w-0">
              <CharacterUnit
                char={c}
                data={dataOf(c.charId)}
                events={battle.events}
                compact
                targetable={canTarget(c)}
                selected={selectedUid === c.uid}
                onClick={() => onCharClick(c)}
              />
            </div>
          );
        })}
      </div>
      <div className="justify-self-end">{isTop ? summon : deck}</div>
    </div>
  );

  const reserveChip = (
    <ReserveChip
      char={reserve}
      data={reserve ? dataOf(reserve.charId) : undefined}
      onClick={onReserveClick}
    />
  );
  const grave = (
    <Pile
      icon="⚰"
      label="Mộ"
      count={st.graveyard.length}
      tone="border-rose-500/25"
      tilt={isTop ? '-rotate-2' : 'rotate-2'}
      onClick={onGraveClick}
    />
  );
  const hud = <SideHud st={st} battle={battle} />;

  return (
    <section
      data-arena={position}
      className={cn(
        'relative w-full rounded-2xl border bg-abyss-950/40 px-1.5 py-1 sm:px-2.5',
        isTop ? 'border-rose-500/10' : 'border-soul-500/10',
      )}
    >
      <div className="flex flex-col gap-0.5">
        {isTop ? (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,600px)_minmax(0,1fr)] items-center gap-1.5">
              <div className="flex justify-start">{grave}</div>
              <div className="min-w-0">{hud}</div>
              <div className="flex justify-end">{reserveChip}</div>
            </div>
            {battleRow}
          </>
        ) : (
          <>
            {battleRow}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,600px)_minmax(0,1fr)] items-center gap-1.5">
              <div className="flex justify-start">{reserveChip}</div>
              <div className="min-w-0">{hud}</div>
              <div className="flex justify-end">{grave}</div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function SideHud({ st, battle }: { st: SideState; battle: BattleState }) {
  const p1 = st.side === 'p1';
  const rules = battle.rules;
  const hpPct = Math.max(0, Math.min(100, (st.hp / Math.max(1, rules.playerHp)) * 100));
  return (
    <div data-hud className={cn('panel mx-auto flex min-w-0 w-full max-w-[600px] flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-1.5', p1 ? 'border-soul-500/25' : 'border-rose-500/20')}>
      <div className="flex min-w-[120px] flex-1 items-center gap-2">
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-display text-[10px] font-bold',
            p1 ? 'border-soul-400/40 bg-soul-500/10 text-soul-300' : 'border-rose-400/30 bg-rose-500/10 text-rose-300',
          )}
        >
          {st.isAI ? 'AI' : st.side === 'p1' ? 'P1' : 'P2'}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-bold text-white">{st.name}</p>
            <p className="shrink-0 text-[10px] font-semibold text-slate-400">
              <span className={p1 ? 'text-soul-300' : 'text-rose-300'}>{st.hp}</span>/{rules.playerHp} HP
            </p>
          </div>
          <Progress
            value={hpPct}
            max={100}
            className="mt-1 h-1"
            barClass={p1 ? 'from-soul-500 to-arcane-400' : 'from-rose-600 to-orange-400'}
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">SP</span>
        <div className="flex items-center gap-0.5">
          {st.spMax <= 10
            ? Array.from({ length: st.spMax }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    'h-2 w-2 rounded-full border transition',
                    i < st.sp ? 'border-aurum-300/70 bg-aurum-400 shadow-[0_0_6px_rgba(233,196,106,0.6)]' : 'border-white/15 bg-white/5',
                  )}
                />
              ))
            : null}
        </div>
        <span className="rounded-md border border-aurum-400/30 bg-aurum-500/10 px-1.5 py-0.5 font-display text-[11px] font-bold text-aurum-300">
          {st.sp}/{st.spMax}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
        <span className={cn('rounded px-1 py-0.5 font-semibold', p1 ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300')}>
          {st.turnCount} lượt
        </span>
        {st.attackUsed && <span className="rounded bg-white/5 px-1 py-0.5 text-slate-500">đã đánh</span>}
      </div>
    </div>
  );
}

function HandFan({
  hand,
  cardOf,
  dataOf,
  handReason,
  pick,
  startCard,
  attackMode,
}: {
  hand: CardInstance[];
  cardOf: (cardId: string) => CardData;
  dataOf: (charId: string) => CharacterData;
  handReason: (uid: string) => string | undefined;
  pick: PickState | null;
  startCard: (inst: CardInstance) => void;
  attackMode: boolean;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const el = shell.current;
    if (!el) return;
    const update = () => setWidth(el.getBoundingClientRect().width || 1000);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cardW = 124;
  const n = hand.length;
  const avail = Math.max(cardW, width - 48);
  const spread = n > 1 ? Math.max(8, Math.min(72, (avail - cardW) / (n - 1))) : 0;
  const total = cardW + spread * Math.max(0, n - 1);
  const mid = (n - 1) / 2;
  const step = n > 1 ? Math.min(8, 30 / (n - 1)) : 0;

  return (
    <div data-hand className="mt-1 w-full">
      <div className="mb-1 flex items-center justify-between px-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
          Bài trên tay <span className="text-white">{n}</span>
        </p>
        <p className="hidden text-[10px] text-slate-500 sm:block">Rê chuột để nâng thẻ · bấm hoặc kéo để dùng</p>
      </div>
      <div ref={shell} className="relative w-full">
        {n === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500">Không còn bài trên tay.</p>
        ) : (
          <div
            className={cn('relative mx-auto h-[172px]', attackMode && 'rounded-2xl ring-1 ring-aurum-400/20')}
            style={{ width: Math.min(total, width) }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const uid = e.dataTransfer.getData('text/plain');
              const inst = hand.find((c) => c.uid === uid);
              if (inst) startCard(inst);
            }}
          >
            {hand.map((inst, i) => {
              const card = cardOf(inst.cardId);
              const owner = dataOf(inst.charId);
              const reason = handReason(inst.uid);
              const rot = (i - mid) * step;
              const drop = -Math.min(8, Math.pow(Math.abs(i - mid), 2) * 0.7);
              const hot = hovered === inst.uid;
              return (
                <div
                  key={inst.uid}
                  className="absolute bottom-3 transition-transform duration-200 ease-out"
                  style={{
                    left: i * spread,
                    zIndex: hot ? 300 : i + 1,
                    transform: hot ? 'translateY(-30px) scale(1.08)' : `rotate(${rot}deg) translateY(${drop}px)`,
                    transformOrigin: '50% 115%',
                  }}
                  onMouseEnter={() => setHovered(inst.uid)}
                  onMouseLeave={() => setHovered((h) => (h === inst.uid ? null : h))}
                >
                  <CardView
                    card={card}
                    char={owner}
                    size="sm"
                    disabled={!!reason || !!pick}
                    reason={reason}
                    selected={pick?.cardUid === inst.uid}
                    onClick={() => startCard(inst)}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', inst.uid)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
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

const FX: Record<string, { glyph: string; text: string; color: string }> = {
  slash: { glyph: '⚔', text: 'CHÉM!', color: 'text-orange-300' },
  summon: { glyph: '龍', text: 'LONG GIÁNG THẾ', color: 'text-sky-300' },
  negate: { glyph: '⊘', text: 'VÔ HIỆU HÓA', color: 'text-fuchsia-300' },
  upgrade: { glyph: '✦', text: 'NÂNG CẤP', color: 'text-aurum-300' },
  revive: { glyph: '✚', text: 'HỒI SINH', color: 'text-emerald-300' },
  combat: { glyph: '⚔', text: 'GIAO CHIẾN', color: 'text-rose-300' },
};

function FxBanner({ events }: { events: BattleEvent[] }) {
  const [fx, setFx] = useState<BattleEvent | null>(null);
  const seen = useRef(0);

  useEffect(() => {
    if (!events.length) return;
    const fresh = events.filter((e) => e.id > seen.current && FX[e.type]);
    seen.current = events[events.length - 1].id;
    if (!fresh.length) return;
    const last = fresh[fresh.length - 1];
    setFx(last);
    const t = setTimeout(() => setFx(null), 1000);
    return () => clearTimeout(t);
  }, [events]);

  const def = fx ? FX[fx.type] : undefined;

  return (
    <AnimatePresence>
      {fx && def && (
        <motion.div
          key={fx.id}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.25 }}
          transition={{ duration: 0.35 }}
          className="pointer-events-none fixed inset-0 z-[60] flex flex-col items-center justify-center"
        >
          <div className={cn('font-display text-6xl drop-shadow-[0_0_24px_currentColor] sm:text-8xl', def.color)}>{def.glyph}</div>
          <p className={cn('mt-2 rounded-full border border-white/10 bg-abyss-950/80 px-4 py-1 font-display text-sm font-bold tracking-[0.3em] backdrop-blur', def.color)}>
            {def.text}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
