import type { BattleState, CardData, CharacterInstance, Difficulty, Op, Side } from './types';
import {
  alive,
  canPlayCard,
  cardDataOf,
  charDataOf,
  effectiveHp,
  findCharByData,
  mainOf,
  otherSide,
} from './battle';

const rand = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function numAmt(op: Op, owner: CharacterInstance): number {
  const amt = 'amt' in op ? op.amt : undefined;
  if (!amt) return 0;
  switch (amt.k) {
    case 'num':
      return amt.v;
    case 'shieldSelf':
      return owner.shield;
    case 'shieldSelfHalfUp':
      return Math.ceil(owner.shield / 2);
    case 'atkSelf':
      return owner.atk;
    case 'halfAtkSelf':
      return Math.ceil(owner.atk / 2);
    default:
      return 0;
  }
}

function cardScore(state: BattleState, side: Side, card: CardData, owner: CharacterInstance, diff: Difficulty): number {
  const st = state[side];
  const enemies = alive(state[otherSide(side)]);
  const allies = alive(st);
  let score = 0;
  const lowHp = allies.some((c) => c.hp / c.maxHp < 0.55);
  const veryLow = st.hp / state.rules.playerHp < 0.35;

  for (const op of card.ops) {
    switch (op.t) {
      case 'damage': {
        let dmg = numAmt(op, owner);
        if (op.hits) dmg *= op.hits;
        if (op.sel === 'allEnemiesAlive') dmg *= Math.max(1, enemies.length);
        score += Math.min(dmg, 14) * 1.7;
        const weakest = [...enemies].sort((a, b) => effectiveHp(a) - effectiveHp(b))[0];
        if (weakest && dmg >= effectiveHp(weakest)) score += 22;
        break;
      }
      case 'destroy':
        score += op.sel === 'allEnemiesAlive' ? 200 : 90;
        break;
      case 'heal': {
        const amt = numAmt(op, owner);
        const count = op.sel === 'allAlliesAlive' || op.sel === 'allAllies' ? Math.max(1, allies.length) : 1;
        const missing = allies.reduce((s, c) => s + (c.maxHp - c.hp), 0);
        score += Math.min(amt * count, Math.max(missing, 1)) * (lowHp ? 2.2 : 1.1);
        if (veryLow) score += 4;
        break;
      }
      case 'fullHealAll':
        score += lowHp ? 34 : 12;
        break;
      case 'shield': {
        const amt = numAmt(op, owner);
        const count = op.sel === 'allAlliesAlive' ? Math.max(1, allies.length) : 1;
        score += Math.min(amt * count, 14) * 0.9;
        break;
      }
      case 'buffAtk':
        score += numAmt(op, owner) * 1.1;
        break;
      case 'spendAllHumorToAtk':
        score += (findCharByData(st, 'hanabi')?.humor ?? 0) * 1.1;
        break;
      case 'summonLong':
        score += st.long ? (st.long.level < 2 ? 10 : 3) : 15;
        break;
      case 'negateStance':
        score += st.characters.some((c) => c.charId === 'hanabi' && c.alive && c.inBattle) ? 8 : 2;
        break;
      case 'quickStance':
        score += 4;
        break;
      case 'sp':
        score += numAmt(op, owner) * 1.2;
        break;
      case 'nextTurnSp':
        score += numAmt(op, owner) * 0.8;
        break;
      case 'draw':
        score += 2.5;
        break;
      case 'slash':
        score += owner.atk * (op.times ?? 1) * 1.4;
        break;
      case 'attackWith':
        score += owner.atk * (op.times ?? 1) * (op.attacker === 'both' ? 2.2 : 1.4);
        break;
      case 'revive':
        score += 34;
        break;
      case 'milktea':
        score += numAmt(op, owner) * 0.7;
        break;
      case 'humor':
        score += numAmt(op, owner) * 0.5;
        break;
      case 'grace':
        score += numAmt(op, owner) * 0.6;
        break;
      case 'regenTeam':
        score += numAmt(op, owner) * 3;
        break;
      default:
        score += 1;
    }
  }

  if (card.requires?.minSlash && owner.slashCount >= card.requires.minSlash) score += 18;
  score -= card.cost * 0.55;
  if (diff === 'easy') score *= 0.6;
  return score;
}

export function aiPickCard(state: BattleState, side: Side): { uid: string; targets: string[] } | null {
  const st = state[side];
  const diff = state.difficulty;
  if (diff === 'easy' && Math.random() < 0.45) return null;
  const options: { uid: string; targets: string[]; score: number; card: CardData }[] = [];
  for (const inst of st.hand) {
    const check = canPlayCard(state, side, inst.uid);
    if (!check.ok) continue;
    const card = cardDataOf(state, inst.cardId);
    if (!card) continue;
    const owner = findCharByData(st, inst.charId);
    if (!owner) continue;
    const targets = aiPickTargets(state, side, card, owner, diff);
    options.push({ uid: inst.uid, targets, score: cardScore(state, side, card, owner, diff), card });
  }
  if (!options.length) return null;
  options.sort((a, b) => b.score - a.score);
  const threshold = diff === 'easy' ? 9 : diff === 'normal' ? 4 : 1.5;
  const best = options[0];
  if (best.score < threshold) return null;
  if (diff === 'easy' && Math.random() < 0.25) return rand(options);
  return { uid: best.uid, targets: best.targets };
}

