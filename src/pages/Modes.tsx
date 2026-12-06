import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount, useGameData } from '../lib/hooks';
import { useProfileStore, DEFAULT_OPPONENT_TEAM, DEFAULT_TEAM } from '../store/profileStore';
import { useBattleStore } from '../store/battleStore';
import { makeBattleConfig } from '../lib/battleConfig';
import { resolveDeckCounts, teamIdsOf, validateDeck } from '../lib/deck';
import { SectionTitle } from '../components/ui';
import { DIFFICULTY_LABELS, ROLE_LABELS, charEmblem, cn } from '../lib/ui';
import { ArtPortrait } from '../components/ArtPortrait';
import type { BattleMode, Difficulty, RulesConfig } from '../engine/types';

const MODES: {
  id: BattleMode | 'ranked';
  icon: string;
  title: string;
  tagline: string;
  bullets: string[];
  soon?: boolean;
  tint: string;
}[] = [
  {
    id: 'practice',
    icon: '⚔',
    title: 'Luyện tập',
    tagline: 'Đối đầu AI 3 độ khó',
    bullets: ['AI chọn phòng thủ, dùng bài, nâng cấp', 'Đội hình đối thủ tùy chỉnh', 'Lưu lịch sử & thành tích'],
    tint: 'from-soul-500/25',
  },
  {
    id: 'friendly',
    icon: '🛡',
    title: 'Đấu bạn bè',
    tagline: 'Chuyền máy trên cùng thiết bị',
    bullets: ['2 người chơi thay phiên điều khiển', 'Mỗi bên tự chọn phòng thủ', 'Kết quả lưu lịch sử'],
    tint: 'from-emerald-500/20',
  },
  {
    id: 'custom',
    icon: '✧',
    title: 'Tùy chỉnh',
    tagline: 'Tự do chỉnh luật & đội địch',
    bullets: ['Chỉnh HP người chơi, SP', 'Chọn đội đối thủ và độ khó', 'Áp dụng luật Admin Panel'],
    tint: 'from-aurum-500/20',
  },
  {
    id: 'sandbox',
    icon: '∞',
    title: 'Sandbox',
    tagline: 'Thử nghiệm không giới hạn',
    bullets: ['99 SP, hồi SP mỗi lượt', 'Nâng cấp ngay lượt 1 & 2', 'Hai bên do bạn điều khiển'],
    tint: 'from-fuchsia-500/25',
  },
  {
    id: 'ranked',
    icon: '♛',
    title: 'Xếp hạng',
    tagline: 'Online đối kháng thời gian thực',
    bullets: ['Socket/room server được thiết kế sẵn', 'Cần Supabase / backend WebSocket', 'Đang chờ triển khai giai đoạn 5'],
    soon: true,
    tint: 'from-violet-500/20',
  },
];

