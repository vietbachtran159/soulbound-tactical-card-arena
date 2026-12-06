import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount, useGameData } from '../lib/hooks';
import { DEFAULT_TEAM, useProfileStore, type UserTeam } from '../store/profileStore';
import { ArtPortrait } from '../components/ArtPortrait';
import { Modal, SectionTitle } from '../components/ui';
import { ROLE_LABELS, charEmblem, cn } from '../lib/ui';
import type { CharacterData } from '../engine/types';

const ROLE_KEYS: (keyof UserTeam)[] = ['main', 'support1', 'support2', 'reserve'];

export function CharacterSelect() {
  const data = useGameData();
  const { profile, current } = useAccount();
  const updateTeam = useProfileStore((s) => s.updateTeam);
  const guestLogin = useProfileStore((s) => s.guestLogin);
  const [team, setTeam] = useState<UserTeam>(() => profile?.team ?? { ...DEFAULT_TEAM });
  const [viewing, setViewing] = useState<CharacterData | null>(null);
  const [flash, setFlash] = useState('');

  const enabled = data.characters.filter((c) => c.enabled !== false);

  const assign = (slot: keyof UserTeam, charId: string) => {
    const existing = ROLE_KEYS.find((k) => team[k] === charId);
    const next = { ...team, [slot]: charId };
    if (existing && existing !== slot) next[existing] = team[slot];
    setTeam(next);
    if (!current) guestLogin();
    updateTeam(next);
    setFlash(`Đã đặt ${enabled.find((c) => c.id === charId)?.name} vào vị trí ${ROLE_LABELS[slot]}.`);
    setTimeout(() => setFlash(''), 2200);
  };

  return (
    <div className="space-y-7 pb-8">
      <SectionTitle
        eyebrow="Chọn nhân vật"
        title="Đấu trường linh hồn"
        desc="Mỗi nhân vật có chỉ số, skill chính và 10 thẻ riêng (mỗi thẻ 3 bản). Nhấn vào nhân vật để xem chi tiết và gán vai trò."
        right={<Link to="/team" className="btn-ghost">Sơ đồ đội hình →</Link>}
      />

      <div className="panel grid gap-2 p-3 sm:grid-cols-4">
        {ROLE_KEYS.map((k) => {
          const c = enabled.find((x) => x.id === team[k]);
          return (
            <div key={k} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-abyss-900">
                {c ? (
                  <ArtPortrait src={c.art} name={c.name} color={c.color} emblem={charEmblem(c.id)} className="h-full w-full" showRunes={false} />
                ) : (
                  <span className="text-slate-600">?</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[9px] uppercase tracking-widest text-slate-500">{ROLE_LABELS[k]}</p>
                <p className="truncate text-xs font-semibold text-slate-200">{c?.name ?? 'Trống'}</p>
              </div>
            </div>
          );
        })}
      </div>

      {flash && <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">{flash}</p>}

      <div className="grid gap-5 md:grid-cols-2">
        {enabled.map((c, idx) => {
          const role = ROLE_KEYS.find((k) => team[k] === c.id);
          return (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              whileHover={{ y: -4 }}
              onClick={() => setViewing(c)}
              className="panel group relative overflow-hidden text-left transition hover:border-white/25"
              style={{ boxShadow: `0 30px 80px -60px ${c.color}` }}
            >
              <div className="relative h-72 sm:h-80">
                <ArtPortrait
                  src={c.art}
                  name={c.name}
                  color={c.color}
                  accent={c.accent}
                  emblem={charEmblem(c.id)}
                  className="h-full w-full transition duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-abyss-950 via-abyss-950/70 to-transparent p-5 pt-16">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: c.color }}>
                        {c.title}
                      </p>
                      <h3 className="mt-0.5 font-display text-2xl font-bold text-white">{c.name}</h3>
                      <p className="mt-0.5 text-[10px] uppercase tracking-widest text-slate-400">{c.roleText}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-300">♥ {c.id === 'march7' ? data.rules.marchHp : c.baseHp}</span>
                      <span className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">⚔ {c.baseAtk}</span>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-300">
                    <span className="font-semibold text-white">{c.skillName}:</span> {c.skillText}
                  </p>
                </div>
                <span
                  className="absolute left-4 top-4 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest"
                  style={{ borderColor: `${c.color}66`, background: `${c.color}22`, color: c.color }}
                >
                  {role ? ROLE_LABELS[role] : 'Chưa chọn'}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name}
        subtitle={viewing ? `${viewing.title} · ${viewing.roleText}` : undefined}
        width="max-w-3xl"
      >
        {viewing && (
          <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
            <div>
              <ArtPortrait
                src={viewing.art}
                name={viewing.name}
                color={viewing.color}
                accent={viewing.accent}
                emblem={charEmblem(viewing.id)}
                className="h-72 w-full rounded-2xl border border-white/10"
              />
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-2 py-2">
                  <p className="text-[9px] uppercase tracking-widest text-slate-400">HP</p>
                  <p className="font-display text-xl font-bold text-rose-300">{viewing.id === 'march7' ? data.rules.marchHp : viewing.baseHp}</p>
                  {viewing.hpPending && <p className="text-[8px] text-aurum-400">Chờ xác nhận</p>}
                </div>
                <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.07] px-2 py-2">
                  <p className="text-[9px] uppercase tracking-widest text-slate-400">ATK</p>
                  <p className="font-display text-xl font-bold text-amber-300">{viewing.baseAtk}</p>
                </div>
              </div>
            </div>
            <div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-aurum-400">Skill chính</p>
                <p className="mt-1 font-display text-sm font-semibold text-white">{viewing.skillName}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{viewing.skillText}</p>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span>{data.cards.filter((x) => x.charId === viewing.id && x.enabled !== false).length} lá bài riêng</span>
                <Link to="/collection/cards" onClick={() => setViewing(null)} className="text-arcane-300 hover:text-white">Xem thẻ →</Link>
              </div>
              <div className="mt-4">
                <p className="label">Gán vào đội hình</p>
                <div className="grid grid-cols-2 gap-2">
                  {ROLE_KEYS.map((k) => {
                    const occupant = enabled.find((x) => x.id === team[k]);
                    const isHere = team[k] === viewing.id;
                    return (
                      <button
                        key={k}
                        onClick={() => assign(k, viewing.id)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-left transition',
                          isHere ? 'border-aurum-400/60 bg-aurum-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/25',
                        )}
                      >
                        <p className="text-[9px] uppercase tracking-widest text-slate-500">{ROLE_LABELS[k]}</p>
                        <p className="truncate text-xs font-semibold text-slate-200">{isHere ? '✓ ' : ''}{occupant?.name ?? 'Trống'}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-slate-500">
                Nhân vật chính hưởng skill chính. Hỗ trợ dùng bài và nội tại của mình. Dự bị chỉ vào sân khi thay nhân vật (2 SP).
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