export function aiPickTargets(
  state: BattleState,
  side: Side,
  card: CardData,
  owner: CharacterInstance,
  diff: Difficulty,
): string[] {
  const st = state[side];
  const enemies = alive(state[otherSide(side)]);
  const allies = alive(st);
  const healOrShield = card.ops.some((o) => o.t === 'heal' || o.t === 'shield');
  const buff = card.ops.some((o) => o.t === 'buffAtk' || o.t === 'spendAllHumorToAtk');
  const chosen: string[] = [];

  if (card.targeting === 'enemy') {
    let pool = [...enemies].sort((a, b) => effectiveHp(a) - effectiveHp(b));
    if (diff === 'easy') {
      chosen.push(rand(enemies).uid);
    } else if (diff === 'normal') {
      chosen.push((pool[0] ?? enemies[0])?.uid);
    } else {
      const src = card.ops.find((o) => o.t === 'damage');
      const dmg = src ? numAmt(src, owner) : owner.atk;
      const lethal = pool.find((c) => effectiveHp(c) <= dmg);
      if (lethal) chosen.push(lethal.uid);
      else {
        const support = pool.find((c) => c.charId === 'seraphine' || c.charId === 'hanabi');
        chosen.push((support ?? pool[0] ?? enemies[0])?.uid);
      }
    }
  } else if (card.targeting === 'ally') {
    let pool = [...allies];
    if (healOrShield && !buff) {
      pool.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      if (diff === 'easy') chosen.push(rand(allies).uid);
      else chosen.push(pool[0].uid);
    } else if (buff) {
      pool.sort((a, b) => b.atk - a.atk);
      if (diff === 'easy') chosen.push(rand(allies).uid);
      else chosen.push(pool[0].uid);
    } else if (allies.length) {
      chosen.push(rand(allies).uid);
    }
  } else if (card.targeting === 'twoAllies') {
    const pool = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (pool[0]) chosen.push(pool[0].uid);
    if (pool[1]) chosen.push(pool[1].uid);
  } else if (card.targeting === 'deadAlly') {
    const dead = st.characters.find((c) => !c.alive && c.inBattle);
    if (dead) chosen.push(dead.uid);
  }
  return chosen.filter(Boolean);
}

export function aiPickDefender(state: BattleState): string | undefined {
  const st = state.p2;
  const pool = alive(st);
  if (!pool.length) return undefined;
  const diff = state.difficulty;
  if (diff === 'easy') return rand(pool).uid;
  const main = mainOf(st);
  const scored = [...pool].sort((a, b) => {
    const sa = effectiveHp(a) + a.atk * 0.5;
    const sb = effectiveHp(b) + b.atk * 0.5;
    return sb - sa;
  });
  if (diff === 'normal') return scored[0].uid;
  if (main && main.alive && main.hp > main.maxHp * 0.5 && pool.length > 1) {
    return scored.find((c) => c.uid !== main.uid)?.uid ?? scored[0].uid;
  }
  return scored[0].uid;
}

export function aiPickAttacker(state: BattleState, side: Side): string | undefined {
  const pool = alive(state[side]);
  if (!pool.length) return undefined;
  if (state.difficulty === 'easy') return rand(pool).uid;
  return [...pool].sort((a, b) => b.atk - a.atk)[0].uid;
}

export function aiPickReviveTarget(state: BattleState, side: Side): string | undefined {
  const st = state[side];
  const dead = st.characters.filter((c) => !c.alive && c.inBattle);
  if (!dead.length) return undefined;
  const priority = ['seraphine', 'march7', 'danheng', 'hanabi'];
  dead.sort((a, b) => priority.indexOf(a.charId) - priority.indexOf(b.charId));
  return dead[0].uid;
}

export function aiPickSwap(
  state: BattleState,
  side: Side,
): { reserveUid: string; outgoingUid: string } | null {
  const st = state[side];
  const reserve = st.characters.find((c) => c.role === 'reserve' && c.alive);
  if (!reserve) return null;
  const field = st.characters.filter((c) => c.inBattle);
  const dead = field.find((c) => !c.alive);
  if (dead) return { reserveUid: reserve.uid, outgoingUid: dead.uid };
  if (st.sp >= state.rules.swapCost + 2) {
    const weak = [...field].filter((c) => c.alive).sort((a, b) => effectiveHp(a) - effectiveHp(b))[0];
    if (weak && weak.role !== 'main' && effectiveHp(weak) < 6) {
      return { reserveUid: reserve.uid, outgoingUid: weak.uid };
    }
  }
  return null;
}

export function aiSummary(state: BattleState): string {
  const enemies = alive(state.p1).map((c) => charDataOf(state, c.charId).name);
  return enemies.length ? `Đối thủ còn: ${enemies.join(', ')}` : 'Không còn mục tiêu.';
}
