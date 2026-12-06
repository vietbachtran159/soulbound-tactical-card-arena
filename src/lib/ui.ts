import type { CardData, CardTag, CharacterData, Difficulty, Role, Side } from '../engine/types';

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const MODE_LABELS: Record<string, string> = {
  practice: 'Luyện tập',
  friendly: 'Đấu bạn bè',
  sandbox: 'Sandbox',
  custom: 'Tùy chỉnh',
  ranked: 'Xếp hạng',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Dễ',
  normal: 'Thường',
  hard: 'Khó',
};

export const ROLE_LABELS: Record<Role, string> = {
  main: 'Nhân vật chính',
  support1: 'Hỗ trợ 1',
  support2: 'Hỗ trợ 2',
  reserve: 'Dự bị',
};

export const ROLE_SHORT: Record<Role, string> = {
  main: 'Chính',
  support1: 'Hỗ trợ I',
  support2: 'Hỗ trợ II',
  reserve: 'Dự bị',
};

export const TAG_COLORS: Record<CardTag, { text: string; border: string; bg: string; glow: string }> = {
  attack: { text: 'text-rose-300', border: 'border-rose-400/40', bg: 'bg-rose-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(251,113,133,0.65)]' },
  buff: { text: 'text-amber-300', border: 'border-amber-400/40', bg: 'bg-amber-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(251,191,36,0.6)]' },
  heal: { text: 'text-emerald-300', border: 'border-emerald-400/40', bg: 'bg-emerald-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(52,211,153,0.6)]' },
  shield: { text: 'text-sky-300', border: 'border-sky-400/40', bg: 'bg-sky-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(56,189,248,0.6)]' },
  summon: { text: 'text-violet-300', border: 'border-violet-400/40', bg: 'bg-violet-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(167,139,250,0.6)]' },
  negate: { text: 'text-fuchsia-300', border: 'border-fuchsia-400/40', bg: 'bg-fuchsia-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(232,121,249,0.6)]' },
  quick: { text: 'text-cyan-300', border: 'border-cyan-400/40', bg: 'bg-cyan-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(34,211,238,0.6)]' },
  retain: { text: 'text-slate-300', border: 'border-slate-400/40', bg: 'bg-slate-500/15', glow: 'shadow-[0_0_30px_-6px_rgba(148,163,184,0.5)]' },
};

export const TAG_LABELS: Record<CardTag, string> = {
  attack: 'Tấn công',
  buff: 'Buff',
  heal: 'Hồi máu',
  shield: 'Khiên',
  summon: 'Triệu hồi',
  negate: 'Vô hiệu',
  quick: 'Quick',
  retain: 'Retain',
};

export function cardAccent(card: CardData): CardTag {
  const order: CardTag[] = ['negate', 'quick', 'summon', 'attack', 'heal', 'shield', 'buff', 'retain'];
  for (const t of order) if (card.tags.includes(t)) return t;
  return 'buff';
}

export function charEmblem(id: string): string {
  switch (id) {
    case 'danheng':
      return '龍';
    case 'hanabi':
      return '笑';
    case 'march7':
      return '茶';
    case 'seraphine':
      return '聖';
    default:
      return '✦';
  }
}

export function charName(chars: CharacterData[], id: string): string {
  return chars.find((c) => c.id === id)?.name ?? id;
}

export function sideTone(side: Side) {
  return side === 'p1'
    ? { text: 'text-soul-300', bar: 'from-soul-500 to-arcane-400', ring: 'ring-soul-400/40', bg: 'bg-soul-500/10' }
    : { text: 'text-rose-300', bar: 'from-rose-500 to-aurum-400', ring: 'ring-rose-400/40', bg: 'bg-rose-500/10' };
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  return `${d} ngày trước`;
}

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}