export function Modes() {
  const data = useGameData();
  const { profile, current, name } = useAccount();
  const guestLogin = useProfileStore((s) => s.guestLogin);
  const setOpponentTeam = useProfileStore((s) => s.setOpponentTeam);
  const startBattle = useBattleStore((s) => s.startBattle);
  const navigate = useNavigate();

  const [mode, setMode] = useState<BattleMode | 'ranked'>('practice');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [opponent, setOpponent] = useState<string[]>(() => profile?.opponentTeam ?? [...DEFAULT_OPPONENT_TEAM]);
  const [customRules, setCustomRules] = useState<Partial<RulesConfig>>({
    playerHp: data.rules.playerHp,
    spCap: data.rules.spCap,
    spCurve: [...data.rules.spCurve],
  });

  const enabled = useMemo(() => data.characters.filter((c) => c.enabled !== false), [data]);
  const team = profile?.team;
  const teamIds = team ? teamIdsOf(team, DEFAULT_TEAM) : [];
  const validTeam = new Set(teamIds).size === 4 && teamIds.every((id) => enabled.some((c) => c.id === id));
  const deckCounts = useMemo(() => resolveDeckCounts(profile, data, DEFAULT_TEAM), [profile, data]);
  const deckInfo = useMemo(
    () => validateDeck(deckCounts, team ? teamIds : teamIdsOf(DEFAULT_TEAM, DEFAULT_TEAM), data),
    [deckCounts, team, teamIds, data],
  );
  const canStart = validTeam && deckInfo.valid;
  const active = MODES.find((m) => m.id === mode)!;

  const launch = () => {
    if (mode === 'ranked' || !canStart) return;
    if (!current) guestLogin();
    const state = useProfileStore.getState();
    const prof = state.current ? state.profiles[state.current] ?? null : null;
    const playerName = state.current ? state.accounts[state.current]?.name ?? 'Khách' : 'Khách';
    setOpponentTeam(opponent);
    const config = makeBattleConfig(mode, difficulty, data, prof, playerName, {
      opponentTeam: opponent,
      rules: mode === 'custom' ? customRules : undefined,
    });
    startBattle(config);
    navigate('/battle');
  };

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Đấu trường"
        title="Chọn chế độ chơi"
        desc="Bản MVP hoàn thiện AI, local battle, Sandbox và lịch sử. Multiplayer online đã có kiến trúc tách lớp để mở rộng."
        right={<Link to="/team" className="btn-ghost">Đội hình hiện tại</Link>}
      />

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map((m) => (
            <motion.button
              key={m.id}
              whileHover={{ y: -3 }}
              onClick={() => !m.soon && setMode(m.id)}
              className={cn(
                'panel relative overflow-hidden p-5 text-left transition',
                mode === m.id ? 'border-aurum-400/60 shadow-gold' : 'hover:border-white/20',
                m.soon && 'cursor-not-allowed opacity-60',
              )}
            >
              <div className={cn('pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-70', m.tint)} />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <span className="text-2xl">{m.icon}</span>
                  {m.soon ? (
                    <span className="rounded-full border border-aurum-400/30 bg-aurum-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-aurum-300">Sắp có</span>
                  ) : (
                    <span className={cn('h-2.5 w-2.5 rounded-full', mode === m.id ? 'bg-aurum-300 shadow-gold' : 'bg-white/15')} />
                  )}
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-white">{m.title}</h3>
                <p className="text-[11px] text-slate-400">{m.tagline}</p>
                <ul className="mt-3 space-y-1 text-[11px] text-slate-400">
                  {m.bullets.map((b) => (
                    <li key={b} className="flex gap-1.5"><span className="text-arcane-300">›</span>{b}</li>
                  ))}
                </ul>
              </div>
            </motion.button>
          ))}
        </div>

        <div className="panel-strong space-y-5 p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-aurum-400">{active.icon} {active.title}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">Thiết lập trận đấu</h2>
            <p className="mt-1 text-xs text-slate-400">
              {active.id === 'friendly'
                ? 'Hai người thay phiên nhau trên cùng thiết bị. Người phòng thủ luôn chọn nhân vật đỡ đòn.'
                : active.id === 'sandbox'
                  ? 'Bạn điều khiển cả hai bên với 99 SP để thử mọi combo và hiệu ứng.'
                  : 'Bạn điều khiển đội của mình, AI điều khiển đội đối thủ.'}
            </p>
          </div>

          {active.id === 'ranked' ? (
            <div className="rounded-xl border border-aurum-400/25 bg-aurum-500/[0.07] p-4 text-xs leading-relaxed text-aurum-200">
              Multiplayer xếp hạng cần backend thời gian thực (room, xác thực, đồng bộ trạng thái). Kiến trúc engine
              thuần dữ liệu đã sẵn sàng để nâng cấp: mọi hành động đều đi qua action → state mới, có thể serialize và
              phát qua WebSocket/Supabase Realtime. Chế độ sẽ mở ở giai đoạn 5.
            </div>
          ) : (
            <>
              <div>
                <p className="label">Đội của bạn</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(team ? (['main', 'support1', 'support2', 'reserve'] as const).map((k) => ({ k, id: team[k] })) : []).map(({ k, id }) => {
                    const c = enabled.find((x) => x.id === id);
                    return (
                      <div key={k} className="rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-center">
                        <div className="mx-auto h-10 w-full overflow-hidden rounded bg-abyss-950">
                          {c && <ArtPortrait src={c.art} name={c.name} color={c.color} emblem={charEmblem(c.id)} className="h-full w-full" showRunes={false} />}
                        </div>
                        <p className="mt-1 truncate text-[9px] text-slate-400">{c?.name ?? '—'}</p>
                        <p className="text-[8px] uppercase tracking-wider text-slate-600">{ROLE_LABELS[k]}</p>
                      </div>
                    );
                  })}
                </div>
                {!validTeam && (
                  <p className="mt-1.5 text-[10px] text-rose-300">Đội hình chưa hợp lệ — <Link to="/team" className="underline">chỉnh tại đây</Link>.</p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5">
                  <p className="text-[10px] text-slate-400">
                    Deck <b className={deckInfo.valid ? 'text-emerald-300' : 'text-rose-300'}>{deckInfo.total}/{deckInfo.max}</b>
                    <span className="ml-1">· {deckInfo.valid ? 'hợp lệ' : 'chưa hợp lệ'}</span>
                  </p>
                  <Link to="/deck" className="text-[10px] font-semibold text-arcane-300 underline">Chỉnh Deck</Link>
                </div>
                {!deckInfo.valid && (
                  <ul className="mt-1 space-y-0.5 text-[10px] text-rose-300">
                    {deckInfo.errors.slice(0, 3).map((e) => (
                      <li key={e}>• {e}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="label">Đội đối thủ</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['main', 'support1', 'support2', 'reserve'] as const).map((role, i) => (
                    <select
                      key={role}
                      className="input !py-2 text-xs"
                      value={opponent[i] ?? ''}
                      onChange={(e) => {
                        const next = [...opponent];
                        next[i] = e.target.value;
                        setOpponent(next);
                      }}
                    >
                      {enabled.map((c) => (
                        <option key={c.id} value={c.id}>{ROLE_LABELS[role]} · {c.name}</option>
                      ))}
                    </select>
                  ))}
                </div>
              </div>

              {(active.id === 'practice' || active.id === 'custom') && (
                <div>
                  <p className="label">Độ khó AI</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={cn(
                          'rounded-lg border px-2 py-2 text-xs font-semibold transition',
                          difficulty === d ? 'border-aurum-400/60 bg-aurum-500/10 text-aurum-300' : 'border-white/10 text-slate-400 hover:text-white',
                        )}
                      >
                        {DIFFICULTY_LABELS[d]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {active.id === 'custom' && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <p className="label">HP người chơi</p>
                    <input
                      type="number"
                      className="input !py-2 text-xs"
                      value={customRules.playerHp ?? 30}
                      min={5}
                      max={99}
                      onChange={(e) => setCustomRules((r) => ({ ...r, playerHp: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <p className="label">Giới hạn SP</p>
                    <input
                      type="number"
                      className="input !py-2 text-xs"
                      value={customRules.spCap ?? 8}
                      min={4}
                      max={20}
                      onChange={(e) => setCustomRules((r) => ({ ...r, spCap: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <p className="label">SP lượt 1</p>
                    <input
                      type="number"
                      className="input !py-2 text-xs"
                      value={customRules.spCurve?.[0] ?? 2}
                      min={1}
                      max={12}
                      onChange={(e) =>
                        setCustomRules((r) => {
                          const next = [...(r.spCurve ?? data.rules.spCurve)] as [number, number, number, number, number];
                          next[0] = Number(e.target.value);
                          return { ...r, spCurve: next };
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {active.id === 'sandbox' && (
                <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/[0.07] p-3 text-[11px] leading-relaxed text-fuchsia-200">
                  Sandbox bỏ qua giới hạn SP thông thường: mỗi lượt hồi 10 SP, tối đa 99, và điểm nâng cấp xuất hiện ở
                  lượt 1 & 2. Cả hai bên đều do bạn điều khiển.
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[10px] leading-relaxed text-slate-500">
                Bộ bài dùng cấu hình tại <Link to="/deck" className="text-arcane-300 underline">Bộ bài</Link>. Luật nâng cao tại{' '}
                <Link to="/admin" className="text-aurum-300 underline">Quản trị</Link>.{!current && ' Bạn chơi với hồ sơ khách; kết quả vẫn được lưu cục bộ.'}
              </div>

              <button onClick={launch} className="btn-gold w-full !py-3" disabled={!canStart}>
                {active.icon} Bắt đầu trận đấu
              </button>
              {!canStart && (
                <p className="text-center text-[10px] text-rose-300">
                  {!validTeam ? 'Cần đội hình hợp lệ.' : 'Deck chưa hợp lệ — sửa tại Bộ bài.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
