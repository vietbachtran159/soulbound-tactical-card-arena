import type { BattleConfig, BattleMode, Difficulty, GameData, RulesConfig } from '../engine/types';
import { SANDBOX_RULES } from '../data/rules';
import type { StoredProfile } from '../store/profileStore';
import { DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM } from '../store/profileStore';

export function normalizeTeam(team: string[], data: GameData, fallback: string[]): string[] {
  const enabled = data.characters.filter((c) => c.enabled !== false).map((c) => c.id);
  const out: string[] = [];
  for (const id of team) {
    if (enabled.includes(id) && !out.includes(id)) out.push(id);
    if (out.length === 4) break;
  }
  const pools = [fallback, enabled];
  for (const pool of pools) {
    for (const id of pool) {
      if (out.length === 4) break;
      if (enabled.includes(id) && !out.includes(id)) out.push(id);
    }
  }
  return out.slice(0, 4);
}

export function buildDeckSelection(profile: StoredProfile, data: GameData): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const c of data.characters) {
    const all = data.cards.filter((cd) => cd.charId === c.id && cd.enabled !== false).map((cd) => cd.id);
    const chosen = profile.deckChoices[c.id];
    out[c.id] = chosen && chosen.length ? chosen.filter((id) => all.includes(id)) : all;
  }
  return out;
}

export function makeBattleConfig(
  mode: BattleMode,
  difficulty: Difficulty,
  data: GameData,
  profile: StoredProfile | null,
  playerName: string,
  extras?: { opponentTeam?: string[]; rules?: Partial<RulesConfig> },
): BattleConfig {
  const baseTeam = profile?.team
    ? [profile.team.main, profile.team.support1, profile.team.support2, profile.team.reserve]
    : [DEFAULT_TEAM.main, DEFAULT_TEAM.support1, DEFAULT_TEAM.support2, DEFAULT_TEAM.reserve];
  const playerTeam = normalizeTeam(baseTeam, data, DEFAULT_OPPONENT_TEAM);
  const opponentTeam = normalizeTeam(extras?.opponentTeam ?? profile?.opponentTeam ?? DEFAULT_OPPONENT_TEAM, data, baseTeam);
  const rules: RulesConfig = {
    ...(mode === 'sandbox' ? SANDBOX_RULES : data.rules),
    ...(extras?.rules ?? {}),
  };
  return {
    mode,
    difficulty,
    rules,
    playerTeam,
    opponentTeam,
    playerName: playerName || 'Khách',
    opponentName:
      mode === 'friendly'
        ? 'Người chơi 2'
        : mode === 'sandbox'
          ? 'Sandbox'
          : mode === 'custom'
            ? `AI Tùy chỉnh (${difficulty === 'easy' ? 'Dễ' : difficulty === 'normal' ? 'Thường' : 'Khó'})`
            : `AI Luyện tập (${difficulty === 'easy' ? 'Dễ' : difficulty === 'normal' ? 'Thường' : 'Khó'})`,
    deckSelection: buildDeckSelection(
      profile ?? {
        team: DEFAULT_TEAM,
        deckChoices: {},
        opponentTeam: DEFAULT_OPPONENT_TEAM,
        wins: 0,
        losses: 0,
        createdAt: 0,
      },
      data,
    ),
  };
}
