export type Side = 'p1' | 'p2';
export type Role = 'main' | 'support1' | 'support2' | 'reserve';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type BattleMode = 'practice' | 'friendly' | 'sandbox' | 'custom';
export type CardTag = 'attack' | 'buff' | 'heal' | 'shield' | 'summon' | 'negate' | 'quick' | 'retain';
export type TargetKind = 'none' | 'ally' | 'enemy' | 'twoAllies' | 'deadAlly';

export type Sel =
  | 'self'
  | 'chosen'
  | 'allAlliesAlive'
  | 'allAllies'
  | 'allEnemiesAlive'
  | 'randomEnemy'
  | 'milkteaAlly'
  | 'allyOther'
  | 'mainSelf'
  | 'deadAlly';

export type Amt =
  | { k: 'num'; v: number }
  | { k: 'shieldSelf' }
  | { k: 'shieldSelfHalfUp' }
  | { k: 'atkSelf' }
  | { k: 'halfAtkSelf' };

export type Op =
  | { t: 'damage'; sel: Sel; amt: Amt; hits?: number }
  | { t: 'heal'; sel: Sel; amt: Amt }
  | { t: 'shield'; sel: Sel; amt: Amt; cap?: number }
  | { t: 'buffAtk'; sel: Sel; amt: Amt }
  | { t: 'buffMaxHp'; sel: Sel; amt: Amt }
  | { t: 'selfHpLoss'; amt: Amt }
  | { t: 'sp'; amt: Amt }
  | { t: 'nextTurnSp'; amt: Amt }
  | { t: 'humor'; amt: Amt }
  | { t: 'spendHumor'; amt: Amt }
  | { t: 'spendAllHumorToAtk'; sel: Sel }
  | { t: 'grace'; amt: Amt }
  | { t: 'milktea'; amt: Amt }
  | { t: 'milkteaLink'; sel: Sel }
  | { t: 'summonLong'; upgrade?: boolean; triggerTimes?: number }
  | { t: 'slash'; sel: Sel; times: number; threshold?: number; lowerTo?: number }
  | { t: 'attackWith'; attacker: 'self' | 'milkteaAlly' | 'both'; sel: Sel; times?: number }
  | { t: 'shareLowCard' }
  | { t: 'negateStance' }
  | { t: 'quickStance' }
  | { t: 'draw'; amt: Amt }
  | { t: 'revive'; sel: Sel; hpPct: number; graceCost?: number }
  | { t: 'destroy'; sel: Sel }
  | { t: 'cleanse'; sel: Sel }
  | { t: 'fullHealAll'; shield: number }
  | { t: 'doubleMilktea'; turns: number }
  | { t: 'regenTeam'; amt: Amt; turns: number }
  | { t: 'spTrickle'; amt: Amt; turns: number };

export interface Requirement {
  minHumor?: number;
  minGrace?: number;
  minSlash?: number;
  needsLong?: boolean;
  needsMilkteaLink?: boolean;
  oncePerBattle?: boolean;
}

export interface CardData {
  id: string;
  charId: string;
  name: string;
  cost: number;
  tags: CardTag[];
  targeting: TargetKind;
  desc: string;
  short?: string;
  flavor?: string;
  ops: Op[];
  requires?: Requirement;
  enabled?: boolean;
  pendingRule?: boolean;
}

export type PassiveTrigger = 'battleStart' | 'turnStart' | 'turnInterval';

export interface Passive {
  trigger: PassiveTrigger;
  mainOnly?: boolean;
  every?: number;
  ifTurnAtLeast?: number;
  ops: Op[];
}

export interface CharacterData {
  id: string;
  name: string;
  title: string;
  roleText: string;
  color: string;
  accent: string;
  baseHp: number;
  baseAtk: number;
  hpPending?: boolean;
  skillName: string;
  skillText: string;
  spCapBonus?: number;
  passives: Passive[];
  art?: string;
  enabled?: boolean;
  flavor?: string;
}

export type DeckCounts = Record<string, number>;

export interface RulesConfig {
  playerHp: number;
  spCap: number;
  /** SP cơ bản được cấp ở lượt 1..5 của mỗi người chơi; từ lượt 6 dùng phần tử cuối. */
  spCurve: [number, number, number, number, number];
  handDrawStart: number;
  drawPerTurn: number;
  upgradeTurns: [number, number];
  upgradeHp: number;
  upgradeAtk: number;
  swapCost: number;
  deckMax: number;
  copyMax: number;
  reviveTurns: { upTo2: number; upTo4: number; upTo6: number; else: number };
  marchHp: number;
  overkillToPlayer: boolean;
  allowReserveTarget: boolean;
}

