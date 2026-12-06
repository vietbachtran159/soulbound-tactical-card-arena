import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useGameData } from '../lib/hooks';
import { DEFAULT_TEAM, useProfileStore, type UserTeam } from '../store/profileStore';
import { CardView } from '../components/CardView';
import { SectionTitle } from '../components/ui';
import { ROLE_LABELS, cn } from '../lib/ui';
import {
  TEAM_ROLES,
  canAddCard,
  canRemoveCard,
  copyLimit,
  countForChar,
  countTotal,
  deckLimit,
  defaultDeckCounts,
  resolveDeckCounts,
  sanitizeDeckCounts,
  teamIdsOf,
  validateDeck,
} from '../lib/deck';

interface Notice {
  kind: 'ok' | 'error' | 'info';
  text: string;
}

export function Deck() {
  const data = useGameData();
  const { profile, current } = useAccount();
  const setDeck = useProfileStore((s) => s.setDeck);
  const guestLogin = useProfileStore((s) => s.guestLogin);

  const enabled = useMemo(() => data.characters.filter((c) => c.enabled !== false), [data]);
  const team: UserTeam = profile?.team ?? DEFAULT_TEAM;
  const teamIds = useMemo(() => teamIdsOf(team, DEFAULT_TEAM), [team]);
  const counts = useMemo(() => resolveDeckCounts(profile, data, DEFAULT_TEAM), [profile, data]);
  const info = useMemo(() => validateDeck(counts, teamIds, data), [counts, teamIds, data]);
  const max = deckLimit(data.rules);
  const copyMax = copyLimit(data.rules);
  const total = countTotal(counts);
  const full = total >= max;
  const defaultTab = teamIds[0] ?? enabled[0]?.id ?? '';
  const [tab, setTab] = useState(defaultTab);
  const [notice, setNotice] = useState<Notice | null>(null);

  const selectedChar = enabled.find((c) => c.id === tab) ?? enabled.find((c) => c.id === defaultTab) ?? enabled[0];
  const charCards = data.cards.filter((c) => c.charId === selectedChar?.id && c.enabled !== false);
  const charQty = selectedChar ? countForChar(counts, data, selectedChar.id) : 0;
  const roleOf = (charId: string) => TEAM_ROLES.find((k) => team[k] === charId);

  const persist = (next: Record<string, number>) => {
    if (!current) guestLogin();
    setDeck(next);
  };

  const addCard = (cardId: string) => {
    if (!selectedChar) return;
    const check = canAddCard(counts, cardId, teamIds, data);
    if (!check.ok) {
      setNotice({ kind: 'error', text: check.reason ?? 'Không thể thêm lá này.' });
      return;
    }
    const next = { ...counts, [cardId]: check.qty + 1 };
    persist(next);
    const card = data.cards.find((c) => c.id === cardId);
    setNotice({ kind: 'ok', text: `${card?.name ?? 'Lá bài'}: ${check.qty + 1}/${copyMax} bản · Deck ${countTotal(next)}/${max}.` });
  };

  const removeCard = (cardId: string) => {
    const check = canRemoveCard(counts, cardId);
    if (!check.ok) {
      setNotice({ kind: 'error', text: check.reason ?? 'Không thể bớt lá này.' });
      return;
    }
    const next = { ...counts, [cardId]: check.qty - 1 };
    if (next[cardId] <= 0) delete next[cardId];
    persist(next);
    const card = data.cards.find((c) => c.id === cardId);
    setNotice({ kind: 'info', text: `${card?.name ?? 'Lá bài'}: còn ${check.qty - 1}/${copyMax} bản.` });
  };

  const resetAll = () => {
    const next = defaultDeckCounts(data, teamIds);
    persist(next);
    setNotice({ kind: 'info', text: `Đã đặt lại Deck mặc định ${countTotal(next)}/${max} lá (1 bản mỗi thẻ).` });
  };

  const cleanInvalid = () => {
    const next = sanitizeDeckCounts(counts, teamIds, data);
    persist(next);
    setNotice({ kind: 'info', text: `Đã xóa ${info.invalidIds.length} lá không hợp lệ. Deck còn ${countTotal(next)}/${max}.` });
  };

  const spCurve = useMemo(() => {
    const byCost: Record<number, number> = {};
    for (const [cardId, qty] of Object.entries(counts)) {
      const card = data.cards.find((c) => c.id === cardId);
      if (!card) continue;
      byCost[card.cost] = (byCost[card.cost] ?? 0) + qty;
    }
    return byCost;
  }, [counts, data]);

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Bộ bài"
        title={`Deck ${total}/${max} lá`}
        desc={`Tối đa ${max} lá cho cả đội, tối đa ${copyMax} bản cho mỗi lá. Nhấn thẻ để thêm 1 bản, dùng nút − để bớt. Deck hợp lệ mới có thể bắt đầu trận.`}
        right={
          <div className="rounded-xl border border-aurum-400/30 bg-aurum-500/[0.07] px-4 py-2 text-center">
            <p className="text-[9px] uppercase tracking-widest text-aurum-400">Tổng Deck</p>
            <p className={cn('font-display text-xl font-bold', info.valid ? 'text-emerald-300' : 'text-aurum-300')}>
              {total}/{max}
            </p>
            <p className={cn('text-[9px] font-semibold', info.valid ? 'text-emerald-300' : 'text-rose-300')}>
              {info.valid ? '✓ Hợp lệ' : '✕ Chưa hợp lệ'}
            </p>
          </div>
        }
      />

      {!current && (
        <p className="rounded-xl border border-aurum-400/25 bg-aurum-500/[0.07] px-4 py-3 text-xs text-aurum-200">
          Chưa đăng nhập — thay đổi sẽ lưu vào hồ sơ khách. <Link to="/auth" className="font-semibold underline">Tạo tài khoản</Link>
        </p>
      )}

      {!info.valid && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/[0.07] p-3 text-xs text-rose-200">
          <p className="font-semibold">Deck chưa hợp lệ — trận mới sẽ bị chặn cho tới khi sửa xong:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {info.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          {info.invalidIds.length > 0 && (
            <button className="btn-ghost mt-2 !py-1.5 text-[11px]" onClick={cleanInvalid}>
              Xóa {info.invalidIds.length} lá không hợp lệ
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
        <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
          Còn <b className="text-aurum-300">{info.remaining}</b> chỗ trống
        </span>
        <span className={cn('rounded-lg border px-2.5 py-1', full ? 'border-amber-400/30 bg-amber-500/10 text-amber-200' : 'border-white/10 bg-white/[0.03]')}>
          {full ? `Deck đã đủ ${max}/${max} — chỉ có thể xóa bớt` : `Mỗi lá tối đa ${copyMax} bản`}
        </span>
        <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">Bao gồm cả nhân vật dự bị</span>
        <button className="btn-ghost ml-auto !py-1.5 text-[11px]" onClick={resetAll}>
          Đặt lại mặc định (1 bản/thẻ)
        </button>
      </div>

      {notice && (
        <div
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs',
            notice.kind === 'error'
              ? 'border-rose-400/30 bg-rose-500/10 text-rose-200'
              : notice.kind === 'ok'
                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                : 'border-white/10 bg-white/[0.03] text-slate-300',
          )}
        >
          <p>{notice.text}</p>
          <button className="text-[10px] uppercase tracking-wider opacity-70 hover:opacity-100" onClick={() => setNotice(null)}>
            Đóng
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          {teamIds.map((id) => {
            const c = enabled.find((x) => x.id === id);
            const role = roleOf(id);
            const qty = countForChar(counts, data, id);
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition',
                  tab === id ? 'border-arcane-400/60 bg-arcane-500/10' : 'border-white/10 bg-white/[0.02] hover:border-white/20',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-white">{c?.name ?? id}</p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-500">
                      {role ? ROLE_LABELS[role] : 'Không trong đội'}
                    </p>
                  </div>
                  <span className={cn('text-xs font-bold', qty > 0 ? 'text-soul-300' : 'text-slate-500')}>{qty} lá</span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (qty / Math.max(1, max)) * 100)}%`, background: c?.color }} />
                </div>
              </button>
            );
          })}
          <Link to="/team" className="btn-ghost w-full">Đổi đội hình</Link>
          <p className="px-1 text-[10px] leading-relaxed text-slate-600">
            Deck Builder quản lý tổng số bản của cả 4 nhân vật. Khi vào trận, chỉ 3 nhân vật trên sân được xáo vào Deck;
            bài của dự bị chờ sẵn và được thêm khi thay nhân vật.
          </p>
        </div>

        <div className="space-y-4">
          {selectedChar && (
            <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: selectedChar.color }}>
                  {selectedChar.roleText}
                </p>
                <h2 className="font-display text-xl font-bold text-white">{selectedChar.name}</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {charQty} bản trong Deck · {charCards.filter((c) => (counts[c.id] ?? 0) > 0).length}/{charCards.length} lá đang dùng ·
                  nhấn thẻ để thêm, nút − để bớt
                </p>
              </div>
              <span className={cn('rounded-lg border px-2.5 py-1 text-[10px] font-semibold', charQty > 0 ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-400/30 bg-rose-500/10 text-rose-300')}>
                {charQty > 0 ? 'Có bài trong Deck' : 'Chưa có lá nào'}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {Object.entries(spCurve)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([cost, n]) => (
                <div key={cost} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5">
                  <span className="font-display text-xs font-bold text-aurum-300">{cost} SP</span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-gradient-to-r from-arcane-400 to-soul-400" style={{ width: `${(n / Math.max(1, total)) * 100 * 4}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300">×{n}</span>
                </div>
              ))}
            {Object.keys(spCurve).length === 0 && <p className="text-xs text-slate-500">Deck đang trống.</p>}
          </div>

          <div className="flex flex-wrap gap-3">
            {charCards.map((card) => {
              const qty = counts[card.id] ?? 0;
              const atMax = qty >= copyMax;
              const blocked = atMax || full;
              return (
                <div key={card.id} className={cn('relative flex w-[150px] flex-col', qty === 0 && 'opacity-45')}>
                  <CardView
                    card={card}
                    char={selectedChar}
                    size="md"
                    selected={qty > 0}
                    disabled={blocked}
                    onClick={() => addCard(card.id)}
                  />
                  <div className="mt-1 flex items-center justify-between gap-1 px-0.5">
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[9px] font-bold',
                        qty > 0 ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300' : 'border-white/15 bg-black/40 text-slate-400',
                      )}
                    >
                      {qty}/{copyMax}
                    </span>
                    {blocked && (
                      <span className={cn('truncate text-[9px] font-semibold', atMax ? 'text-amber-300' : 'text-slate-400')}>
                        {atMax ? `Tối đa ${copyMax}` : 'Hết chỗ'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    title="Bớt 1 bản"
                    disabled={qty <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeCard(card.id);
                    }}
                    className={cn(
                      'absolute right-1 top-1 z-30 flex h-6 w-6 items-center justify-center rounded-full border text-sm font-bold shadow transition',
                      qty > 0
                        ? 'border-rose-300/50 bg-rose-500/90 text-white hover:bg-rose-400'
                        : 'cursor-not-allowed border-white/10 bg-black/50 text-slate-600',
                    )}
                  >
                    −
                  </button>
                </div>
              );
            })}
            {!charCards.length && <p className="text-xs text-slate-500">Nhân vật này chưa có lá bài nào.</p>}
          </div>

          <div className="panel p-4 text-xs leading-relaxed text-slate-400">
            <p className="font-semibold text-slate-200">Quy tắc bộ bài v1.2</p>
            <p className="mt-1">
              Deck tối đa <b className="text-white">{max} lá</b>, mỗi Card ID tối đa <b className="text-white">{copyMax} bản</b>.
              Thêm/bớt được kiểm tra ngay; khi đủ {max} lá chỉ có thể xóa. Trận mới bị chặn nếu Deck vượt giới hạn,
              có lá không tồn tại, bị vô hiệu hóa hoặc không thuộc đội.
            </p>
            <p className="mt-1">
              Bắt đầu trận rút ngẫu nhiên {data.rules.handDrawStart} lá. Mỗi lượt (kể cả lượt đầu) rút thêm {data.rules.drawPerTurn} lá.
              Bài đã sử dụng đi vào Mộ.
            </p>
            <p className="mt-1">
              Khi thay nhân vật Chính: toàn bộ tay bài được thu hồi, bài chưa rút của nhân vật bị thay bị loại khỏi Deck,
              bài của dự bị được thêm vào, xáo trộn và rút lại đúng số lá đã thu hồi. Bài đã dùng vẫn nằm trong Mộ.
              Nếu tổng sau khi thay vượt {max} lá hoặc {copyMax} bản/lá, hệ thống báo lỗi và không thay nhân vật.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
