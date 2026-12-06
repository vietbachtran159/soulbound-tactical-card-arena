import { useMemo } from 'react';
import { buildGameData, useDataStore } from '../store/dataStore';
import { DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM, useProfileStore } from '../store/profileStore';
import type { GameData } from '../engine/types';

export function useGameData(): GameData {
  const overrides = useDataStore((s) => s.overrides);
  const extraCharacters = useDataStore((s) => s.extraCharacters);
  const extraCards = useDataStore((s) => s.extraCards);
  return useMemo(
    () => buildGameData({ overrides, extraCharacters, extraCards }),
    [overrides, extraCharacters, extraCards],
  );
}

export function useAccount() {
  const current = useProfileStore((s) => s.current);
  const accounts = useProfileStore((s) => s.accounts);
  const profiles = useProfileStore((s) => s.profiles);
  const account = current ? accounts[current] : null;
  const profile = current ? profiles[current] : null;
  return {
    current,
    name: account?.name ?? null,
    profile,
    isGuest: current === 'guest',
  };
}

export function fallbackProfile() {
  return {
    team: { ...DEFAULT_TEAM },
    deckChoices: {} as Record<string, string[]>,
    opponentTeam: [...DEFAULT_OPPONENT_TEAM],
    wins: 0,
    losses: 0,
    createdAt: 0,
  };
}

export function useDeckSelection(data: GameData) {
  const profile = useAccount().profile;
  return useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const c of data.characters) {
      const all = data.cards.filter((cd) => cd.charId === c.id && cd.enabled !== false).map((cd) => cd.id);
      const chosen = profile?.deckChoices?.[c.id];
      out[c.id] = chosen && chosen.length ? chosen.filter((id) => all.includes(id)) : all;
    }
    return out;
  }, [data, profile]);
}

export function cardIdsFor(charId: string, data: GameData): string[] {
  return data.cards.filter((c) => c.charId === charId && c.enabled !== false).map((c) => c.id);
}