export interface BattleConfig {
  mode: BattleMode;
  difficulty: Difficulty;
  rules: RulesConfig;
  playerTeam: string[];
  opponentTeam: string[];
  playerName: string;
  opponentName: string;
  playerDeck: DeckCounts;
  opponentDeck: DeckCounts;
}

export interface CardInstance {
  uid: string;
  cardId: string;
  charId: string;
}

export interface CharacterInstance {
  uid: string;
  charId: string;
  side: Side;
  role: Role;
  hp: number;
  maxHp: number;
  atk: number;
  baseHp: number;
  baseAtk: number;
  permHp: number;
  permAtk: number;
  shield: number;
  alive: boolean;
  inBattle: boolean;
  reviveIn: number;
  humor: number;
  grace: number;
  milktea: number;
  slashCount: number;
  slashThreshold: number;
  milkteaLinked: boolean;
  linkAtk: number;
  linkHp: number;
  negateStance: boolean;
  quickStance: boolean;
  graceReviveUsed: boolean;
  onceUsed: Record<string, boolean>;
  debuffs: number;
  cardIds: string[];
  cardQty: DeckCounts;
  isMainCharacter: boolean;
  mainSkillUnlocked: boolean;
  upgraded: boolean;
  battlePosition: Role;
  art?: string;
}

export interface SideState {
  side: Side;
  name: string;
  isAI: boolean;
  hp: number;
  sp: number;
  spMax: number;
  /** SP cơ bản được cấp cho lượt hiện tại (trước khi cộng hiệu ứng). */
  spGranted: number;
  spBonusNext: number;
  deck: CardInstance[];
  hand: CardInstance[];
  graveyard: CardInstance[];
  characters: CharacterInstance[];
  turnCount: number;
  upgradesLeft: number;
  upgradesUsed: number;
  attackUsed: boolean;
  long: { level: number; echo: boolean } | null;
  regen: { amount: number; turns: number; sourceUid?: string }[];
  spTrickle: { amount: number; turns: number }[];
  doubleMilkteaTurns: number;
  shared: boolean;
}

export type Phase = 'main' | 'chooseAttacker' | 'chooseDefender' | 'targeting' | 'upgrade' | 'ai' | 'gameOver';

export type Pending =
  | { kind: 'target'; side: Side; cardUid: string; targetKind: TargetKind; validUids: string[] }
  | { kind: 'defender'; attackerSide: Side; attackerUid: string; validUids: string[] }
  | { kind: 'upgrade'; side: Side }
  | null;

export interface LogEntry {
  id: number;
  round: number;
  side: Side | null;
  text: string;
  type: 'info' | 'attack' | 'card' | 'death' | 'revive' | 'system' | 'upgrade' | 'negate';
}

export type BattleEventType =
  | 'damage'
  | 'heal'
  | 'shield'
  | 'buff'
  | 'summon'
  | 'revive'
  | 'death'
  | 'slash'
  | 'negate'
  | 'sp'
  | 'upgrade'
  | 'swap'
  | 'draw'
  | 'card'
  | 'combat'
  | 'info';

export interface BattleEvent {
  id: number;
  type: BattleEventType;
  side?: Side;
  charUid?: string;
  sourceUid?: string;
  amount?: number;
  cardId?: string;
  cards?: CardInstance[];
  text?: string;
}

export interface BattleState {
  id: string;
  mode: BattleMode;
  difficulty: Difficulty;
  rules: RulesConfig;
  turn: Side;
  round: number;
  phase: Phase;
  p1: SideState;
  p2: SideState;
  log: LogEntry[];
  events: BattleEvent[];
  eventSeq: number;
  logSeq: number;
  winner: Side | null;
  winReason: string | null;
  pending: Pending;
  startedAt: number;
  data: GameData;
}

export interface GameData {
  characters: CharacterData[];
  cards: CardData[];
  rules: RulesConfig;
}

export interface Profile {
  id: string;
  name: string;
  createdAt: number;
  team: { main: string; support1: string; support2: string; reserve: string };
  deck?: DeckCounts;
  opponentTeam: string[];
  wins: number;
  losses: number;
}
