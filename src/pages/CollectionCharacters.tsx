import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameData } from '../lib/hooks';
import { ArtPortrait } from '../components/ArtPortrait';
import { Modal, SectionTitle } from '../components/ui';
import { CardView } from '../components/CardView';
import { charEmblem, cn } from '../lib/ui';
import type { CharacterData } from '../engine/types';

export function CollectionCharacters() {
  const data = useGameData();
  const [viewing, setViewing] = useState<CharacterData | null>(null);
  const chars = data.characters.filter((c) => c.enabled !== false);

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Bộ sưu tập"
        title="Nhân vật"
        desc="Toàn bộ linh hồn khả dụng, chỉ số gốc và bộ kỹ năng đã được triển khai trong Effect Engine."
        right={<Link to="/collection/cards" className="btn-ghost">Thẻ bài →</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {chars.map((c) => {
          const cards = data.cards.filter((x) => x.charId === c.id && x.enabled !== false);
          return (
            <button
              key={c.id}
              onClick={() => setViewing(c)}
              className="panel group overflow-hidden text-left transition hover:-translate-y-1 hover:border-white/25"
              style={{ boxShadow: `0 30px 70px -60px ${c.color}` }}
            >
              <div className="relative h-52">
                <ArtPortrait
                  src={c.art}
                  name={c.name}
                  color={c.color}
                  accent={c.accent}
                  emblem={charEmblem(c.id)}
                  className="h-full w-full transition duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-abyss-950 to-transparent p-3.5 pt-10">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.22em]" style={{ color: c.color }}>{c.title}</p>
                    <p className="font-display text-xl font-bold text-white">{c.name}</p>
                  </div>
                  <div className="flex gap-1.5 text-[11px] font-bold">
                    <span className="rounded border border-rose-400/30 bg-rose-500/10 px-1.5 py-0.5 text-rose-300">♥ {c.id === 'march7' ? data.rules.marchHp : c.baseHp}</span>
                    <span className="rounded border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-300">⚔ {c.baseAtk}</span>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <p className="text-[10px] uppercase tracking-widest text-slate-500">{c.roleText}</p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-slate-200">{c.skillName}:</span> {c.skillText}
                </p>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5">{cards.length} lá bài</span>
                  <span className="text-arcane-300 opacity-0 transition group-hover:opacity-100">Xem chi tiết →</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name}
        subtitle={viewing ? `${viewing.title} · ${viewing.roleText}` : undefined}
        width="max-w-4xl"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
              <ArtPortrait
                src={viewing.art}
                name={viewing.name}
                color={viewing.color}
                accent={viewing.accent}
                emblem={charEmblem(viewing.id)}
                className="h-80 w-full rounded-2xl border border-white/10"
              />
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] p-3">
                    <p className="text-[9px] uppercase tracking-widest text-slate-400">HP cơ bản</p>
                    <p className="font-display text-2xl font-bold text-rose-300">{viewing.id === 'march7' ? data.rules.marchHp : viewing.baseHp}</p>
                    {viewing.hpPending && <p className="text-[9px] text-aurum-400">Luật đang chờ xác nhận · chỉnh trong Quản trị</p>}
                  </div>
                  <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-3">
                    <p className="text-[9px] uppercase tracking-widest text-slate-400">ATK cơ bản</p>
                    <p className="font-display text-2xl font-bold text-amber-300">{viewing.baseAtk}</p>
                  </div>
                </div>
                <div className={cn('rounded-xl border border-white/10 bg-white/[0.03] p-4')}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-aurum-400">Skill chính</p>
                  <p className="mt-1 font-display text-sm font-semibold text-white">{viewing.skillName}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{viewing.skillText}</p>
                </div>
                {viewing.flavor && <p className="text-xs italic text-slate-500">“{viewing.flavor}”</p>}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[10px] leading-relaxed text-slate-400">
                  <p className="font-semibold text-slate-300">Nội tại / Trigger</p>
                  <ul className="mt-1 list-inside list-disc space-y-0.5">
                    {(viewing.passives ?? []).map((p, i) => (
                      <li key={i}>
                        {p.trigger === 'battleStart' ? 'Khi vào trận' : p.trigger === 'turnStart' ? 'Đầu lượt' : `Mỗi ${p.every ?? 1} lượt`}
                        {p.mainOnly ? ' (chỉ khi là nhân vật chính)' : ''} · {p.ops.length} hiệu ứng
                      </li>
                    ))}
                    {(!viewing.passives || viewing.passives.length === 0) && <li>Không có nội tại thụ động.</li>}
                  </ul>
                </div>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">10 thẻ · 3 bản mỗi thẻ</p>
              <div className="flex gap-2.5 overflow-x-auto pb-2">
                {data.cards
                  .filter((x) => x.charId === viewing.id && x.enabled !== false)
                  .map((card) => (
                    <CardView key={card.id} card={card} char={viewing} size="sm" />
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
