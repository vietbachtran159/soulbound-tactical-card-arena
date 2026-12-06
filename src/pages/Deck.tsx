import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useGameData } from '../lib/hooks';
import { useProfileStore } from '../store/profileStore';
import { CardView } from '../components/CardView';
import { SectionTitle } from '../components/ui';
import { ROLE_LABELS, cn } from '../lib/ui';

export function Deck() {
  const data = useGameData();
  const copies = Math.max(1, data.rules.cardCopies);
  const { profile, current } = useAccount();
  const toggleDeckCard = useProfileStore((s) => s.toggleDeckCard);
  const resetDeck = useProfileStore((s) => s.resetDeck);
  const guestLogin = useProfileStore((s) => s.guestLogin);

  const enabled = useMemo(() => data.characters.filter((c) => c.enabled !== false), [data]);
  const team = profile?.team;
  const [tab, setTab] = useState(enabled[0]?.id ?? '');

  const activeIds = team ? [team.main, team.support1, team.support2] : [];
  const selectedIds = (charId: string) => {
    const all = data.cards.filter((c) => c.charId === charId && c.enabled !== false).map((c) => c.id);
    const chosen = profile?.deckChoices?.[charId];
    return chosen && chosen.length ? chosen.filter((id) => all.includes(id)) : all;
  };

  const selectedChar = enabled.find((c) => c.id === tab) ?? enabled[0];
  const charCards = data.cards.filter((c) => c.charId === selectedChar?.id && c.enabled !== false);

  const deckTotal = activeIds.reduce((s, id) => s + selectedIds(id).length * copies, 0);
  const deckTarget = activeIds.length * 10 * copies;
  const spCurve = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const id of activeIds) {
      for (const cid of selectedIds(id)) {
        const card = data.cards.find((c) => c.id === cid);
        if (card) counts[card.cost] = (counts[card.cost] ?? 0) + copies;
      }
    }
    return counts;
  }, [activeIds, data, profile, copies]);

  const toggle = (cardId: string) => {
    if (!selectedChar) return;
    if (!current) guestLogin();
    const all = data.cards.filter((c) => c.charId === selectedChar.id && c.enabled !== false).map((c) => c.id);
    if (selectedIds(selectedChar.id).length === 1 && selectedIds(selectedChar.id).includes(cardId)) return;
    toggleDeckCard(selectedChar.id, cardId, all);
  };

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Bộ bài"
        title={`Kiến tạo ${deckTarget} lá`}
        desc={`Mỗi nhân vật đang tham chiến đóng góp 10 thẻ, mỗi thẻ nhân ${copies} bản vào Deck chung. Nhân vật dự bị chưa vào Deck cho tới khi được thay vào sân.`}
        right={
          <div className="rounded-xl border border-aurum-400/30 bg-aurum-500/[0.07] px-4 py-2 text-center">
            <p className="text-[9px] uppercase tracking-widest text-aurum-400">Tổng Deck</p>
            <p className={cn('font-display text-xl font-bold', deckTotal === deckTarget ? 'text-white' : 'text-aurum-300')}>{deckTotal}/{deckTarget}</p>
          </div>
        }
      />

      {!current && (
        <p className="rounded-xl border border-aurum-400/25 bg-aurum-500/[0.07] px-4 py-3 text-xs text-aurum-200">
          Chưa đăng nhập — thay đổi sẽ lưu vào hồ sơ khách. <Link to="/auth" className="font-semibold underline">Tạo tài khoản</Link>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          {enabled.map((c) => {
            const isActive = activeIds.includes(c.id);
            const count = selectedIds(c.id).length;
            const role = team ? (Object.keys(team) as (keyof typeof team)[]).find((k) => team[k] === c.id) : undefined;
            return (
              <button
                key={c.id}
                onClick={() => setTab(c.id)}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition',
                  tab === c.id ? 'border-arcane-400/60 bg-arcane-500/10' : 'border-white/10 bg-white/[0.02] hover:border-white/20',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-white">{c.name}</p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-500">
                      {role ? ROLE_LABELS[role] : 'Không trong đội'}
                    </p>
                  </div>
                  <span className={cn('text-xs font-bold', isActive ? 'text-soul-300' : 'text-slate-500')}>{count * copies} lá</span>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${(count / 10) * 100}%`, background: c.color }} />
                </div>
              </button>
            );
          })}
          <Link to="/team" className="btn-ghost w-full">Đổi đội hình</Link>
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
                  {selectedIds(selectedChar.id).length}/10 thẻ · {selectedIds(selectedChar.id).length * copies} lá trong Deck · Nhấn thẻ để bật/tắt
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className="btn-ghost !py-2 text-xs"
                  onClick={() => {
                    if (!current) guestLogin();
                    resetDeck(selectedChar.id);
                  }}
                >
                  Dùng toàn bộ 10 thẻ (×{copies})
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {Object.entries(spCurve)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([cost, n]) => (
                <div key={cost} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5">
                  <span className="font-display text-xs font-bold text-aurum-300">{cost} SP</span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-gradient-to-r from-arcane-400 to-soul-400" style={{ width: `${(n / Math.max(1, deckTotal)) * 100 * 4}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300">×{n}</span>
                </div>
              ))}
          </div>

          <div className="flex flex-wrap gap-3">
            {charCards.map((card) => {
              const included = selectedChar ? selectedIds(selectedChar.id).includes(card.id) : false;
              const last = selectedChar ? selectedIds(selectedChar.id).length === 1 && included : false;
              return (
                <div key={card.id} className={cn('relative', !included && 'opacity-40')}>
                  <CardView
                    card={card}
                    char={selectedChar}
                    size="md"
                    selected={included}
                    disabled={last}
                    reason={last ? 'Phải giữ ít nhất 1 lá' : undefined}
                    onClick={() => toggle(card.id)}
                  />
                  <span
                    className={cn(
                      'absolute bottom-1.5 right-1.5 z-20 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                      included ? 'border-emerald-400/40 bg-emerald-500/90 text-white' : 'border-white/20 bg-black/70 text-slate-300',
                    )}
                  >
                    {included ? `Trong Deck ×${copies}` : 'Đã loại'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="panel p-4 text-xs leading-relaxed text-slate-400">
            <p className="font-semibold text-slate-200">Quy tắc bộ bài</p>
            <p className="mt-1">Bắt đầu trận rút ngẫu nhiên 5 lá. Mỗi lượt (kể cả lượt đầu) rút thêm 1 lá. Không giới hạn số lá trên tay. Bài đã sử dụng đi vào Mộ.</p>
            <p className="mt-1">Khi thay nhân vật dự bị: toàn bộ tay bài được thu hồi, bài còn lại của nhân vật bị thay bị loại khỏi Deck, {10 * copies} lá của nhân vật mới được thêm vào, xáo trộn và rút lại đúng số lá đã thu hồi.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
