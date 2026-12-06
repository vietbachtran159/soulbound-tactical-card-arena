import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount, useGameData } from '../lib/hooks';
import { makeBattleConfig } from '../lib/battleConfig';
import { useBattleStore } from '../store/battleStore';
import { useProfileStore } from '../store/profileStore';
import { ArtPortrait } from '../components/ArtPortrait';
import { charEmblem, cn } from '../lib/ui';

const MODES = [
  { to: '/modes', icon: '⚔', title: 'Luyện tập', desc: 'Đấu với AI 3 độ khó, làm quen toàn bộ cơ chế.', tint: 'from-soul-500/20' },
  { to: '/modes', icon: '🛡', title: 'Đấu bạn bè', desc: 'Chuyền máy 2 người chơi trên cùng một thiết bị.', tint: 'from-emerald-500/20' },
  { to: '/modes', icon: '♛', title: 'Xếp hạng', desc: 'Kiến trúc online sẵn sàng — đang chờ máy chủ.', tint: 'from-aurum-500/15', soon: true },
  { to: '/modes', icon: '✧', title: 'Sandbox', desc: 'SP vô hạn, thử mọi combo và hiệu ứng.', tint: 'from-fuchsia-500/20' },
];

const STEPS = [
  { n: '01', title: 'Chọn đội hình', desc: '1 nhân vật chính, 2 hỗ trợ, 1 dự bị. Mỗi nhân vật sở hữu 10 thẻ riêng, mỗi thẻ 3 bản.' },
  { n: '02', title: 'Tích SP & ra bài', desc: 'Dùng điểm kỹ năng để kích hoạt khiên, hồi máu, buff, triệu hồi và phản đòn.' },
  { n: '03', title: 'Tấn công & hồi sinh', desc: 'Mỗi lượt một đòn đánh đồng thời. Hạ gục, chờ hồi sinh, nâng cấp nhân vật chính.' },
];

