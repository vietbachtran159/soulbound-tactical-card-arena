import { create } from 'zustand';
import type { BattleConfig, BattleState } from '../engine/types';
import {
  beginAttack,
  canSeraphineRevive,
  chooseDefender,
  cloneState,
  createBattle,
  deployReserve,
  endTurn as engineEndTurn,
  otherSide,
  playCard as enginePlayCard,
  seraphineRevive as engineSeraphineRevive,
  applyUpgrade,
  skipUpgrade as engineSkipUpgrade,
} from '../engine/battle';
import {
  aiPickAttacker,
  aiPickCard,
  aiPickDefender,
  aiPickReviveTarget,
  aiPickSwap,
} from '../engine/ai';
import { getGameData } from './dataStore';
import { useProfileStore } from './profileStore';

interface Toast {
  id: number;
  msg: string;
  kind: 'error' | 'info' | 'success';
}

interface BattleStore {
  battle: BattleState | null;
  toast: Toast | null;
  recorded: boolean;
  aiCards: number;
  aiSwapped: boolean;
  aiReviveUsed: boolean;
  aiTimer: number | null;
  startBattle: (config: BattleConfig) => void;
  clearBattle: () => void;
  playCard: (cardUid: string, targets?: string[]) => void;
  selectAttacker: (charUid: string) => void;
  chooseDefender: (charUid: string) => void;
  endTurn: () => void;
  upgrade: (charUid: string) => void;
  skipUpgrade: () => void;
  swap: (reserveUid: string, outgoingUid: string) => boolean;
  seraphineRevive: (targetUid: string) => void;
  giveUp: () => void;
  dismissToast: () => void;
  scheduleAi: () => void;
}

let toastSeq = 0;

