import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAccount } from '../lib/hooks';
import { useProfileStore } from '../store/profileStore';
import { cn } from '../lib/ui';
import { Logo } from './ui';

const LINKS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/team', label: 'Đội hình' },
  { to: '/deck', label: 'Bộ bài' },
  { to: '/collection/characters', label: 'Nhân vật' },
  { to: '/collection/cards', label: 'Thẻ bài' },
  { to: '/history', label: 'Lịch sử' },
  { to: '/rules', label: 'Luật chơi' },
];

export function NavShell() {
  const { name, current } = useAccount();
  const logout = useProfileStore((s) => s.logout);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const close = () => setOpen(false);

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-arcane-500/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-soul-500/10 blur-[120px]" />
        <div className="rune absolute right-10 top-24 h-72 w-72 opacity-30" />
      </div>

      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-abyss-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-5 px-4 sm:px-6">
          <Link to="/" onClick={close}>
            <Logo />
          </Link>

          <nav className="hidden flex-1 items-center gap-1 xl:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-[13px] font-semibold transition',
                    isActive ? 'bg-white/[0.07] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200',
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-[13px] font-semibold transition',
                  isActive ? 'bg-aurum-400/15 text-aurum-300' : 'text-slate-500 hover:text-aurum-300',
                )
              }
            >
              Quản trị
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link to="/modes" className="btn-gold hidden !px-4 !py-2 text-xs sm:inline-flex">
              ⚔ Chiến đấu
            </Link>
            {current ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/history" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-arcane-500 to-soul-500 text-[10px] font-bold text-white">
                    {name?.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[90px] truncate text-xs font-semibold text-slate-200">{name}</span>
                </Link>
                <button
                  className="rounded-lg px-2 py-1.5 text-xs text-slate-400 transition hover:text-white"
                  onClick={() => {
                    logout();
                    navigate('/auth');
                  }}
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn-ghost hidden !px-3 !py-2 text-xs sm:inline-flex">
                Đăng nhập
              </Link>
            )}
            <button
              className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-slate-300 xl:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
            >
              <span className="block h-0.5 w-5 bg-current" />
              <span className="mt-1 block h-0.5 w-5 bg-current" />
              <span className="mt-1 block h-0.5 w-5 bg-current" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 bg-abyss-950/95 xl:hidden"
            >
              <div className="grid grid-cols-2 gap-1 p-3">
                {[...LINKS, { to: '/admin', label: 'Quản trị' }, { to: '/modes', label: 'Chiến đấu' }, { to: '/auth', label: current ? 'Tài khoản' : 'Đăng nhập' }].map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={close}
                    className={cn(
                      'rounded-lg px-3 py-2.5 text-sm font-semibold',
                      location.pathname === l.to ? 'bg-arcane-500/15 text-white' : 'text-slate-300',
                    )}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10 mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="relative z-10 border-t border-white/[0.05] py-6">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 text-[11px] text-slate-500 sm:px-6">
          <p>SOULBOUND — Tactical Card Arena · MVP chơi được · Dữ liệu cục bộ trên trình duyệt.</p>
          <p className="font-display tracking-[0.2em]">DARK FANTASY TCG</p>
        </div>
      </footer>
    </div>
  );
}
