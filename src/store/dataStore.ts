import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CHARACTERS } from '../data/characters';
import { CARDS } from '../data/cards';
import { DEFAULT_RULES } from '../data/rules';
import type { CardData, CharacterData, GameData, RulesConfig } from '../engine/types';

interface Overrides {
  characters: Record<string, Partial<CharacterData>>;
  cards: Record<string, Partial<CardData>>;
  rules: Partial<RulesConfig>;
}

interface DataStore {
  overrides: Overrides;
  extraCharacters: CharacterData[];
  extraCards: CardData[];
  updateCharacter: (id: string, patch: Partial<CharacterData>) => void;
  updateCard: (id: string, patch: Partial<CardData>) => void;
  updateRules: (patch: Partial<RulesConfig>) => void;
  addCharacter: (data: CharacterData) => void;
  addCard: (data: CardData) => void;
  deleteCharacter: (id: string) => void;
  deleteCard: (id: string) => void;
  resetData: () => void;
}

const EMPTY: Overrides = { characters: {}, cards: {}, rules: {} };

export const useDataStore = create<DataStore>()(
  persist(
    (set) => ({
      overrides: EMPTY,
      extraCharacters: [],
      extraCards: [],
      updateCharacter: (id, patch) =>
        set((s) => {
          if (s.extraCharacters.some((c) => c.id === id)) {
            return {
              extraCharacters: s.extraCharacters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
            };
          }
          return {
            overrides: {
              ...s.overrides,
              characters: {
                ...s.overrides.characters,
                [id]: { ...(s.overrides.characters[id] ?? {}), ...patch },
              },
            },
          };
        }),
      updateCard: (id, patch) =>
        set((s) => {
          if (s.extraCards.some((c) => c.id === id)) {
            return { extraCards: s.extraCards.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
          }
          return {
            overrides: {
              ...s.overrides,
              cards: { ...s.overrides.cards, [id]: { ...(s.overrides.cards[id] ?? {}), ...patch } },
            },
          };
        }),
      updateRules: (patch) =>
        set((s) => ({ overrides: { ...s.overrides, rules: { ...s.overrides.rules, ...patch } } })),
      addCharacter: (data) => set((s) => ({ extraCharacters: [...s.extraCharacters, data] })),
      addCard: (data) => set((s) => ({ extraCards: [...s.extraCards, data] })),
      deleteCharacter: (id) =>
        set((s) => ({
          extraCharacters: s.extraCharacters.filter((c) => c.id !== id),
          extraCards: s.extraCards.filter((c) => c.charId !== id),
        })),
      deleteCard: (id) => set((s) => ({ extraCards: s.extraCards.filter((c) => c.id !== id) })),
      resetData: () => set({ overrides: { characters: {}, cards: {}, rules: {} }, extraCharacters: [], extraCards: [] }),
    }),
    { name: 'soulbound-data-v1' },
  ),
);

export function buildGameData(state: Pick<DataStore, 'overrides' | 'extraCharacters' | 'extraCards'>): GameData {
  const characters = [
    ...CHARACTERS.map((c) => ({ ...c, ...(state.overrides.characters[c.id] ?? {}) })),
    ...state.extraCharacters.map((c) => ({ ...c, ...(state.overrides.characters[c.id] ?? {}) })),
  ];
  const cards = [
    ...CARDS.map((c) => ({ ...c, ...(state.overrides.cards[c.id] ?? {}) })),
    ...state.extraCards.map((c) => ({ ...c, ...(state.overrides.cards[c.id] ?? {}) })),
  ];
  const curve = state.overrides.rules.spCurve ?? DEFAULT_RULES.spCurve;
  const rules: RulesConfig = {
    ...DEFAULT_RULES,
    ...state.overrides.rules,
    spCurve: [
      curve[0] ?? DEFAULT_RULES.spCurve[0],
      curve[1] ?? DEFAULT_RULES.spCurve[1],
      curve[2] ?? DEFAULT_RULES.spCurve[2],
      curve[3] ?? DEFAULT_RULES.spCurve[3],
      curve[4] ?? DEFAULT_RULES.spCurve[4],
    ],
    reviveTurns: {
      ...DEFAULT_RULES.reviveTurns,
      ...(state.overrides.rules.reviveTurns ?? {}),
    },
    upgradeTurns: (state.overrides.rules.upgradeTurns ?? DEFAULT_RULES.upgradeTurns) as [number, number],
  };
  return { characters, cards, rules };
}

export const getGameData = () => buildGameData(useDataStore.getState());
