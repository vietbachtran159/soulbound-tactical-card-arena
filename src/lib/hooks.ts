import { useMemo } from 'react';
import { buildGameData, useDataStore } from '../store/dataStore';
import { DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM, useProfileStore } from '../store/profileStore';
import type { DeckCounts, GameData } from '../engine/types';
import { resolveDeckCounts } from './deck';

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
    opponentTeam: [...DEFAULT_OPPONENT_TEAM],
    wins: 0,
    losses: 0,
    createdAt: 0,
  };
}

export function useDeckCounts(data: GameData): DeckCounts {
  const profile = useAccount().profile;
  return useMemo(() => resolveDeckCounts(profile, data, DEFAULT_TEAM), [data, profile]);
}
