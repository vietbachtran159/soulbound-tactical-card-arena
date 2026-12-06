import type { BattleConfig, BattleMode, DeckCounts, Difficulty, GameData, RulesConfig } from '../engine/types';
import { SANDBOX_RULES } from '../data/rules';
import type { StoredProfile } from '../store/profileStore';
import { DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM } from '../store/profileStore';
import { defaultDeckCounts, resolveDeckCounts } from './deck';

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
  const playerDeck: DeckCounts = profile
    ? resolveDeckCounts(profile, data, DEFAULT_TEAM)
    : defaultDeckCounts(data, playerTeam);
  const opponentDeck: DeckCounts = defaultDeckCounts(data, opponentTeam);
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
    playerDeck,
    opponentDeck,
  };
}
