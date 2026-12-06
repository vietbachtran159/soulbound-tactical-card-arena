import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameData } from '../lib/hooks';
import { CardView } from '../components/CardView';
import { Modal, SectionTitle } from '../components/ui';
import { TAG_LABELS, TAG_COLORS, charEmblem, cn } from '../lib/ui';
import type { CardData, CardTag } from '../engine/types';

const TAGS: CardTag[] = ['attack', 'buff', 'heal', 'shield', 'summon', 'negate', 'quick', 'retain'];

export function CollectionCards() {
  const data = useGameData();
  const [charId, setCharId] = useState('all');
  const [tag, setTag] = useState<'all' | CardTag>('all');
  const [cost, setCost] = useState<number | 'all'>('all');
  const [q, setQ] = useState('');
  const [viewing, setViewing] = useState<CardData | null>(null);

  const cards = useMemo(
    () =>
      data.cards.filter((c) => {
        if (c.enabled === false) return false;
        if (charId !== 'all' && c.charId !== charId) return false;
        if (tag !== 'all' && !c.tags.includes(tag)) return false;
        if (cost !== 'all' && c.cost !== cost) return false;
        if (q && !`${c.name} ${c.desc}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [data, charId, tag, cost, q],
  );

  const viewingChar = viewing ? data.characters.find((c) => c.id === viewing.charId) : undefined;

  return (
    <div className="space-y-6 pb-8">
      <SectionTitle
        eyebrow="Bộ sưu tập"
        title="Thẻ bài"
        desc={`${data.cards.filter((c) => c.enabled !== false).length} lá bài với đầy đủ loại, chi phí SP, điều kiện và hiệu ứng được thực thi.`}
        right={<Link to="/collection/characters" className="btn-ghost">Nhân vật →</Link>}
      />

      <div className="panel space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCharId('all')}
            className={cn('rounded-lg border px-3 py-1.5 text-xs font-semibold', charId === 'all' ? 'border-aurum-400/50 bg-aurum-500/10 text-aurum-300' : 'border-white/10 text-slate-400 hover:text-white')}
          >
            Tất cả nhân vật
          </button>
          {data.characters.filter((c) => c.enabled !== false).map((c) => (
            <button
              key={c.id}
              onClick={() => setCharId(c.id)}
              className={cn('rounded-lg border px-3 py-1.5 text-xs font-semibold transition', charId === c.id ? 'text-white' : 'border-white/10 text-slate-400 hover:text-white')}
              style={charId === c.id ? { borderColor: `${c.color}88`, background: `${c.color}22` } : undefined}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTag('all')}
            className={cn('chip', tag === 'all' && 'border-white/40 text-white')}
          >
            Mọi loại
          </button>
          {TAGS.map((t) => (
            <button
              key={t}
              onClick={() => setTag(t)}
              className={cn('chip', tag === t && `${TAG_COLORS[t].border} ${TAG_COLORS[t].bg} ${TAG_COLORS[t].text}`)}
            >
              {TAG_LABELS[t]}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-white/10" />
          <button onClick={() => setCost('all')} className={cn('chip', cost === 'all' && 'border-white/40 text-white')}>Mọi SP</button>
          {[0, 1, 2, 3, 5, 6].map((c) => (
            <button key={c} onClick={() => setCost(c)} className={cn('chip', cost === c && 'border-aurum-400/50 text-aurum-300')}>
              {c} SP
            </button>
          ))}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên hoặc hiệu ứng…"
            className="input ml-auto max-w-[240px] !py-1.5 text-xs"
          />
        </div>
      </div>

      <p className="text-xs text-slate-500">{cards.length} lá bài</p>

      <div className="flex flex-wrap gap-3">
        {cards.map((card) => {
          const char = data.characters.find((c) => c.id === card.charId);
          return (
            <CardView
              key={card.id}
              card={card}
              char={char}
              size="md"
              onClick={() => setViewing(card)}
            />
          );
        })}
        {cards.length === 0 && <p className="w-full py-10 text-center text-sm text-slate-500">Không có lá bài phù hợp bộ lọc.</p>}
      </div>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name}
        subtitle={viewing ? `${viewingChar?.name ?? viewing.charId} · ${viewing.cost} SP · ${viewing.tags.map((t) => TAG_LABELS[t]).join(' / ')}` : undefined}
        width="max-w-3xl"
      >
        {viewing && (
          <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
            <CardView card={viewing} char={viewingChar} size="md" showFull />
            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-aurum-400">Hiệu ứng</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{viewing.desc}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
                <p className="font-semibold text-slate-300">Metadata</p>
                <ul className="mt-1 space-y-1 text-[11px] text-slate-400">
                  <li>Loại: <span className="text-slate-200">{viewing.tags.map((t) => TAG_LABELS[t]).join(', ')}</span></li>
                  <li>Chi phí: <span className="text-aurum-300">{viewing.cost} SP</span></li>
                  <li>Mục tiêu: <span className="text-slate-200">{viewing.targeting === 'none' ? 'Không chọn' : viewing.targeting === 'ally' ? 'Một đồng minh' : viewing.targeting === 'enemy' ? 'Một kẻ địch' : viewing.targeting === 'twoAllies' ? 'Hai đồng minh' : 'Đồng minh đã gục'}</span></li>
                  {viewing.requires && (
                    <li className="text-aurum-300">
                      Điều kiện: {[
                        viewing.requires.minHumor ? `${viewing.requires.minHumor} Hài hước` : '',
                        viewing.requires.minGrace ? `${viewing.requires.minGrace} Ân điển` : '',
                        viewing.requires.minSlash ? `${viewing.requires.minSlash} lần Chém` : '',
                        viewing.requires.needsLong ? 'Cần Long' : '',
                        viewing.requires.needsMilkteaLink ? 'Cần Trà sữa' : '',
                        viewing.requires.oncePerBattle ? 'Một lần/trận' : '',
                      ].filter(Boolean).join(' · ')}
                    </li>
                  )}
                  {viewing.pendingRule && <li className="text-fuchsia-300">Luật/điều kiện đang chờ xác nhận.</li>}
                  <li>Hiệu ứng thực thi: <span className="text-slate-200">{viewing.ops.length} bước</span></li>
                </ul>
              </div>
              {viewing.flavor && <p className="text-xs italic text-slate-500">“{viewing.flavor}”</p>}
              <p className="text-[10px] text-slate-500">Biểu tượng: {charEmblem(viewing.charId)} · Character ID: {viewing.charId}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