export function Home() {
  const data = useGameData();
  const { name, profile } = useAccount();
  const guestLogin = useProfileStore((s) => s.guestLogin);
  const startBattle = useBattleStore((s) => s.startBattle);
  const navigate = useNavigate();

  const chars = data.characters.filter((c) => c.enabled !== false);

  const quickPlay = () => {
    if (!profile) guestLogin();
    const current = useProfileStore.getState();
    const prof = current.current ? current.profiles[current.current] : null;
    startBattle(makeBattleConfig('practice', 'normal', data, prof, current.current ? current.accounts[current.current]?.name ?? 'Khách' : 'Khách'));
    navigate('/battle');
  };

  const totalCards = data.cards.filter((c) => c.enabled !== false).length;

  return (
    <div className="space-y-14 pb-10">
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-abyss-900 via-abyss-900 to-abyss-950 px-6 py-10 sm:px-10 sm:py-14">
        <div className="rune pointer-events-none absolute -right-16 -top-24 h-[420px] w-[420px] opacity-40" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-arcane-500/20 blur-[110px]" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="relative z-10">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <span className="chip border-aurum-400/30 bg-aurum-500/10 text-aurum-300">Dark Fantasy · Anime TCG</span>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-wide text-white sm:text-6xl">
                SOUL<span className="gold-text">BOUND</span>
              </h1>
              <p className="mt-2 font-display text-xs uppercase tracking-[0.5em] text-arcane-300 sm:text-sm">Tactical Card Arena</p>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Đấu trí theo lượt với 4 nhân vật, 40 thẻ bài (mỗi thẻ 3 bản) và hệ thống hiệu ứng được xử lý thật. Tích SP, phá khiên,
                phản đòn, nâng cấp nhân vật chính và giành chiến thắng trước khi đối thủ hồi sinh.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button onClick={quickPlay} className="btn-primary !px-6 !py-3">
                  ⚔ Luyện tập ngay
                </button>
                <Link to="/team" className="btn-ghost !px-6 !py-3">
                  Xây dựng đội hình
                </Link>
                <Link to="/rules" className="btn-ghost !px-4 !py-3 text-slate-300">
                  Luật chơi
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-slate-400">
                <span><b className="text-white">{chars.length}</b> nhân vật</span>
                <span><b className="text-white">{totalCards}</b> thẻ bài</span>
                <span><b className="text-white">3</b> độ khó AI</span>
                <span><b className="text-white">5</b> chế độ chơi</span>
                {profile && (
                  <span className="text-slate-500">
                    W/L: <b className="text-emerald-300">{profile.wins}</b>/<b className="text-rose-300">{profile.losses}</b>
                  </span>
                )}
              </div>
            </motion.div>
          </div>

          <div className="relative z-10 hidden h-[340px] lg:block">
            {chars.slice(0, 4).map((c, i) => {
              const pos = [
                'left-0 top-10 rotate-[-6deg]',
                'left-[22%] top-0 rotate-[3deg]',
                'left-[46%] top-16 rotate-[-3deg]',
                'left-[68%] top-4 rotate-[7deg]',
              ][i % 4];
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.1, duration: 0.5 }}
                  className={cn('absolute w-[150px]', pos)}
                >
                  <Link to="/collection/characters" className="group block">
                    <div
                      className="relative overflow-hidden rounded-2xl border border-white/15 bg-abyss-950 shadow-2xl transition group-hover:-translate-y-2 group-hover:border-white/35"
                      style={{ boxShadow: `0 20px 60px -30px ${c.color}` }}
                    >
                      <ArtPortrait
                        src={c.art}
                        name={c.name}
                        color={c.color}
                        accent={c.accent}
                        emblem={charEmblem(c.id)}
                        className="h-[230px] w-full"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2.5">
                        <p className="font-display text-sm font-bold text-white">{c.name}</p>
                        <p className="text-[9px] uppercase tracking-widest text-slate-300">{c.roleText}</p>
                        <div className="mt-1 flex gap-2 text-[10px] font-bold text-rose-300">
                          <span>♥ {c.baseHp}</span>
                          <span>⚔ {c.baseAtk}</span>
                        </div>
                      </div>
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-aurum-400">Chế độ chơi</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">Bước vào đấu trường</h2>
          </div>
          <Link to="/modes" className="text-xs font-semibold text-arcane-300 hover:text-white">Xem tất cả →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {MODES.map((m) => (
            <Link
              key={m.title}
              to={m.to}
              className={cn(
                'panel group relative overflow-hidden p-5 transition hover:-translate-y-1 hover:border-white/20',
                m.soon && 'opacity-70',
              )}
            >
              <div className={cn('pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-60', m.tint)} />
              <div className="relative">
                <span className="text-2xl">{m.icon}</span>
                <p className="mt-3 font-display text-base font-bold text-white">{m.title}{m.soon && <span className="ml-2 text-[9px] font-semibold uppercase tracking-wider text-aurum-400">Sắp có</span>}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{m.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-aurum-400">Khởi đầu</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">Bốn linh hồn chiến đấu</h2>
          </div>
          <Link to="/collection/characters" className="text-xs font-semibold text-arcane-300 hover:text-white">Bộ sưu tập →</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {chars.slice(0, 4).map((c) => (
            <Link key={c.id} to="/collection/characters" className="panel group overflow-hidden transition hover:-translate-y-1 hover:border-white/20">
              <div className="relative h-44">
                <ArtPortrait
                  src={c.art}
                  name={c.name}
                  color={c.color}
                  accent={c.accent}
                  emblem={charEmblem(c.id)}
                  className="h-full w-full transition duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute right-2 top-2 rounded-md border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-200">
                  {c.roleText}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">{c.name}</h3>
                  <div className="flex gap-2 text-[11px] font-bold">
                    <span className="text-rose-300">♥ {c.baseHp}</span>
                    <span className="text-amber-300">⚔ {c.baseAtk}</span>
                  </div>
                </div>
                <p className="mt-1 line-clamp-1 text-[10px] uppercase tracking-widest text-slate-500">{c.title}</p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">{c.skillText}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-arcane-500/20 blur-[80px]" />
        <div className="relative grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-4">
              <span className="font-display text-3xl font-bold text-white/15">{s.n}</span>
              <div>
                <h3 className="font-display text-base font-semibold text-white">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
