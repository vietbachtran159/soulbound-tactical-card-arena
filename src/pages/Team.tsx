import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount, useGameData } from '../lib/hooks';
import { useProfileStore, DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM, type UserTeam } from '../store/profileStore';
import { ArtPortrait } from '../components/ArtPortrait';
import { SectionTitle } from '../components/ui';
import { ROLE_LABELS, charEmblem, cn } from '../lib/ui';
import type { Role } from '../engine/types';

const SLOTS: { key: keyof UserTeam; role: Role; hint: string }[] = [
  { key: 'main', role: 'main', hint: 'Vị trí Chính, hưởng skill chính' },
  { key: 'support1', role: 'support1', hint: 'Có thể mở khóa Chính khi nâng cấp' },
  { key: 'support2', role: 'support2', hint: 'Có thể mở khóa Chính khi nâng cấp' },
  { key: 'reserve', role: 'reserve', hint: 'Vào vị trí Chính khi thay (2 SP)' },
];

export function Team() {
  const data = useGameData();
  const { current, profile } = useAccount();
  const updateTeam = useProfileStore((s) => s.updateTeam);
  const setOpponentTeam = useProfileStore((s) => s.setOpponentTeam);
  const guestLogin = useProfileStore((s) => s.guestLogin);

  const enabled = useMemo(() => data.characters.filter((c) => c.enabled !== false), [data]);

  const [team, setTeam] = useState<UserTeam>(() => profile?.team ?? { ...DEFAULT_TEAM });
  const [opponent, setOpponent] = useState<string[]>(() => profile?.opponentTeam ?? [...DEFAULT_OPPONENT_TEAM]);
  const [activeSlot, setActiveSlot] = useState<keyof UserTeam>('main');
  const [saved, setSaved] = useState(false);

  const ids = Object.values(team);
  const unique = new Set(ids).size === 4;
  const missing = enabled.filter((c) => !ids.includes(c.id));

  const assign = (slot: keyof UserTeam, charId: string) => {
    const existingSlot = (Object.keys(team) as (keyof UserTeam)[]).find((k) => team[k] === charId);
    const next = { ...team, [slot]: charId };
    if (existingSlot && existingSlot !== slot) next[existingSlot] = team[slot];
    setTeam(next);
    setSaved(false);
  };

  const save = () => {
    if (!current) guestLogin();
    updateTeam(team);
    setOpponentTeam(opponent.filter(Boolean).slice(0, 4));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const charById = (id: string) => enabled.find((c) => c.id === id);
  const cardCount = (id: string) => data.cards.filter((c) => c.charId === id && c.enabled !== false).length;

  return (
    <div className="space-y-8 pb-8">
      <SectionTitle
        eyebrow="Đội hình"
        title="Triệu hồi bốn linh hồn"
        desc="Chọn 1 nhân vật Chính, 2 hỗ trợ và 1 dự bị. Nhân vật Chính hưởng skill theo vị trí; điểm nâng cấp ở lượt 3 & 5 mở khóa vĩnh viễn trạng thái Chính và skill chính, không đổi vị trí hiện tại."
        right={
          <button onClick={save} className={cn('btn-gold', !unique && 'opacity-50')} disabled={!unique}>
            {saved ? '✓ Đã lưu' : 'Lưu đội hình'}
          </button>
        }
      />

      {!current && (
        <div className="rounded-xl border border-aurum-400/25 bg-aurum-500/[0.07] px-4 py-3 text-xs text-aurum-200">
          Bạn chưa đăng nhập — đội hình sẽ được lưu vào hồ sơ khách trên trình duyệt này.{' '}
          <Link to="/auth" className="font-semibold underline">Đăng nhập</Link> để tách hồ sơ riêng.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SLOTS.map((slot) => {
          const char = charById(team[slot.key]);
          const active = activeSlot === slot.key;
          return (
            <button
              key={slot.key}
              onClick={() => setActiveSlot(slot.key)}
              className={cn(
                'panel group relative overflow-hidden text-left transition',
                active ? 'border-aurum-400/60 shadow-gold' : 'hover:border-white/20',
              )}
            >
              <div className="relative h-36">
                {char ? (
                  <ArtPortrait
                    src={char.art}
                    name={char.name}
                    color={char.color}
                    accent={char.accent}
                    emblem={charEmblem(char.id)}
                    className="h-full w-full"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-abyss-900 text-3xl text-slate-600">＋</div>
                )}
                <span className="absolute left-2 top-2 rounded-md border border-white/15 bg-black/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">
                  {ROLE_LABELS[slot.role]}
                </span>
                {char && (
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-2 py-1.5">
                    <div>
                      <p className="font-display text-sm font-bold text-white">{char.name}</p>
                      <p className="text-[9px] uppercase tracking-widest text-slate-300">{char.roleText}</p>
                    </div>
                    <div className="text-right text-[10px] font-bold">
                      <p className="text-rose-300">♥ {char.id === 'march7' ? data.rules.marchHp : char.baseHp}</p>
                      <p className="text-amber-300">⚔ {char.baseAtk}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between px-3 py-2 text-[10px] text-slate-400">
                <span>{slot.hint}</span>
                {char && <span className="text-slate-500">{cardCount(char.id)} thẻ · tối đa {data.rules.copyMax} bản/lá</span>}
              </div>
              {active && <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-aurum-300 to-arcane-300" />}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-white">
          Chọn cho vị trí: <span className="text-aurum-300">{ROLE_LABELS[SLOTS.find((s) => s.key === activeSlot)!.role]}</span>
        </h2>
        <p className={cn('text-xs font-semibold', unique ? 'text-emerald-300' : 'text-rose-300')}>
          {unique ? '✓ Đội hình hợp lệ' : 'Các vị trí phải là 4 nhân vật khác nhau'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {enabled.map((c) => {
          const inTeam = ids.includes(c.id);
          return (
            <motion.div
              key={c.id}
              layout
              className={cn(
                'panel overflow-hidden transition hover:border-white/20',
                inTeam && 'border-aurum-400/40',
              )}
            >
              <button onClick={() => assign(activeSlot, c.id)} className="group block w-full text-left">
                <div className="relative h-40">
                  <ArtPortrait
                    src={c.art}
                    name={c.name}
                    color={c.color}
                    accent={c.accent}
                    emblem={charEmblem(c.id)}
                    className="h-full w-full transition duration-500 group-hover:scale-[1.04]"
                  />
                  {inTeam && (
                    <span className="absolute right-2 top-2 rounded-md bg-aurum-400 px-1.5 py-0.5 text-[9px] font-bold text-abyss-950">
                      ĐÃ CHỌN
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-2.5">
                    <div>
                      <p className="font-display text-base font-bold text-white">{c.name}</p>
                      <p className="text-[9px] uppercase tracking-widest text-slate-300">{c.roleText}</p>
                    </div>
                    <div className="text-right text-[10px] font-bold">
                      <p className="text-rose-300">♥ {c.id === 'march7' ? data.rules.marchHp : c.baseHp}</p>
                      <p className="text-amber-300">⚔ {c.baseAtk}</p>
                    </div>
                  </div>
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                    <span className="font-semibold text-slate-200">{c.skillName}:</span> {c.skillText}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">{cardCount(c.id)} thẻ · tối đa {data.rules.copyMax} bản/lá</span>
                    <span className="text-arcane-300 opacity-0 transition group-hover:opacity-100">Gán vào {ROLE_LABELS[SLOTS.find((s) => s.key === activeSlot)!.role]} →</span>
                  </div>
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>

      {missing.length > 0 && (
        <p className="text-xs text-slate-500">Chưa có trong đội: {missing.map((c) => c.name).join(', ')}</p>
      )}

      <div className="panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Đội hình đối thủ</h2>
            <p className="text-xs text-slate-400">Dùng cho chế độ Luyện tập, Tùy chỉnh và Đấu bạn bè.</p>
          </div>
          <Link to="/deck" className="text-xs font-semibold text-arcane-300 hover:text-white">Quản lý bộ bài →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(['main', 'support1', 'support2', 'reserve'] as const).map((role, i) => (
            <div key={role}>
              <label className="label">{ROLE_LABELS[role]}</label>
              <select
                className="input"
                value={opponent[i] ?? ''}
                onChange={(e) => {
                  const next = [...opponent];
                  next[i] = e.target.value;
                  setOpponent(next);
                  setSaved(false);
                }}
              >
                {enabled.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11px] text-slate-500">Thứ tự vai trò áp dụng cho đội đối thủ: Chính → Hỗ trợ → Dự bị.</p>
          <button onClick={save} className="btn-ghost !py-2 text-xs">Lưu thay đổi</button>
        </div>
      </div>
    </div>
  );
}