export const useBattleStore = create<BattleStore>((set, get) => {
  const notify = (msg: string, kind: Toast['kind'] = 'info') => {
    const id = ++toastSeq;
    set({ toast: { id, msg, kind } });
    window.setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2800);
  };

  const finishIfNeeded = (battle: BattleState) => {
    if (!battle.winner || get().recorded) return;
    const result = battle.winner === 'p1' ? 'win' : 'loss';
    const winnerName = battle.winner === 'p1' ? battle.p1.name : battle.p2.name;
    useProfileStore.getState().recordBattle({
      id: battle.id,
      mode: battle.mode,
      difficulty: battle.difficulty,
      result,
      winnerName,
      opponentName: battle.p2.name,
      rounds: battle.round,
      turns: battle.p1.turnCount + battle.p2.turnCount,
      durationMs: Date.now() - battle.startedAt,
      date: Date.now(),
      playerTeam: battle.p1.characters.map((c) => c.charId),
      opponentTeam: battle.p2.characters.map((c) => c.charId),
    });
    set({ recorded: true });
  };

  let schedule: () => void = () => {};

  const aiStep = () => {
    const s = get();
    const b = s.battle;
    if (!b || b.winner || !b.p2.isAI) return;
    if (b.turn !== 'p2' || b.phase !== 'main' || b.pending) return;

    // Seraphine emergency revive
    if (!s.aiReviveUsed) {
      const rev = canSeraphineRevive(b, 'p2');
      if (rev.ok) {
        const target = aiPickReviveTarget(b, 'p2');
        if (target) {
          const nb = cloneState(b);
          const r = engineSeraphineRevive(nb, 'p2', target);
          if (r.ok) {
            set({ battle: nb, aiReviveUsed: true });
            finishIfNeeded(nb);
            schedule();
            return;
          }
        }
      }
    }

    const limit = b.difficulty === 'easy' ? 1 : b.difficulty === 'normal' ? 3 : 5;
    if (s.aiCards < limit) {
      const pick = aiPickCard(b, 'p2');
      if (pick) {
        const nb = cloneState(b);
        const r = enginePlayCard(nb, 'p2', pick.uid, pick.targets);
        if (r.ok) {
          set({ battle: nb, aiCards: s.aiCards + 1 });
          finishIfNeeded(nb);
          schedule();
          return;
        }
      }
    }

    if (!s.aiSwapped) {
      const sw = aiPickSwap(b, 'p2');
      if (sw) {
        const nb = cloneState(b);
        const r = deployReserve(nb, 'p2', sw.reserveUid, sw.outgoingUid);
        if (r.ok) {
          set({ battle: nb, aiSwapped: true });
          finishIfNeeded(nb);
          schedule();
          return;
        }
      }
    }

    if (!b.p2.attackUsed) {
      const attacker = aiPickAttacker(b, 'p2');
      if (attacker) {
        const nb = cloneState(b);
        const r = beginAttack(nb, 'p2', attacker);
        if (r.ok) {
          set({ battle: nb });
          schedule();
          return;
        }
      }
    }

    const nb = cloneState(b);
    engineEndTurn(nb);
    set({ battle: nb, aiCards: 0, aiSwapped: false });
    finishIfNeeded(nb);
    schedule();
  };

  schedule = () => {
    const s = get();
    const b = s.battle;
    if (!b || b.winner || !b.p2.isAI) return;
    if (b.turn !== 'p2' || b.phase !== 'main' || b.pending) return;
    if (s.aiTimer) return;
    const timer = window.setTimeout(() => {
      set({ aiTimer: null });
      aiStep();
    }, 780);
    set({ aiTimer: timer });
  };

  return {
    battle: null,
    toast: null,
    recorded: false,
    aiCards: 0,
    aiSwapped: false,
    aiReviveUsed: false,
    aiTimer: null,

    startBattle: (config) => {
      if (get().aiTimer) window.clearTimeout(get().aiTimer!);
      const battle = createBattle(config, getGameData());
      set({
        battle,
        recorded: false,
        aiCards: 0,
        aiSwapped: false,
        aiReviveUsed: false,
        aiTimer: null,
        toast: null,
      });
      finishIfNeeded(battle);
      schedule();
    },

    clearBattle: () => {
      if (get().aiTimer) window.clearTimeout(get().aiTimer!);
      set({ battle: null, aiTimer: null, toast: null, recorded: false });
    },

    playCard: (cardUid, targets = []) => {
      const b = get().battle;
      if (!b) return;
      const side = b.turn;
      const nb = cloneState(b);
      const r = enginePlayCard(nb, side, cardUid, targets);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể sử dụng lá bài này.', 'error');
        return;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    selectAttacker: (charUid) => {
      const b = get().battle;
      if (!b) return;
      const side = b.turn;
      const nb = cloneState(b);
      const r = beginAttack(nb, side, charUid);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể tấn công.', 'error');
        return;
      }
      const defSide = otherSide(side);
      if (nb.pending?.kind === 'defender' && nb[defSide].isAI) {
        const pick = aiPickDefender(nb);
        if (pick) {
          const r2 = chooseDefender(nb, pick);
          if (!r2.ok) notify(r2.reason ?? 'Lỗi khi chọn phòng thủ.', 'error');
        }
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    chooseDefender: (charUid) => {
      const b = get().battle;
      if (!b) return;
      const nb = cloneState(b);
      const r = chooseDefender(nb, charUid);
      if (!r.ok) {
        notify(r.reason ?? 'Mục tiêu phòng thủ không hợp lệ.', 'error');
        return;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    endTurn: () => {
      const b = get().battle;
      if (!b) return;
      const nb = cloneState(b);
      engineEndTurn(nb);
      set({ battle: nb, aiCards: 0, aiSwapped: false });
      finishIfNeeded(nb);
      schedule();
    },

    upgrade: (charUid) => {
      const b = get().battle;
      if (!b) return;
      const nb = cloneState(b);
      const r = applyUpgrade(nb, b.turn, charUid);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể nâng cấp.', 'error');
        return;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    skipUpgrade: () => {
      const b = get().battle;
      if (!b) return;
      const nb = cloneState(b);
      const r = engineSkipUpgrade(nb, b.turn);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể bỏ qua nâng cấp.', 'error');
        return;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    swap: (reserveUid, outgoingUid) => {
      const b = get().battle;
      if (!b) return false;
      const nb = cloneState(b);
      const r = deployReserve(nb, b.turn, reserveUid, outgoingUid);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể thay nhân vật.', 'error');
        return false;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
      return true;
    },

    seraphineRevive: (targetUid) => {
      const b = get().battle;
      if (!b) return;
      const nb = cloneState(b);
      const r = engineSeraphineRevive(nb, b.turn, targetUid);
      if (!r.ok) {
        notify(r.reason ?? 'Không thể hồi sinh.', 'error');
        return;
      }
      set({ battle: nb });
      finishIfNeeded(nb);
      schedule();
    },

    giveUp: () => {
      const b = get().battle;
      if (!b || b.winner) return;
      const nb = cloneState(b);
      nb.winner = otherSide(nb.turn);
      nb.winReason = 'Đối thủ bỏ cuộc.';
      nb.phase = 'gameOver';
      nb.pending = null;
      nb.log.push({
        id: ++nb.logSeq,
        round: nb.round,
        side: null,
        text: `${nb.turn === 'p1' ? nb.p1.name : nb.p2.name} đã bỏ cuộc.`,
        type: 'system',
      });
      set({ battle: nb });
      finishIfNeeded(nb);
    },

    dismissToast: () => set({ toast: null }),
    scheduleAi: schedule,
  };
});
