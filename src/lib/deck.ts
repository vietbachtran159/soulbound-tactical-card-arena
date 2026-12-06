import type { DeckCounts, GameData, RulesConfig } from '../engine/types';
import type { StoredProfile, UserTeam } from '../store/profileStore';

type LegacyProfile = StoredProfile & { deckChoices?: Record<string, string[]> };

export const TEAM_ROLES: (keyof UserTeam)[] = ['main', 'support1', 'support2', 'reserve'];

export function teamIdsOf(team: UserTeam | null | undefined, fallback: UserTeam): string[] {
  const t = team ?? fallback;
  return TEAM_ROLES.map((k) => t[k]).filter(Boolean);
}

export function deckLimit(rules: RulesConfig) {
  return Math.max(1, Math.floor(rules.deckMax));
}

export function copyLimit(rules: RulesConfig) {
  return Math.max(1, Math.floor(rules.copyMax));
}

export function countTotal(counts: DeckCounts): number {
  return Object.values(counts).reduce((sum, n) => sum + (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0), 0);
}

export function countForChar(counts: DeckCounts, data: GameData, charId: string): number {
  let total = 0;
  for (const card of data.cards) {
    if (card.charId !== charId) continue;
    total += Math.max(0, Math.floor(counts[card.id] ?? 0));
  }
  return total;
}

export function defaultDeckCounts(data: GameData, teamIds: string[]): DeckCounts {
  const max = deckLimit(data.rules);
  const out: DeckCounts = {};
  let total = 0;
  for (const charId of teamIds) {
    for (const card of data.cards) {
      if (card.charId !== charId || card.enabled === false) continue;
      if (total >= max) return out;
      out[card.id] = 1;
      total += 1;
    }
  }
  return out;
}

function legacyDeckCounts(profile: LegacyProfile, data: GameData, teamIds: string[]): DeckCounts {
  const out: DeckCounts = {};
  for (const charId of teamIds) {
    const cards = data.cards.filter((c) => c.charId === charId && c.enabled !== false);
    const chosen = profile.deckChoices?.[charId];
    const picked = chosen?.length ? cards.filter((c) => chosen.includes(c.id)) : cards;
    for (const card of picked) out[card.id] = 1;
  }
  return out;
}

/** Deck đã lưu (số bản/lá), tự chuyển từ deckChoices cũ nếu cần. */
export function resolveDeckCounts(profile: StoredProfile | null | undefined, data: GameData, fallbackTeam: UserTeam): DeckCounts {
  if (profile?.deck && typeof profile.deck === 'object') {
    return { ...profile.deck };
  }
  if (profile) {
    const legacy = legacyDeckCounts(profile as LegacyProfile, data, teamIdsOf(profile.team, fallbackTeam));
    if (Object.keys(legacy).length) return legacy;
  }
  return defaultDeckCounts(data, teamIdsOf(profile?.team, fallbackTeam));
}

export function deckForChar(counts: DeckCounts, data: GameData, charId: string): DeckCounts {
  const out: DeckCounts = {};
  for (const card of data.cards) {
    if (card.charId !== charId) continue;
    const qty = Math.max(0, Math.floor(counts[card.id] ?? 0));
    if (qty > 0) out[card.id] = qty;
  }
  return out;
}

export interface DeckCheck {
  valid: boolean;
  total: number;
  max: number;
  remaining: number;
  errors: string[];
  invalidIds: string[];
}

export function validateDeck(counts: DeckCounts, teamIds: string[], data: GameData): DeckCheck {
  const max = deckLimit(data.rules);
  const copyMax = copyLimit(data.rules);
  const errors: string[] = [];
  const invalidIds: string[] = [];
  const cards = new Map(data.cards.map((c) => [c.id, c]));
  const team = new Set(teamIds);
  let total = 0;

  for (const [cardId, raw] of Object.entries(counts)) {
    const qty = Number(raw);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
      errors.push(`Số bản của ${cardId} không hợp lệ.`);
      invalidIds.push(cardId);
      continue;
    }
    if (qty === 0) continue;
    total += qty;
    const card = cards.get(cardId);
    if (!card) {
      errors.push(`Lá "${cardId}" không tồn tại.`);
      invalidIds.push(cardId);
      continue;
    }
    if (card.enabled === false) {
      errors.push(`Lá "${card.name}" đang bị vô hiệu hóa.`);
      invalidIds.push(cardId);
      continue;
    }
    if (!team.has(card.charId)) {
      errors.push(`Lá "${card.name}" thuộc nhân vật không có trong đội.`);
      invalidIds.push(cardId);
      continue;
    }
    if (qty > copyMax) {
      errors.push(`"${card.name}" có ${qty}/${copyMax} bản — vượt giới hạn.`);
    }
  }

  if (total < 1) errors.push('Deck cần ít nhất 1 lá.');
  if (total > max) errors.push(`Deck có ${total}/${max} lá — vượt ${total - max} lá.`);

  return {
    valid: errors.length === 0,
    total,
    max,
    remaining: Math.max(0, max - total),
    errors,
    invalidIds,
  };
}

export function canAddCard(
  counts: DeckCounts,
  cardId: string,
  teamIds: string[],
  data: GameData,
): { ok: boolean; reason?: string; qty: number } {
  const card = data.cards.find((c) => c.id === cardId);
  const qty = Math.max(0, Math.floor(counts[cardId] ?? 0));
  const max = deckLimit(data.rules);
  const copyMax = copyLimit(data.rules);
  if (!card) return { ok: false, reason: 'Lá bài không tồn tại.', qty };
  if (card.enabled === false) return { ok: false, reason: `"${card.name}" đang bị vô hiệu hóa.`, qty };
  if (!teamIds.includes(card.charId)) return { ok: false, reason: `"${card.name}" không thuộc đội hình hiện tại.`, qty };
  if (qty >= copyMax) return { ok: false, reason: `"${card.name}" đã đạt tối đa ${copyMax}/${copyMax} bản.`, qty };
  const total = countTotal(counts);
  if (total >= max) return { ok: false, reason: `Deck đã đủ ${max}/${max} lá — hãy xóa bớt trước khi thêm.`, qty };
  return { ok: true, qty };
}

export function canRemoveCard(counts: DeckCounts, cardId: string): { ok: boolean; reason?: string; qty: number } {
  const qty = Math.max(0, Math.floor(counts[cardId] ?? 0));
  if (qty <= 0) return { ok: false, reason: 'Lá này chưa có trong Deck.', qty };
  if (countTotal(counts) <= 1) return { ok: false, reason: 'Deck phải giữ ít nhất 1 lá.', qty };
  return { ok: true, qty };
}

export function sanitizeDeckCounts(counts: DeckCounts, teamIds: string[], data: GameData): DeckCounts {
  const validIds = new Set(
    data.cards.filter((c) => c.enabled !== false && teamIds.includes(c.charId)).map((c) => c.id),
  );
  const copyMax = copyLimit(data.rules);
  const out: DeckCounts = {};
  for (const [cardId, raw] of Object.entries(counts)) {
    if (!validIds.has(cardId)) continue;
    const qty = Math.min(copyMax, Math.max(0, Math.floor(Number(raw) || 0)));
    if (qty > 0) out[cardId] = qty;
  }
  return out;
}
