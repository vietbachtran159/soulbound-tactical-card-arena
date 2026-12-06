import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useGameData } from '../lib/hooks';
import { useProfileStore } from '../store/profileStore';
import { EmptyState, SectionTitle } from '../components/ui';
import { DIFFICULTY_LABELS, MODE_LABELS, charName, cn, formatDuration, timeAgo } from '../lib/ui';

export function History() {
  const { current, profile } = useAccount();
  const data = useGameData();
  const history = useProfileStore((s) => (s.current ? s.history[s.current] ?? [] : []));
  const clearHistory = useProfileStore((s) => s.clearHistory);
  const guestLogin = useProfileStore((s) => s.guestLogin);
  const [filter, setFilter] = useState<'all' | 'win' | 'loss'>('all');

  const list = history.filter((h) => filter === 'all' || h.result === filter);
  const total = (profile?.wins ?? 0) + (profile?.losses ?? 0);
  const rate = total ? Math.round(((profile?.wins ?? 0) / total) * 100) : 0;

  if (!current) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <SectionTitle eyebrow="Lịch sử" title="Nhật ký chiến đấu" />
        <EmptyState
          icon="⚔"
          title="Bạn chưa đăng nhập"
          desc="Đăng nhập hoặc chơi với tư cách khách để lưu lại kết quả từng trận."
          action={
            <div className="flex gap-2">
              <Link to="/auth" className="btn-primary">Đăng nhập</Link>
              <button className="btn-ghost" onClick={guestLogin}>Chơi khách</button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Lịch sử"
        title="Nhật ký chiến đấu"
        desc="Mọi trận đấu hoàn tất được ghi lại cùng kết quả, số hiệp và đội hình."
        right={
          <button
            className="btn-danger !py-2 text-xs"
            onClick={() => {
              if (confirm('Xóa toàn bộ lịch sử trận đấu?')) clearHistory();
            }}
          >
            Xóa lịch sử
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: 'Tổng trận', value: total, tone: 'text-white' },
          { label: 'Thắng', value: profile?.wins ?? 0, tone: 'text-emerald-300' },
          { label: 'Thua', value: profile?.losses ?? 0, tone: 'text-rose-300' },
          { label: 'Tỷ lệ thắng', value: `${rate}%`, tone: 'text-aurum-300' },
        ].map((s) => (
          <div key={s.label} className="panel p-4">
            <p className="text-[10px] uppercase tracking-widest text-slate-500">{s.label}</p>
            <p className={cn('mt-1 font-display text-2xl font-bold', s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {(['all', 'win', 'loss'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
              filter === f ? 'border-arcane-400/50 bg-arcane-500/15 text-white' : 'border-white/10 text-slate-400 hover:text-white',
            )}
          >
            {f === 'all' ? 'Tất cả' : f === 'win' ? 'Thắng' : 'Thua'}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="✦"
          title="Chưa có trận đấu nào"
          desc="Kết quả trận đấu sẽ xuất hiện ở đây ngay sau khi kết thúc."
          action={<Link to="/modes" className="btn-primary">Bắt đầu trận đấu</Link>}
        />
      ) : (
        <div className="space-y-2">
          {list.map((h) => (
            <div key={h.id} className="panel flex flex-wrap items-center gap-4 p-4">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold',
                  h.result === 'win'
                    ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-400/30 bg-rose-500/10 text-rose-300',
                )}
              >
                {h.result === 'win' ? 'W' : 'L'}
              </div>
              <div className="min-w-[160px] flex-1">
                <p className="text-sm font-semibold text-white">
                  {h.result === 'win' ? 'Chiến thắng' : 'Thất bại'} <span className="text-slate-500">vs</span> {h.opponentName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {MODE_LABELS[h.mode]} · {DIFFICULTY_LABELS[h.difficulty]} · {h.rounds} hiệp · {h.turns} lượt · {formatDuration(h.durationMs)}
                </p>
              </div>
              <div className="hidden max-w-[280px] flex-wrap gap-1 md:flex">
                {h.playerTeam.map((id) => (
                  <span key={id} className="chip !py-0.5 !text-[9px]">{charName(data.characters, id)}</span>
                ))}
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500">{timeAgo(h.date)}</p>
                <p className="text-[10px] text-slate-600">{new Date(h.date).toLocaleString('vi-VN')}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
