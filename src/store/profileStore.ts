import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BattleMode, Difficulty } from '../engine/types';

export interface UserTeam {
  main: string;
  support1: string;
  support2: string;
  reserve: string;
}

export interface StoredProfile {
  team: UserTeam;
  deckChoices: Record<string, string[]>;
  opponentTeam: string[];
  wins: number;
  losses: number;
  createdAt: number;
}

export interface BattleRecord {
  id: string;
  mode: BattleMode;
  difficulty: Difficulty;
  result: 'win' | 'loss';
  winnerName: string;
  opponentName: string;
  rounds: number;
  turns: number;
  durationMs: number;
  date: number;
  playerTeam: string[];
  opponentTeam: string[];
}

interface Account {
  id: string;
  name: string;
  passHash: string;
  createdAt: number;
}

interface ProfileStore {
  accounts: Record<string, Account>;
  current: string | null;
  profiles: Record<string, StoredProfile>;
  history: Record<string, BattleRecord[]>;
  register: (name: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  login: (name: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  guestLogin: () => void;
  logout: () => void;
  updateTeam: (team: UserTeam) => void;
  setOpponentTeam: (team: string[]) => void;
  toggleDeckCard: (charId: string, cardId: string, allIds: string[]) => void;
  resetDeck: (charId: string) => void;
  recordBattle: (record: BattleRecord) => void;
  clearHistory: () => void;
  resetProgress: () => void;
}

export const DEFAULT_TEAM: UserTeam = {
  main: 'danheng',
  support1: 'hanabi',
  support2: 'march7',
  reserve: 'seraphine',
};

export const DEFAULT_OPPONENT_TEAM = ['march7', 'seraphine', 'hanabi', 'danheng'];

const defaultProfile = (): StoredProfile => ({
  team: { ...DEFAULT_TEAM },
  deckChoices: {},
  opponentTeam: [...DEFAULT_OPPONENT_TEAM],
  wins: 0,
  losses: 0,
  createdAt: Date.now(),
});

async function hashPassword(name: string, password: string): Promise<string> {
  const enc = new TextEncoder().encode(`soulbound::${name.toLowerCase()}::${password}`);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 0;
  for (const b of enc) h = (Math.imul(31, h) + b) | 0;
  return String(h);
}

const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function ensureProfile(profiles: Record<string, StoredProfile>, id: string) {
  return profiles[id] ?? defaultProfile();
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set, get) => ({
      accounts: {},
      current: null,
      profiles: {},
      history: {},
      register: async (name, password) => {
        const trimmed = name.trim();
        if (trimmed.length < 3) return { ok: false, error: 'Tên tài khoản tối thiểu 3 ký tự.' };
        if (password.length < 4) return { ok: false, error: 'Mật khẩu tối thiểu 4 ký tự.' };
        const exists = Object.values(get().accounts).some(
          (a) => a.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (exists) return { ok: false, error: 'Tên tài khoản đã tồn tại.' };
        const id = rid();
        const passHash = await hashPassword(trimmed, password);
        set((s) => ({
          accounts: { ...s.accounts, [id]: { id, name: trimmed, passHash, createdAt: Date.now() } },
          current: id,
          profiles: { ...s.profiles, [id]: defaultProfile() },
          history: { ...s.history, [id]: [] },
        }));
        return { ok: true };
      },
      login: async (name, password) => {
        const trimmed = name.trim();
        const account = Object.values(get().accounts).find(
          (a) => a.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (!account) return { ok: false, error: 'Không tìm thấy tài khoản.' };
        const passHash = await hashPassword(trimmed, password);
        if (account.passHash !== passHash) return { ok: false, error: 'Mật khẩu không đúng.' };
        set((s) => ({
          current: account.id,
          profiles: { ...s.profiles, [account.id]: ensureProfile(s.profiles, account.id) },
          history: { ...s.history, [account.id]: s.history[account.id] ?? [] },
        }));
        return { ok: true };
      },
      guestLogin: () =>
        set((s) => {
          const id = 'guest';
          const accounts = s.accounts[id]
            ? s.accounts
            : {
                ...s.accounts,
                [id]: { id, name: 'Khách', passHash: '', createdAt: Date.now() },
              };
          return {
            accounts,
            current: id,
            profiles: { ...s.profiles, [id]: ensureProfile(s.profiles, id) },
            history: { ...s.history, [id]: s.history[id] ?? [] },
          };
        }),
      logout: () => set({ current: null }),
      updateTeam: (team) =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          return { profiles: { ...s.profiles, [id]: { ...ensureProfile(s.profiles, id), team } } };
        }),
      setOpponentTeam: (team) =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          return { profiles: { ...s.profiles, [id]: { ...ensureProfile(s.profiles, id), opponentTeam: team } } };
        }),
      toggleDeckCard: (charId, cardId, allIds) =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          const p = ensureProfile(s.profiles, id);
          const current = p.deckChoices[charId] ?? allIds;
          const next = current.includes(cardId)
            ? current.filter((c) => c !== cardId)
            : [...current, cardId];
          if (next.length === 0) return {};
          return {
            profiles: {
              ...s.profiles,
              [id]: { ...p, deckChoices: { ...p.deckChoices, [charId]: next } },
            },
          };
        }),
      resetDeck: (charId) =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          const p = ensureProfile(s.profiles, id);
          const next = { ...p.deckChoices };
          delete next[charId];
          return { profiles: { ...s.profiles, [id]: { ...p, deckChoices: next } } };
        }),
      recordBattle: (record) =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          const p = ensureProfile(s.profiles, id);
          const counted = record.mode === 'practice' || record.mode === 'custom';
          const wins = counted && record.result === 'win' ? p.wins + 1 : p.wins;
          const losses = counted && record.result === 'loss' ? p.losses + 1 : p.losses;
          const list = s.history[id] ?? [];
          return {
            history: { ...s.history, [id]: [record, ...list].slice(0, 100) },
            profiles: { ...s.profiles, [id]: { ...p, wins, losses } },
          };
        }),
      clearHistory: () =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          return { history: { ...s.history, [id]: [] } };
        }),
      resetProgress: () =>
        set((s) => {
          const id = s.current;
          if (!id) return {};
          return {
            profiles: { ...s.profiles, [id]: defaultProfile() },
            history: { ...s.history, [id]: [] },
          };
        }),
    }),
    { name: 'soulbound-profile-v1' },
  ),
);

export function activeProfile(): StoredProfile {
  const s = useProfileStore.getState();
  return s.current ? ensureProfile(s.profiles, s.current) : defaultProfile();
}

export function accountName(): string {
  const s = useProfileStore.getState();
  return s.current ? s.accounts[s.current]?.name ?? 'Khách' : 'Khách';
}
