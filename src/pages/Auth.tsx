import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAccount } from '../lib/hooks';
import { useProfileStore } from '../store/profileStore';
import { Logo } from '../components/ui';

export function Auth() {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const login = useProfileStore((s) => s.login);
  const register = useProfileStore((s) => s.register);
  const guestLogin = useProfileStore((s) => s.guestLogin);
  const logout = useProfileStore((s) => s.logout);
  const resetProgress = useProfileStore((s) => s.resetProgress);
  const { current, name: accountName, profile, isGuest } = useAccount();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (tab === 'register' && password !== confirm) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setBusy(true);
    const res = tab === 'login' ? await login(name, password) : await register(name, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Có lỗi xảy ra.');
      return;
    }
    navigate('/');
  };

  if (current) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel overflow-hidden">
          <div className="bg-gradient-to-r from-arcane-500/20 via-transparent to-soul-500/10 px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-arcane-500 to-soul-500 font-display text-2xl font-bold text-white shadow-glow">
                {accountName?.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-aurum-400">Hồ sơ linh hồn</p>
                <h1 className="font-display text-2xl font-bold text-white">{accountName}</h1>
                <p className="text-xs text-slate-400">{isGuest ? 'Khách · dữ liệu cục bộ' : 'Tài khoản cục bộ trên trình duyệt'}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-3 p-6 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Thắng</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-300">{profile?.wins ?? 0}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Thua</p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-300">{profile?.losses ?? 0}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Đội hình</p>
              <p className="mt-1 font-display text-2xl font-bold text-aurum-300">{profile?.team ? '4/4' : '0/4'}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-white/10 px-6 py-4">
            <Link to="/team" className="btn-primary">Quản lý đội hình</Link>
            <Link to="/history" className="btn-ghost">Lịch sử trận đấu</Link>
            <button
              className="btn-ghost"
              onClick={() => {
                if (window.confirm('Xóa toàn bộ tiến trình và lịch sử của tài khoản này?')) resetProgress();
              }}
            >
              Đặt lại tiến trình
            </button>
            <button
              className="btn-danger ml-auto"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_420px]">
      <div className="relative hidden overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-abyss-900 to-abyss-950 p-8 lg:block">
        <div className="rune pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 opacity-50" />
        <div className="relative flex h-full flex-col justify-between">
          <Logo />
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-white">
              Linh hồn của bạn
              <br />
              <span className="gold-text">đã sẵn sàng?</span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Tạo hồ sơ để lưu đội hình, bộ bài, lịch sử trận đấu và thành tích. Tài khoản trong bản MVP được lưu
              cục bộ trên trình duyệt với mật khẩu băm SHA-256.
            </p>
          </div>
          <div className="space-y-2 text-xs text-slate-500">
            <p>⚔ 4 nhân vật · 40 thẻ bài · 3 độ khó AI</p>
            <p>◈ Effect Engine xử lý khiên, phản đòn, hồi sinh, Chém, Negate</p>
            <p>★ Nâng cấp nhân vật chính ở lượt 3 và 5</p>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="panel-strong p-6">
        <div className="mb-5 flex rounded-xl border border-white/10 bg-abyss-950/60 p-1">
          {(['login', 'register'] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setError('');
              }}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                tab === t ? 'bg-gradient-to-r from-arcane-500/30 to-soul-500/20 text-white' : 'text-slate-400'
              }`}
            >
              {t === 'login' ? 'Đăng nhập' : 'Đăng ký'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Tên tài khoản</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Trailblazer" autoComplete="username" />
          </div>
          <div>
            <label className="label">Mật khẩu</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 4 ký tự"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </div>
          {tab === 'register' && (
            <div>
              <label className="label">Xác nhận mật khẩu</label>
              <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          )}
          {error && <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">{error}</p>}
          {info && <p className="text-xs text-emerald-300">{info}</p>}
          <button className="btn-primary w-full !py-3" disabled={busy || !name || !password}>
            {busy ? 'Đang xử lý…' : tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600">
          <span className="h-px flex-1 bg-white/10" />
          hoặc
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <button
          className="btn-ghost w-full"
          onClick={() => {
            guestLogin();
            setInfo('Đã đăng nhập với tư cách khách.');
            navigate('/modes');
          }}
        >
          Chơi với tư cách khách
        </button>
        <p className="mt-4 text-center text-[10px] leading-relaxed text-slate-500">
          Bản MVP lưu tài khoản cục bộ (localStorage). Kiến trúc được tách lớp để thay bằng Supabase trong giai đoạn 5.
        </p>
      </motion.div>
    </div>
  );
}
