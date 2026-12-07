import type {
  Amt,
  BattleConfig,
  BattleEvent,
  BattleState,
  CardData,
  CardInstance,
  CharacterData,
  CharacterInstance,
  DeckCounts,
  GameData,
  Op,
  Role,
  Sel,
  Side,
  SideState,
  TargetKind,
} from './types';

let SEQ = 0;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${(++SEQ).toString(36)}_${Math.random()
  .toString(36)
  .slice(2, 6)}`;

export const otherSide = (s: Side): Side => (s === 'p1' ? 'p2' : 'p1');

export const cloneState = (s: BattleState): BattleState => structuredClone(s);

const rand = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ─── lookup ────────────────────────────────────────────────────────────────
export const charDataOf = (state: BattleState, charId: string): CharacterData =>
  state.data.characters.find((c) => c.id === charId)!;

export const cardDataOf = (state: BattleState, cardId: string): CardData =>
  state.data.cards.find((c) => c.id === cardId)!;

export const findChar = (state: BattleState, charUid: string): CharacterInstance | undefined => {
  for (const side of ['p1', 'p2'] as Side[]) {
    const c = state[side].characters.find((x) => x.uid === charUid);
    if (c) return c;
  }
  return undefined;
};

export const sideOfChar = (state: BattleState, c: CharacterInstance): SideState => state[c.side];

export const alive = (st: SideState) => st.characters.filter((c) => c.alive && c.inBattle);
export const fieldChars = (st: SideState) => st.characters.filter((c) => c.inBattle);
export const mainOf = (st: SideState) => st.characters.find((c) => c.role === 'main');
export const findCharByData = (st: SideState, charId: string) =>
  st.characters.find((c) => c.charId === charId);
export const hanabiOf = (st: SideState) =>
  st.characters.find((c) => c.charId === 'hanabi' && c.alive && c.inBattle);
export const marchOf = (st: SideState) =>
  st.characters.find((c) => c.charId === 'march7' && c.alive && c.inBattle);
export const seraphineOf = (st: SideState) =>
  st.characters.find((c) => c.charId === 'seraphine' && c.alive && c.inBattle);

export const cardOwner = (state: BattleState, side: Side, inst: CardInstance) =>
  sideOfChar(state, state[side].characters.find((c) => c.charId === inst.charId)!);

// ─── events / log ──────────────────────────────────────────────────────────
function ev(state: BattleState, e: Omit<BattleEvent, 'id'>) {
  state.events.push({ ...e, id: ++state.eventSeq });
  if (state.events.length > 80) state.events.splice(0, state.events.length - 80);
}

function log(state: BattleState, text: string, type: BattleState['log'][number]['type'] = 'info', side: Side | null = null) {
  state.log.push({ id: ++state.logSeq, round: state.round, side, text, type });
  if (state.log.length > 300) state.log.splice(0, state.log.length - 300);
}

// ─── setup ─────────────────────────────────────────────────────────────────
const ROLES: Role[] = ['main', 'support1', 'support2', 'reserve'];

function makeChar(
  state: BattleState,
  side: Side,
  charId: string,
  role: Role,
  deckCounts: DeckCounts,
): CharacterInstance {
  const d = charDataOf(state, charId);
  const hp = charId === 'march7' ? state.rules.marchHp : d.baseHp;
  const cardQty: DeckCounts = {};
  for (const card of state.data.cards) {
    if (card.charId !== charId || card.enabled === false) continue;
    const qty = Math.max(0, Math.floor(Number(deckCounts[card.id] ?? 0)));
    if (qty > 0) cardQty[card.id] = qty;
  }
  const isMain = role === 'main';
  return {
    uid: uid('ch'),
    charId,
    side,
    role,
    battlePosition: role,
    isMainCharacter: isMain,
    mainSkillUnlocked: isMain,
    upgraded: false,
    hp,
    maxHp: hp,
    atk: d.baseAtk,
    baseHp: hp,
    baseAtk: d.baseAtk,
    permHp: 0,
    permAtk: 0,
    shield: 0,
    alive: true,
    inBattle: role !== 'reserve',
    reviveIn: 0,
    humor: 0,
    grace: 0,
    milktea: 0,
    slashCount: 0,
    slashThreshold: 7,
    milkteaLinked: false,
    linkAtk: 0,
    linkHp: 0,
    negateStance: false,
    quickStance: false,
    graceReviveUsed: false,
    onceUsed: {},
    debuffs: 0,
    cardIds: Object.keys(cardQty),
    cardQty,
    art: d.art,
  };
}

function makeSide(
  state: BattleState,
  side: Side,
  name: string,
  isAI: boolean,
  team: string[],
  deckCounts: DeckCounts,
): SideState {
  const chars = team
    .slice(0, 4)
    .map((charId, i) => makeChar(state, side, charId, ROLES[i] ?? 'reserve', deckCounts));
  const deckCards: CardInstance[] = [];
  for (const c of chars.filter((x) => x.inBattle)) {
    for (const cardId of c.cardIds) {
      for (let i = 0; i < (c.cardQty[cardId] ?? 0); i++) {
        deckCards.push({ uid: uid('cd'), cardId, charId: c.charId });
      }
    }
  }
  return {
    side,
    name,
    isAI,
    hp: state.rules.playerHp,
    sp: 0,
    spMax: state.rules.spCap,
    spGranted: 0,
    spBonusNext: 0,
    deck: shuffle(deckCards),
    hand: [],
    graveyard: [],
    characters: chars,
    turnCount: 0,
    upgradesLeft: 0,
    upgradesUsed: 0,
    attackUsed: false,
    long: null,
    regen: [],
    spTrickle: [],
    doubleMilkteaTurns: 0,
    shared: false,
  };
}

export function createBattle(config: BattleConfig, data: GameData): BattleState {
  const state: BattleState = {
    id: uid('bt'),
    mode: config.mode,
    difficulty: config.difficulty,
    rules: { ...config.rules },
    turn: 'p1',
    round: 0,
    phase: 'main',
    p1: null as unknown as SideState,
    p2: null as unknown as SideState,
    log: [],
    events: [],
    eventSeq: 0,
    logSeq: 0,
    winner: null,
    winReason: null,
    pending: null,
    startedAt: Date.now(),
    data,
  };
  state.p1 = makeSide(state, 'p1', config.playerName, false, config.playerTeam, config.playerDeck);
  state.p2 = makeSide(
    state,
    'p2',
    config.opponentName,
    config.mode === 'practice' || config.mode === 'custom',
    config.opponentTeam,
    config.opponentDeck,
  );
  if (config.mode === 'friendly' || config.mode === 'sandbox') state.p2.isAI = false;

  log(state, 'Trận chiến bắt đầu. 30 HP mỗi bên, 4 nhân vật mỗi đội.', 'system');

  for (const s of ['p1', 'p2'] as Side[]) {
    drawCards(state, state[s], state.rules.handDrawStart, true);
    runPassives(state, s, 'battleStart');
  }

  startTurn(state, 'p1');
  return state;
}

// ─── resources ─────────────────────────────────────────────────────────────
export function refreshSpMax(state: BattleState, st: SideState) {
  const bonus = hanabiOf(st) ? 10 : state.rules.spCap;
  st.spMax = Math.max(state.rules.spCap, bonus);
  st.sp = Math.min(st.sp, st.spMax);
}

export function gainSp(state: BattleState, st: SideState, amount: number) {
  if (amount <= 0) return;
  const before = st.sp;
  st.sp = Math.min(st.spMax, st.sp + amount);
  if (st.sp !== before) ev(state, { type: 'sp', side: st.side, amount: st.sp - before });
}

export function drawCards(state: BattleState, st: SideState, n: number, silent = false) {
  const cards: CardInstance[] = [];
  for (let i = 0; i < n; i++) {
    if (st.deck.length === 0) {
      if (!silent) log(state, `${st.name} không còn bài để rút.`, 'info', st.side);
      break;
    }
    const card = st.deck.pop()!;
    st.hand.push(card);
    cards.push(card);
  }
  if (cards.length > 0) {
    ev(state, { type: 'draw', side: st.side, amount: cards.length, cards });
    if (!silent) log(state, `${st.name} rút ${cards.length} lá bài.`, 'info', st.side);
  }
}

// ─── amounts & targets ─────────────────────────────────────────────────────
function amountVal(amt: Amt, source?: CharacterInstance): number {
  switch (amt.k) {
    case 'num':
      return amt.v;
    case 'shieldSelf':
      return source?.shield ?? 0;
    case 'shieldSelfHalfUp':
      return Math.ceil((source?.shield ?? 0) / 2);
    case 'atkSelf':
      return source?.atk ?? 0;
    case 'halfAtkSelf':
      return Math.ceil((source?.atk ?? 0) / 2);
    default:
      return 0;
  }
}

interface OpContext {
  source?: CharacterInstance;
  chosenUids: string[];
  depth: number;
}

function resolveSel(state: BattleState, side: Side, sel: Sel, ctx: OpContext): CharacterInstance[] {
  const st = state[side];
  const enemy = state[otherSide(side)];
  const src = ctx.source;
  switch (sel) {
    case 'self':
      return src && src.alive && src.inBattle ? [src] : [];
    case 'mainSelf': {
      const m = src && (src.role === 'main' || src.mainSkillUnlocked) ? src : mainOf(st);
      return m && m.alive && m.inBattle ? [m] : [];
    }
    case 'chosen':
      return ctx.chosenUids
        .map((id) => findChar(state, id))
        .filter((c): c is CharacterInstance => !!c && c.alive && c.inBattle);
    case 'allAlliesAlive':
    case 'allAllies':
      return alive(st);
    case 'allEnemiesAlive':
      return alive(enemy);
    case 'randomEnemy': {
      const pool = alive(enemy);
      return pool.length ? [rand(pool)] : [];
    }
    case 'milkteaAlly': {
      const c = alive(st).find((x) => x.milkteaLinked);
      return c ? [c] : [];
    }
    case 'allyOther': {
      const pool = alive(st).filter((c) => c.uid !== src?.uid);
      return pool.length ? [rand(pool)] : [];
    }
    case 'deadAlly':
      return st.characters.filter((c) => !c.alive && c.inBattle);
    default:
      return [];
  }
}

// ─── healing / shield / death ──────────────────────────────────────────────
function gainGrace(state: BattleState, source?: CharacterInstance) {
  if (!source || source.charId !== 'seraphine' || !source.alive) return;
  const before = source.grace;
  source.grace = Math.min(10, source.grace + 1);
  if (source.grace !== before) ev(state, { type: 'buff', side: source.side, charUid: source.uid, amount: 1, text: 'Ân điển' });
}

export function healChar(state: BattleState, c: CharacterInstance, amount: number, source?: CharacterInstance) {
  if (!c.alive || !c.inBattle || amount <= 0) return 0;
  const actual = Math.min(amount, c.maxHp - c.hp);
  if (actual <= 0) return 0;
  c.hp += actual;
  ev(state, { type: 'heal', side: c.side, charUid: c.uid, sourceUid: source?.uid, amount: actual });
  log(state, `${charDataOf(state, c.charId).name} hồi ${actual} HP.`, 'info', c.side);
  gainGrace(state, source);
  return actual;
}

export function addShield(state: BattleState, c: CharacterInstance, amount: number, cap = Number.POSITIVE_INFINITY) {
  if (!c.alive || !c.inBattle || amount <= 0) return;
  const before = c.shield;
  c.shield = Math.min(cap, c.shield + amount);
  const gained = c.shield - before;
  if (gained > 0) {
    ev(state, { type: 'shield', side: c.side, charUid: c.uid, amount: gained });
  }
}

function reviveDelay(state: BattleState, round: number) {
  const t = state.rules.reviveTurns;
  if (round <= 2) return t.upTo2;
  if (round <= 4) return t.upTo4;
  if (round <= 6) return t.upTo6;
  return t.else;
}

export function killChar(state: BattleState, c: CharacterInstance, direct = false) {
  if (!c.alive) return;
  c.alive = false;
  c.hp = 0;
  c.shield = 0;
  c.negateStance = false;
  c.quickStance = false;
  c.debuffs = 0;
  c.reviveIn = reviveDelay(state, state.round);
  if (c.milkteaLinked) {
    c.milkteaLinked = false;
    c.atk -= c.linkAtk;
    c.maxHp -= c.linkHp;
    c.linkAtk = 0;
    c.linkHp = 0;
  }
  c.atk = c.baseAtk + c.permAtk;
  c.maxHp = c.baseHp + c.permHp;
  ev(state, { type: 'death', side: c.side, charUid: c.uid });
  log(
    state,
    `${charDataOf(state, c.charId).name} bị hạ gục${direct ? '' : ''}. Hồi sinh sau ${c.reviveIn} lượt của chủ sở hữu.`,
    'death',
    c.side,
  );
  if (mainOf(state[c.side])?.uid === c.uid) {
    const stillAlive = alive(state[c.side]);
    if (stillAlive.length) log(state, `${stillAlive[0] ? charDataOf(state, stillAlive[0].charId).name : ''} đang giữ tuyến.`, 'info', c.side);
  }
}

export function reviveChar(state: BattleState, c: CharacterInstance, hpPct = 1) {
  c.alive = true;
  c.atk = c.baseAtk + c.permAtk;
  c.maxHp = c.baseHp + c.permHp;
  c.hp = hpPct >= 1 ? c.maxHp : Math.max(1, Math.floor(c.maxHp * hpPct));
  c.shield = 0;
  c.reviveIn = 0;
  c.debuffs = 0;
  ev(state, { type: 'revive', side: c.side, charUid: c.uid });
  log(state, `${charDataOf(state, c.charId).name} hồi sinh với ${c.hp} HP.`, 'revive', c.side);
}

export function dealDamage(
  state: BattleState,
  target: CharacterInstance | undefined,
  amount: number,
  source?: CharacterInstance,
  depth = 0,
) {
  if (!target || !target.alive || !target.inBattle || amount <= 0 || state.winner) return 0;
  let remaining = Math.round(amount);
  let shieldLost = 0;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
    shieldLost = absorbed;
    ev(state, { type: 'shield', side: target.side, charUid: target.uid, amount: -absorbed });
  }
  if (remaining > 0) {
    target.hp -= remaining;
    ev(state, { type: 'damage', side: target.side, charUid: target.uid, sourceUid: source?.uid, amount: remaining });
    log(
      state,
      `${charDataOf(state, target.charId).name} nhận ${remaining} sát thương${source ? ` từ ${charDataOf(state, source.charId).name}` : ''}.`,
      'attack',
      target.side,
    );
    if (target.hp <= 0) {
      const overkill = -target.hp;
      const st = state[target.side];
      if (state.rules.overkillToPlayer && overkill > 0) {
        st.hp = Math.max(0, st.hp - overkill);
        log(state, `Sát thương dư ${overkill} trừ vào HP người chơi (${st.hp} còn lại).`, 'attack', target.side);
      }
      killChar(state, target);
    }
  }
  if (shieldLost > 0 && !state.winner) triggerShieldLost(state, target.side, depth);
  if (!state.winner) checkWin(state);
  return remaining + shieldLost;
}

function triggerShieldLost(state: BattleState, side: Side, depth: number) {
  if (depth > 2) return;
  const st = state[side];
  if (!st.long) return;
  const lvl = st.long.level;
  const dmg = lvl >= 2 ? 5 : 2;
  const times = st.long.echo ? 2 : 1;
  for (let i = 0; i < times; i++) {
    const pool = alive(state[otherSide(side)]);
    if (!pool.length) break;
    const victim = rand(pool);
    log(state, `Long phản phệ ${dmg} sát thương lên ${charDataOf(state, victim.charId).name}.`, 'attack', side);
    dealDamage(state, victim, dmg, undefined, depth + 1);
  }
}

// ─── milktea & slash ───────────────────────────────────────────────────────
export function addMilktea(state: BattleState, side: Side, amount: number) {
  const march = marchOf(state[side]);
  if (!march) return;
  const mult = state[side].doubleMilkteaTurns > 0 ? 2 : 1;
  march.milktea += amount * mult;
  ev(state, { type: 'buff', side, charUid: march.uid, amount: amount * mult, text: 'Milktea' });
  log(state, `Milktea: ${march.milktea}/${march.slashThreshold} (Chém ${march.slashCount} lần).`, 'info', side);
  let guard = 0;
  while (march.milktea >= march.slashThreshold && guard++ < 10) {
    march.milktea -= march.slashThreshold;
    performSlash(state, side, undefined, 1, march);
  }
}

export function performSlash(
  state: BattleState,
  side: Side,
  target?: CharacterInstance,
  times = 1,
  source?: CharacterInstance,
) {
  const march = source && source.charId === 'march7' ? source : marchOf(state[side]);
  if (!march) return;
  for (let i = 0; i < times; i++) {
    if (!march.alive || state.winner) break;
    let t = target && target.alive && target.inBattle ? target : undefined;
    if (!t) {
      const pool = alive(state[otherSide(side)]);
      if (!pool.length) break;
      t = rand(pool);
    }
    march.slashCount += 1;
    ev(state, { type: 'slash', side, charUid: march.uid });
    log(state, `Chém! Trà Yên lao vào ${charDataOf(state, t.charId).name} (${march.atk} sát thương). Tổng ${march.slashCount} lần Chém.`, 'attack', side);
    dealDamage(state, t, march.atk, march);
  }
}

function onLinkedAllyAction(state: BattleState, actor: CharacterInstance) {
  if (!actor.milkteaLinked || !actor.alive) return;
  if (!marchOf(state[actor.side])) return;
  addMilktea(state, actor.side, 1);
}

export function attackWith(state: BattleState, side: Side, source: CharacterInstance, attacker: 'self' | 'milkteaAlly' | 'both', target?: CharacterInstance, times = 1) {
  const partner = alive(state[side]).find((c) => c.milkteaLinked);
  for (let i = 0; i < times; i++) {
    if (state.winner) break;
    const pool = target && target.alive ? [target] : alive(state[otherSide(side)]);
    if (!pool.length) break;
    const t = rand(pool);
    if ((attacker === 'self' || attacker === 'both') && source.alive) {
      log(state, `Trà Yên tấn công ${charDataOf(state, t.charId).name} (${source.atk}).`, 'attack', side);
      ev(state, { type: 'combat', side, charUid: source.uid });
      dealDamage(state, t, source.atk, source);
      if (source.milkteaLinked) onLinkedAllyAction(state, source);
    }
    if ((attacker === 'milkteaAlly' || attacker === 'both') && partner && partner.alive && !state.winner) {
      const pool2 = target && target.alive && target.inBattle ? [target] : alive(state[otherSide(side)]);
      if (!pool2.length) break;
      const t2 = rand(pool2);
      log(state, `${charDataOf(state, partner.charId).name} (Trà sữa) tấn công ${charDataOf(state, t2.charId).name} (${partner.atk}).`, 'attack', side);
      dealDamage(state, t2, partner.atk, partner);
      onLinkedAllyAction(state, partner);
    }
  }
}

function summonLong(state: BattleState, side: Side, upgrade: boolean, triggerTimes: number) {
  const st = state[side];
  if (!st.long) {
    st.long = { level: 1, echo: false };
    log(state, 'Long được triệu hồi!', 'info', side);
    ev(state, { type: 'summon', side, text: 'Long' });
  } else if (upgrade && st.long.level < 2) {
    st.long.level = 2;
    log(state, 'Long được nâng cấp: 5 khiên mỗi lượt, phản phệ 5 sát thương.', 'info', side);
    ev(state, { type: 'summon', side, text: 'Long+' });
  } else if (upgrade) {
    log(state, 'Long đã ở cấp tối đa.', 'info', side);
  }
  if (triggerTimes > 1) st.long.echo = true;
  for (let i = 0; i < Math.max(1, triggerTimes); i++) triggerLongShield(state, side);
}

function triggerLongShield(state: BattleState, side: Side) {
  const st = state[side];
  if (!st.long) return;
  const amt = st.long.level >= 2 ? 5 : 2;
  for (const c of alive(st)) addShield(state, c, amt);
  log(state, `Long ban ${amt} khiên cho toàn đội.`, 'info', side);
}

// ─── passives ──────────────────────────────────────────────────────────────
function runPassives(state: BattleState, side: Side, trigger: 'battleStart' | 'turnStart' | 'turnInterval') {
  const st = state[side];
  for (const c of st.characters) {
    if (!c.alive || !c.inBattle) continue;
    const d = charDataOf(state, c.charId);
    for (const p of d.passives ?? []) {
      if (p.trigger !== trigger) continue;
      if (p.mainOnly && c.role !== 'main' && !c.mainSkillUnlocked) continue;
      if (p.ifTurnAtLeast && st.turnCount < p.ifTurnAtLeast) continue;
      if (trigger === 'turnInterval') {
        const every = p.every ?? 1;
        if (st.turnCount === 0 || st.turnCount % every !== 0) continue;
      }
      const ctx: OpContext = { source: c, chosenUids: [], depth: 0 };
      for (const op of p.ops) {
        if (state.winner) break;
        applyOp(state, side, op, ctx, c);
      }
    }
  }
}

function applyMainSkill(state: BattleState, side: Side, c: CharacterInstance) {
  const d = charDataOf(state, c.charId);
  for (const p of d.passives ?? []) {
    if (p.trigger !== 'battleStart' || !p.mainOnly) continue;
    const ctx: OpContext = { source: c, chosenUids: [], depth: 0 };
    for (const op of p.ops) applyOp(state, side, op, ctx, c);
  }
}

// ─── ops ───────────────────────────────────────────────────────────────────
function applyOp(state: BattleState, side: Side, op: Op, ctx: OpContext, source?: CharacterInstance) {
  if (state.winner) return;
  const st = state[side];
  const src = source ?? ctx.source;
  const chosen = ctx.chosenUids.map((id) => findChar(state, id)).filter((c): c is CharacterInstance => !!c);

  switch (op.t) {
    case 'damage': {
      const base = amountVal(op.amt, src);
      const targets = resolveSel(state, side, op.sel, ctx);
      const hits = op.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        for (const t of targets) {
          if (state.winner) break;
          dealDamage(state, t, base, src);
        }
      }
      break;
    }
    case 'heal': {
      const base = amountVal(op.amt, src);
      for (const t of resolveSel(state, side, op.sel, ctx)) healChar(state, t, base, src);
      break;
    }
    case 'shield': {
      const base = amountVal(op.amt, src);
      for (const t of resolveSel(state, side, op.sel, ctx)) addShield(state, t, base, op.cap);
      break;
    }
    case 'buffAtk': {
      const base = amountVal(op.amt, src);
      for (const t of resolveSel(state, side, op.sel, ctx)) {
        t.atk += base;
        ev(state, { type: 'buff', side, charUid: t.uid, amount: base, text: 'ATK' });
        log(state, `${charDataOf(state, t.charId).name} tăng ${base} ATK.`, 'info', side);
      }
      break;
    }
    case 'buffMaxHp': {
      const base = amountVal(op.amt, src);
      for (const t of resolveSel(state, side, op.sel, ctx)) {
        t.maxHp += base;
        t.hp += base;
        ev(state, { type: 'buff', side, charUid: t.uid, amount: base, text: 'HP' });
      }
      break;
    }
    case 'selfHpLoss': {
      if (src && src.alive) {
        const amount = amountVal(op.amt, src);
        dealDamage(state, src, amount, src);
      }
      break;
    }
    case 'sp':
      gainSp(state, st, amountVal(op.amt, src));
      break;
    case 'nextTurnSp':
      st.spBonusNext += amountVal(op.amt, src);
      log(state, `Nhận thêm ${amountVal(op.amt, src)} SP vào lượt sau.`, 'info', side);
      break;
    case 'humor': {
      const h = hanabiOf(st) ?? (src?.charId === 'hanabi' ? src : undefined);
      if (h) {
        const before = h.humor;
        h.humor += amountVal(op.amt, src);
        ev(state, { type: 'buff', side, charUid: h.uid, amount: h.humor - before, text: 'Hài hước' });
        log(state, `Hài hước: ${h.humor}.`, 'info', side);
      }
      break;
    }
    case 'spendHumor': {
      const h = hanabiOf(st) ?? (src?.charId === 'hanabi' ? src : undefined);
      if (h) {
        const amt = Math.min(h.humor, amountVal(op.amt, src));
        h.humor -= amt;
        log(state, `Tiêu hao ${amt} Hài hước (còn ${h.humor}).`, 'info', side);
      }
      break;
    }
    case 'spendAllHumorToAtk': {
      const h = hanabiOf(st) ?? (src?.charId === 'hanabi' ? src : undefined);
      const amt = h?.humor ?? 0;
      if (h) h.humor = 0;
      for (const t of resolveSel(state, side, op.sel, ctx)) {
        if (amt > 0) {
          t.atk += amt;
          ev(state, { type: 'buff', side, charUid: t.uid, amount: amt, text: 'ATK' });
          log(state, `${charDataOf(state, t.charId).name} nhận ${amt} ATK từ toàn bộ Hài hước.`, 'info', side);
        }
      }
      break;
    }
    case 'grace': {
      const s = seraphineOf(st) ?? (src?.charId === 'seraphine' ? src : undefined);
      if (s) {
        const before = s.grace;
        s.grace = Math.min(10, s.grace + amountVal(op.amt, src));
        ev(state, { type: 'buff', side, charUid: s.uid, amount: s.grace - before, text: 'Ân điển' });
        log(state, `Ân điển: ${s.grace}/10.`, 'info', side);
      }
      break;
    }
    case 'milktea':
      addMilktea(state, side, amountVal(op.amt, src));
      break;
    case 'milkteaLink': {
      const candidates = resolveSel(state, side, op.sel, ctx);
      const target = candidates[0];
      if (target && !target.milkteaLinked && src) {
        const atkBonus = Math.ceil(src.atk / 2);
        const hpBonus = Math.ceil(src.maxHp / 2);
        target.milkteaLinked = true;
        target.linkAtk = atkBonus;
        target.linkHp = hpBonus;
        target.atk += atkBonus;
        target.maxHp += hpBonus;
        target.hp += hpBonus;
        ev(state, { type: 'buff', side, charUid: target.uid, text: 'Trà sữa' });
        log(state, `${charDataOf(state, target.charId).name} nhận Trà sữa (+${atkBonus} ATK/+${hpBonus} HP).`, 'info', side);
      }
      break;
    }
    case 'summonLong':
      summonLong(state, side, !!op.upgrade, op.triggerTimes ?? 1);
      break;
    case 'slash':
      if (op.threshold && src && src.slashCount >= (op.threshold ?? 0) && op.lowerTo) {
        src.slashThreshold = Math.max(1, op.lowerTo);
        log(state, `Điều kiện Chém giảm xuống ${src.slashThreshold} Milktea.`, 'info', side);
      }
      performSlash(state, side, chosen[0], op.times, src);
      break;
    case 'attackWith': {
      const t = op.sel === 'chosen' ? chosen[0] : undefined;
      attackWith(state, side, src!, op.attacker, t, op.times ?? 1);
      break;
    }
    case 'shareLowCard':
      shareLowCard(state, side, src, ctx.depth);
      break;
    case 'negateStance': {
      const h = hanabiOf(st) ?? (src?.charId === 'hanabi' ? src : undefined);
      if (h) {
        h.negateStance = true;
        log(state, 'Màn Che Vô Hình được thiết lập. Sẵn sàng vô hiệu hóa đòn đánh tiếp theo.', 'info', side);
      }
      break;
    }
    case 'quickStance':
      if (src) {
        src.quickStance = true;
        log(state, 'Quick được kích hoạt. Trà Yên sẽ phản đòn khi đối thủ dùng Buff.', 'info', side);
      }
      break;
    case 'draw':
      drawCards(state, st, amountVal(op.amt, src));
      break;
    case 'revive': {
      const s = seraphineOf(st);
      if (op.graceCost) {
        if (!s || s.grace < op.graceCost) {
          log(state, 'Không đủ Ân điển để hồi sinh.', 'info', side);
          break;
        }
        s.grace -= op.graceCost;
        log(state, `Tiêu hao ${op.graceCost} Ân điển.`, 'info', side);
      }
      const t = chosen[0] ?? resolveSel(state, side, op.sel, ctx)[0];
      if (t) reviveChar(state, t, op.hpPct);
      break;
    }
    case 'destroy': {
      const targets = resolveSel(state, side, op.sel, ctx);
      for (const t of targets) {
        if (state.winner) break;
        log(state, `${charDataOf(state, t.charId).name} bị tiêu diệt trực tiếp.`, 'death', t.side);
        killChar(state, t, true);
      }
      break;
    }
    case 'cleanse': {
      const t = chosen[0] ?? resolveSel(state, side, op.sel, ctx)[0];
      if (t) {
        if (t.debuffs > 0) {
          t.debuffs = 0;
          log(state, `Xóa hiệu ứng bất lợi khỏi ${charDataOf(state, t.charId).name}.`, 'info', side);
        } else {
          log(state, `${charDataOf(state, t.charId).name} không có hiệu ứng bất lợi.`, 'info', side);
        }
      }
      break;
    }
    case 'fullHealAll': {
      for (const t of alive(st)) {
        t.hp = t.maxHp;
        ev(state, { type: 'heal', side, charUid: t.uid, amount: t.maxHp });
        if (op.shield > 0) addShield(state, t, op.shield);
      }
      log(state, 'Toàn bộ đồng minh còn sống được hồi đầy HP.', 'info', side);
      break;
    }
    case 'doubleMilktea':
      st.doubleMilkteaTurns = Math.max(st.doubleMilkteaTurns, op.turns);
      log(state, 'Lượng Milktea nhận được trong lượt này được nhân đôi.', 'info', side);
      break;
    case 'regenTeam':
      st.regen.push({ amount: amountVal(op.amt, src), turns: op.turns, sourceUid: src?.uid });
      log(state, `Toàn đội hồi ${amountVal(op.amt, src)} HP mỗi lượt trong ${op.turns} lượt.`, 'info', side);
      break;
    case 'spTrickle':
      st.spTrickle.push({ amount: amountVal(op.amt, src), turns: op.turns });
      log(state, `Hồi thêm ${amountVal(op.amt, src)} SP mỗi lượt trong ${op.turns} lượt.`, 'info', side);
      break;
    default:
      break;
  }
}

function shareLowCard(state: BattleState, side: Side, src?: CharacterInstance, depth = 0) {
  if (depth >= 1) return;
  const st = state[side];
  const partner = alive(st).find((c) => c.milkteaLinked);
  if (!partner) {
    log(state, 'Không có đồng minh nào mang hiệu ứng Trà sữa.', 'info', side);
    return;
  }
  const isOk = (inst: CardInstance) => {
    if (inst.charId !== partner.charId) return false;
    const cd = cardDataOf(state, inst.cardId);
    return !!cd && cd.enabled !== false && cd.cost <= 2 && cd.id !== 'm7_share' && cd.id !== 'm7_dual';
  };
  let inst = st.hand.find(isOk);
  if (!inst) {
    const idx = st.deck.findIndex(isOk);
    if (idx >= 0) {
      inst = st.deck.splice(idx, 1)[0];
      st.hand.push(inst);
      log(state, `Rút ${cardDataOf(state, inst.cardId).name} từ Deck cho Trà sữa.`, 'info', side);
    }
  }
  if (!inst) {
    log(state, 'Không tìm thấy lá bài 2 SP trở xuống phù hợp.', 'info', side);
    return;
  }
  log(state, `${charDataOf(state, partner.charId).name} dùng ${cardDataOf(state, inst.cardId).name} miễn phí nhờ Trà sữa.`, 'card', side);
  const targets = autoTargets(state, side, cardDataOf(state, inst.cardId));
  playCard(state, side, inst.uid, targets, { free: true, skipReaction: true, depth: depth + 1 });
}

// ─── card play ─────────────────────────────────────────────────────────────
export function validTargetUids(state: BattleState, side: Side, card: CardData): string[] {
  const st = state[side];
  const enemy = state[otherSide(side)];
  switch (card.targeting) {
    case 'ally':
      return alive(st).map((c) => c.uid);
    case 'enemy':
      return alive(enemy).map((c) => c.uid);
    case 'twoAllies':
      return alive(st).map((c) => c.uid);
    case 'deadAlly':
      return st.characters.filter((c) => !c.alive && c.inBattle).map((c) => c.uid);
    default:
      return [];
  }
}

export function autoTargets(state: BattleState, side: Side, card: CardData): string[] {
  const st = state[side];
  const enemy = state[otherSide(side)];
  const allies = alive(st);
  const chosen: string[] = [];
  const isHeal = card.ops.some((o) => o.t === 'heal' || o.t === 'shield' || o.t === 'fullHealAll');
  const isBuff = card.ops.some((o) => o.t === 'buffAtk' || o.t === 'spendAllHumorToAtk');
  if (card.targeting === 'ally' && allies.length) {
    let pool = allies;
    if (isHeal && !isBuff) pool = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    else if (isBuff) pool = [...allies].sort((a, b) => b.atk - a.atk);
    chosen.push(pool[0].uid);
  } else if (card.targeting === 'twoAllies' && allies.length) {
    const pool = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    chosen.push(pool[0].uid);
    if (pool[1]) chosen.push(pool[1].uid);
  } else if (card.targeting === 'enemy' && alive(enemy).length) {
    const pool = [...alive(enemy)].sort((a, b) => a.hp + a.shield - (b.hp + b.shield));
    chosen.push(pool[0].uid);
  } else if (card.targeting === 'deadAlly') {
    const dead = st.characters.find((c) => !c.alive && c.inBattle);
    if (dead) chosen.push(dead.uid);
  }
  return chosen;
}

export interface PlayResult {
  ok: boolean;
  reason?: string;
}

export function canPlayCard(state: BattleState, side: Side, cardUid: string): PlayResult {
  if (state.winner) return { ok: false, reason: 'Trận đấu đã kết thúc.' };
  if (state.turn !== side) return { ok: false, reason: 'Chưa đến lượt của bạn.' };
  if (state.pending) return { ok: false, reason: 'Đang chờ xử lý hành động khác.' };
  const st = state[side];
  const inst = st.hand.find((c) => c.uid === cardUid);
  if (!inst) return { ok: false, reason: 'Không tìm thấy lá bài trên tay.' };
  const card = cardDataOf(state, inst.cardId);
  if (!card || card.enabled === false) return { ok: false, reason: 'Lá bài đã bị vô hiệu hóa.' };
  const owner = findCharByData(st, inst.charId);
  if (!owner) return { ok: false, reason: 'Nhân vật sở hữu không tồn tại.' };
  if (!owner.alive) return { ok: false, reason: `${charDataOf(state, owner.charId).name} đã bị hạ gục.` };
  if (!owner.inBattle) return { ok: false, reason: 'Nhân vật dự bị không thể dùng bài khi chưa tham chiến.' };
  if (st.sp < card.cost) return { ok: false, reason: `Không đủ SP (cần ${card.cost}).` };
  const req = card.requires;
  if (req) {
    if (req.minHumor && owner.humor < req.minHumor) return { ok: false, reason: `Cần ${req.minHumor} Hài hước.` };
    if (req.minGrace && owner.grace < req.minGrace) return { ok: false, reason: `Cần ${req.minGrace} Ân điển.` };
    if (req.minSlash && owner.slashCount < req.minSlash) return { ok: false, reason: `Cần ${req.minSlash} lần Chém.` };
    if (req.needsLong && !st.long) return { ok: false, reason: 'Cần triệu hồi Long trước.' };
    if (req.needsMilkteaLink && !alive(st).some((c) => c.milkteaLinked))
      return { ok: false, reason: 'Cần đồng minh có hiệu ứng Trà sữa.' };
    if (req.oncePerBattle && owner.onceUsed[card.id]) return { ok: false, reason: 'Chỉ sử dụng một lần mỗi trận.' };
  }
  const targets = validTargetUids(state, side, card);
  if ((card.targeting === 'ally' || card.targeting === 'enemy' || card.targeting === 'deadAlly') && targets.length === 0)
    return { ok: false, reason: 'Không có mục tiêu hợp lệ.' };
  if (card.targeting === 'twoAllies' && targets.length < 2) return { ok: false, reason: 'Cần ít nhất 2 đồng minh.' };
  return { ok: true };
}

function tryNegate(state: BattleState, attackerSide: Side, card: CardData): boolean {
  if (!card.tags.includes('attack')) return false;
  const defender = state[otherSide(attackerSide)];
  const hanabi = hanabiOf(defender);
  if (!hanabi || !hanabi.negateStance || hanabi.humor < 5) return false;
  hanabi.humor -= 5;
  hanabi.negateStance = false;
  ev(state, { type: 'negate', side: defender.side, charUid: hanabi.uid });
  log(state, `Màn Che Vô Hình! ${card.name} bị vô hiệu hóa và đưa xuống Mộ.`, 'negate', defender.side);
  return true;
}

function tryQuick(state: BattleState, attackerSide: Side) {
  const defender = state[otherSide(attackerSide)];
  const march = marchOf(defender);
  if (!march || !march.quickStance) return;
  march.quickStance = false;
  const target = mainOf(state[attackerSide]);
  if (!target || !target.alive) return;
  log(state, `Phản Xạ Nhanh! Trà Yên phản đòn ${charDataOf(state, target.charId).name}.`, 'attack', defender.side);
  ev(state, { type: 'slash', side: defender.side, charUid: march.uid });
  dealDamage(state, target, march.atk, march);
  addMilktea(state, defender.side, 3);
}

export function playCard(
  state: BattleState,
  side: Side,
  cardUid: string,
  targets: string[] = [],
  opts: { free?: boolean; skipReaction?: boolean; depth?: number } = {},
): PlayResult {
  if (!opts.free) {
    const check = canPlayCard(state, side, cardUid);
    if (!check.ok) return check;
  }
  const st = state[side];
  const idx = st.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return { ok: false, reason: 'Lá bài không còn trên tay.' };
  const inst = st.hand[idx];
  const card = cardDataOf(state, inst.cardId);
  const owner = findCharByData(st, inst.charId);
  if (!card || !owner) return { ok: false, reason: 'Dữ liệu bài không hợp lệ.' };

  if (!opts.free) {
    if (tryNegate(state, side, card)) {
      st.sp -= card.cost;
      st.hand.splice(idx, 1);
      st.graveyard.push(inst);
      if (state.pending && state.pending.kind === 'target') state.pending = null;
      state.phase = 'main';
      checkWin(state);
      return { ok: true };
    }
    st.sp -= card.cost;
  }

  if (card.tags.includes('retain')) {
    // retain stays in hand
  } else {
    st.hand.splice(idx, 1);
    st.graveyard.push(inst);
  }
  if (card.requires?.oncePerBattle) owner.onceUsed[card.id] = true;

  const chosen = targets.length ? targets : autoTargets(state, side, card);
  log(state, `${st.name} sử dụng ${card.name}${card.cost ? ` (−${card.cost} SP)` : ''}.`, 'card', side);
  ev(state, { type: 'card', side, cardId: card.id, charUid: owner.uid });

  onLinkedAllyAction(state, owner);

  const ctx: OpContext = { source: owner, chosenUids: chosen, depth: opts.depth ?? 0 };
  for (const op of card.ops) {
    if (state.winner) break;
    applyOp(state, side, op, ctx, owner);
  }

  if (!opts.skipReaction && !state.winner && card.tags.includes('buff')) tryQuick(state, side);

  if (state.pending && state.pending.kind === 'target') state.pending = null;
  if (state.phase === 'targeting') state.phase = 'main';
  checkWin(state);
  return { ok: true };
}

// ─── turn flow ─────────────────────────────────────────────────────────────
export function startTurn(state: BattleState, side: Side) {
  if (state.winner) return;
  state.turn = side;
  state.phase = 'main';
  state.pending = null;
  if (side === 'p1') state.round += 1;
  const st = state[side];
  st.turnCount += 1;

  log(state, `── Lượt ${st.turnCount} của ${st.name} (Hiệp ${state.round}) ──`, 'system', side);
  ev(state, { type: 'info', side, text: 'turn' });

  // revive countdown — reserves continue counting so they can be swapped back in
  for (const c of st.characters) {
    if (c.alive || c.reviveIn <= 0) continue;
    c.reviveIn -= 1;
    if (c.reviveIn <= 0) reviveChar(state, c, 1);
    else log(state, `${charDataOf(state, c.charId).name} sẽ hồi sinh sau ${c.reviveIn} lượt.`, 'info', side);
  }

  refreshSpMax(state, st);
  const curve = state.rules.spCurve;
  const base = curve[Math.min(Math.max(0, st.turnCount - 1), curve.length - 1)] ?? state.rules.spCap;
  st.sp = 0;
  st.spGranted = Math.min(base, st.spMax);
  st.sp = Math.min(st.spMax, base + st.spBonusNext);
  ev(state, { type: 'sp', side, amount: st.sp, text: `base:${st.spGranted}` });
  log(state, `${st.name} nhận ${st.spGranted} SP cơ bản.`, 'info', side);
  if (st.spBonusNext > 0) log(state, `SP từ hiệu ứng +${st.spBonusNext}.`, 'info', side);
  st.spBonusNext = 0;

  // regen / trickle
  for (const r of st.regen) {
    for (const c of alive(st)) healChar(state, c, r.amount, r.sourceUid ? findChar(state, r.sourceUid) : undefined);
    r.turns -= 1;
  }
  st.regen = st.regen.filter((r) => r.turns > 0);
  for (const t of st.spTrickle) {
    gainSp(state, st, t.amount);
    t.turns -= 1;
  }
  st.spTrickle = st.spTrickle.filter((t) => t.turns > 0);

  if (st.long) triggerLongShield(state, side);

  runPassives(state, side, 'turnStart');
  runPassives(state, side, 'turnInterval');

  drawCards(state, st, state.rules.drawPerTurn);

  st.attackUsed = false;

  // upgrade points
  const turn = st.turnCount;
  if (state.rules.upgradeTurns.includes(turn)) {
    st.upgradesLeft += 1;
    log(state, `${st.name} nhận 1 điểm nâng cấp.`, 'upgrade', side);
    if (st.isAI) {
      const pick = pickAiUpgradeTarget(state, side);
      if (pick) applyUpgrade(state, side, pick.uid);
    } else {
      state.phase = 'upgrade';
      state.pending = { kind: 'upgrade', side };
    }
  }

  // ensure battlefield presence
  if (alive(st).length === 0) {
    const reserve = st.characters.find((c) => c.role === 'reserve' && c.alive);
    if (reserve) {
      log(state, `${st.name} buộc phải tung nhân vật dự bị vào sân.`, 'info', side);
      deployReserveInternal(state, side, reserve, undefined, true);
    }
  }

  checkWin(state);
}

export function endTurn(state: BattleState) {
  if (state.winner) return;
  if (state.pending || state.phase === 'gameOver') return;
  const side = state.turn;
  const st = state[side];
  st.doubleMilkteaTurns = 0;
  const leftover = st.sp;
  st.sp = 0;
  st.spGranted = 0;
  log(
    state,
    leftover > 0 ? `${st.name} kết thúc lượt và xóa ${leftover} SP còn lại.` : `${st.name} kết thúc lượt.`,
    'info',
    side,
  );
  startTurn(state, otherSide(side));
}

export function beginAttack(state: BattleState, side: Side, attackerUid: string): PlayResult {
  if (state.winner) return { ok: false, reason: 'Trận đấu đã kết thúc.' };
  if (state.turn !== side) return { ok: false, reason: 'Chưa đến lượt của bạn.' };
  if (state.pending) return { ok: false, reason: 'Đang chờ xử lý hành động khác.' };
  const st = state[side];
  if (st.attackUsed) return { ok: false, reason: 'Mỗi lượt chỉ được tấn công một lần.' };
  const attacker = st.characters.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.alive || !attacker.inBattle) return { ok: false, reason: 'Nhân vật không thể tấn công.' };
  const defenders = alive(state[otherSide(side)]);
  if (!defenders.length) return { ok: false, reason: 'Đối phương không còn nhân vật trên sân.' };
  state.phase = 'chooseDefender';
  state.pending = {
    kind: 'defender',
    attackerSide: side,
    attackerUid,
    validUids: defenders.map((c) => c.uid),
  };
  log(
    state,
    `${charDataOf(state, attacker.charId).name} chuẩn bị tấn công. Đối phương chọn nhân vật phòng thủ.`,
    'info',
    side,
  );
  return { ok: true };
}

export function chooseDefender(state: BattleState, defenderUid: string): PlayResult {
  const pending = state.pending;
  if (!pending || pending.kind !== 'defender') return { ok: false, reason: 'Không có đòn tấn công đang chờ.' };
  const attackerSide = pending.attackerSide;
  const st = state[attackerSide];
  const enemySt = state[otherSide(attackerSide)];
  const attacker = st.characters.find((c) => c.uid === pending.attackerUid);
  const defender = enemySt.characters.find((c) => c.uid === defenderUid);
  if (!attacker || !attacker.alive || !attacker.inBattle) return { ok: false, reason: 'Người tấn công không hợp lệ.' };
  if (!defender || !defender.alive || !defender.inBattle) return { ok: false, reason: 'Mục tiêu phòng thủ không hợp lệ.' };

  const atkA = attacker.atk;
  const atkB = defender.atk;
  log(
    state,
    `${charDataOf(state, attacker.charId).name} (${atkA} ATK) ⚔ ${charDataOf(state, defender.charId).name} (${atkB} ATK) — sát thương đồng thời.`,
    'attack',
    attackerSide,
  );
  ev(state, { type: 'combat', side: attackerSide, charUid: attacker.uid });
  ev(state, { type: 'combat', side: defender.side, charUid: defender.uid });
  st.attackUsed = true;
  state.pending = null;
  state.phase = 'main';

  dealDamage(state, defender, atkA, attacker);
  dealDamage(state, attacker, atkB, defender);

  if (attacker.milkteaLinked && attacker.alive) onLinkedAllyAction(state, attacker);
  if (defender.milkteaLinked && defender.alive) onLinkedAllyAction(state, defender);

  checkWin(state);
  if (!state.winner) {
    log(state, 'Đòn tấn công kết thúc.', 'info', attackerSide);
  }
  return { ok: true };
}

// ─── upgrades / swap / revive ──────────────────────────────────────────────
export function applyUpgrade(state: BattleState, side: Side, charUid: string): PlayResult {
  const st = state[side];
  if (st.upgradesLeft <= 0) return { ok: false, reason: 'Không còn điểm nâng cấp.' };
  const target = st.characters.find((c) => c.uid === charUid);
  if (!target || !target.alive || !target.inBattle) return { ok: false, reason: 'Không thể nâng cấp nhân vật này.' };
  if (target.upgraded) {
    return { ok: false, reason: `${charDataOf(state, target.charId).name} đã nhận nâng cấp Nhân vật chính.` };
  }
  const unlockNow = !target.mainSkillUnlocked;
  target.permHp += state.rules.upgradeHp;
  target.permAtk += state.rules.upgradeAtk;
  target.maxHp += state.rules.upgradeHp;
  target.hp += state.rules.upgradeHp;
  target.atk += state.rules.upgradeAtk;
  target.isMainCharacter = true;
  target.mainSkillUnlocked = true;
  target.upgraded = true;
  st.upgradesLeft -= 1;
  st.upgradesUsed += 1;
  state.pending = null;
  if (state.phase === 'upgrade') state.phase = 'main';
  log(
    state,
    `${charDataOf(state, target.charId).name} mở khóa Nhân vật chính vĩnh viễn: +${state.rules.upgradeHp} HP, +${state.rules.upgradeAtk} ATK, kỹ năng chính. Vị trí hiện tại không đổi.`,
    'upgrade',
    side,
  );
  ev(state, { type: 'upgrade', side, charUid: target.uid });
  if (unlockNow) applyMainSkill(state, side, target);
  refreshSpMax(state, st);
  checkWin(state);
  return { ok: true };
}

export function skipUpgrade(state: BattleState, side: Side): PlayResult {
  if (state.pending?.kind !== 'upgrade' || state.pending.side !== side) {
    return { ok: false, reason: 'Không có điểm nâng cấp đang chờ.' };
  }
  state.pending = null;
  if (state.phase === 'upgrade') state.phase = 'main';
  log(state, `${state[side].name} bỏ qua điểm nâng cấp.`, 'upgrade', side);
  return { ok: true };
}

export function pickAiUpgradeTarget(state: BattleState, side: Side): CharacterInstance | undefined {
  const pool = alive(state[side]).filter((c) => !c.upgraded);
  if (!pool.length) return undefined;
  return [...pool].sort((a, b) => b.atk + b.hp / 4 - (a.atk + a.hp / 4))[0];
}

function reserveCardsOf(reserve: CharacterInstance): CardInstance[] {
  const out: CardInstance[] = [];
  for (const [cardId, qty] of Object.entries(reserve.cardQty)) {
    for (let i = 0; i < qty; i++) out.push({ uid: uid('cd'), cardId, charId: reserve.charId });
  }
  return out;
}

function deckPoolError(state: BattleState, pool: CardInstance[]): string | undefined {
  const max = Math.max(1, state.rules.deckMax);
  if (pool.length > max) {
    return `Bộ bài sau khi thay sẽ có ${pool.length}/${max} lá. Hãy giảm bài trong Deck Builder trước.`;
  }
  const copyMax = Math.max(1, state.rules.copyMax);
  const counts: Record<string, number> = {};
  for (const c of pool) counts[c.cardId] = (counts[c.cardId] ?? 0) + 1;
  const over = Object.entries(counts).find(([, n]) => n > copyMax);
  if (over) {
    const card = cardDataOf(state, over[0]);
    return `"${card?.name ?? over[0]}" sẽ có ${over[1]}/${copyMax} bản sau khi thay — vượt giới hạn.`;
  }
  return undefined;
}

function deployReserveInternal(
  state: BattleState,
  side: Side,
  reserve: CharacterInstance,
  outgoing: CharacterInstance | undefined,
  free: boolean,
): PlayResult {
  const st = state[side];
  if (!reserve.alive || reserve.role !== 'reserve') return { ok: false, reason: 'Nhân vật dự bị không hợp lệ.' };
  const cost = free ? 0 : state.rules.swapCost;
  if (st.sp < cost) return { ok: false, reason: `Không đủ SP (cần ${cost}, hiện có ${st.sp}).` };

  const leaving = free
    ? outgoing ?? st.characters.find((c) => c.role === 'main' && !c.alive) ?? st.characters.find((c) => c.inBattle)
    : outgoing;
  if (!free && (!leaving || leaving.role !== 'main' || !leaving.inBattle)) {
    return { ok: false, reason: 'Chỉ có thể thay nhân vật Chính hiện tại.' };
  }
  if (leaving && leaving.role === 'reserve') return { ok: false, reason: 'Không thể thay chính nhân vật dự bị.' };

  const handCount = st.hand.length;
  const recalled = [...st.deck, ...st.hand].filter((c) => c.charId !== leaving?.charId);
  const added = reserveCardsOf(reserve);
  const poolError = deckPoolError(state, [...recalled, ...added, ...st.graveyard]);
  if (poolError) return { ok: false, reason: poolError };

  st.sp -= cost;

  st.deck = shuffle([...recalled, ...added]);
  st.hand = [];
  drawCards(state, st, handCount, true);

  if (leaving) {
    leaving.role = 'reserve';
    leaving.battlePosition = 'reserve';
    leaving.inBattle = false;
    leaving.shield = 0;
    leaving.negateStance = false;
    leaving.quickStance = false;
    if (leaving.milkteaLinked) {
      leaving.milkteaLinked = false;
      leaving.atk -= leaving.linkAtk;
      leaving.maxHp -= leaving.linkHp;
      leaving.linkAtk = 0;
      leaving.linkHp = 0;
    }
  }

  const unlockPositionSkill = !reserve.mainSkillUnlocked;
  reserve.role = 'main';
  reserve.battlePosition = 'main';
  reserve.inBattle = true;
  ev(state, { type: 'swap', side, charUid: reserve.uid });
  log(
    state,
    `${charDataOf(state, reserve.charId).name} vào vị trí Chính thay ${leaving ? charDataOf(state, leaving.charId).name : 'vị trí trống'} (−${cost} SP). ${leaving ? `${charDataOf(state, leaving.charId).name} xuống Dự bị. ` : ''}Bộ bài được xáo trộn và rút lại ${handCount} lá (${st.deck.length} lá còn lại).`,
    'info',
    side,
  );
  if (unlockPositionSkill) applyMainSkill(state, side, reserve);
  checkWin(state);
  return { ok: true };
}

export function deployReserve(state: BattleState, side: Side, reserveUid: string, outgoingUid: string): PlayResult {
  if (state.winner) return { ok: false, reason: 'Trận đấu đã kết thúc.' };
  if (state.turn !== side) return { ok: false, reason: 'Chưa đến lượt của bạn.' };
  if (state.pending) return { ok: false, reason: 'Đang chờ xử lý hành động khác.' };
  const st = state[side];
  const reserve = st.characters.find((c) => c.uid === reserveUid);
  const outgoing = st.characters.find((c) => c.uid === outgoingUid);
  if (!reserve || !outgoing) return { ok: false, reason: 'Lựa chọn không hợp lệ.' };
  if (!reserve.alive) return { ok: false, reason: 'Nhân vật dự bị đã bị hạ gục.' };
  if (outgoing.role !== 'main') return { ok: false, reason: 'Chỉ có thể thay nhân vật Chính hiện tại.' };
  return deployReserveInternal(state, side, reserve, outgoing, false);
}

export function canSeraphineRevive(state: BattleState, side: Side): { ok: boolean; reason?: string; seraphine?: CharacterInstance } {
  const s = seraphineOf(state[side]);
  if (!s) return { ok: false, reason: 'Seraphine không ở trên sân.' };
  if (s.graceReviveUsed) return { ok: false, reason: 'Đã dùng khả năng hồi sinh.' };
  if (s.grace < 5) return { ok: false, reason: 'Cần 5 Ân điển.' };
  if (!state[side].characters.some((c) => !c.alive && c.inBattle)) return { ok: false, reason: 'Không có đồng minh đang chờ hồi sinh.' };
  return { ok: true, seraphine: s };
}

export function seraphineRevive(state: BattleState, side: Side, targetUid: string): PlayResult {
  if (state.turn !== side) return { ok: false, reason: 'Chưa đến lượt của bạn.' };
  if (state.pending) return { ok: false, reason: 'Đang chờ xử lý hành động khác.' };
  const check = canSeraphineRevive(state, side);
  if (!check.ok) return { ok: false, reason: check.reason };
  const s = check.seraphine!;
  const target = state[side].characters.find((c) => c.uid === targetUid && !c.alive && c.inBattle);
  if (!target) return { ok: false, reason: 'Mục tiêu hồi sinh không hợp lệ.' };
  s.grace -= 5;
  s.graceReviveUsed = true;
  log(state, 'Seraphine tiêu hao 5 Ân điển để hồi sinh đồng minh.', 'revive', side);
  reviveChar(state, target, 0.5);
  return { ok: true };
}

export function checkWin(state: BattleState) {
  if (state.winner) return;
  const p1Dead = state.p1.characters.every((c) => !c.alive);
  const p2Dead = state.p2.characters.every((c) => !c.alive);
  const p1Hp = state.p1.hp <= 0;
  const p2Hp = state.p2.hp <= 0;
  let winner: Side | null = null;
  let reason = '';
  if (p2Dead || p2Hp) {
    winner = 'p1';
    reason = p2Dead ? 'Toàn bộ nhân vật đối phương bị hạ gục.' : 'HP người chơi đối phương về 0.';
  } else if (p1Dead || p1Hp) {
    winner = 'p2';
    reason = p1Dead ? 'Toàn bộ nhân vật của bạn bị hạ gục.' : 'HP người chơi của bạn về 0.';
  }
  if (winner) {
    state.winner = winner;
    state.winReason = reason;
    state.phase = 'gameOver';
    state.pending = null;
    log(state, `${winner === 'p1' ? state.p1.name : state.p2.name} giành chiến thắng. ${reason}`, 'system');
  }
}

// ─── misc UI helpers ───────────────────────────────────────────────────────
export function ownerOfCard(state: BattleState, side: Side, inst: CardInstance) {
  return state[side].characters.find((c) => c.charId === inst.charId);
}

export function effectiveHp(c: CharacterInstance) {
  return c.hp + c.shield;
}
