import { useMemo, useState } from 'react';
import { useGameData } from '../lib/hooks';
import { useDataStore } from '../store/dataStore';
import { SectionTitle } from '../components/ui';
import { ArtPortrait } from '../components/ArtPortrait';
import { charEmblem, cn } from '../lib/ui';
import type { CardData, CardTag, CharacterData, Op, RulesConfig, TargetKind } from '../engine/types';

type Tab = 'characters' | 'cards' | 'rules' | 'add';

const ALL_TAGS: CardTag[] = ['attack', 'buff', 'heal', 'shield', 'summon', 'negate', 'quick', 'retain'];
const TARGETS: TargetKind[] = ['none', 'ally', 'enemy', 'twoAllies', 'deadAlly'];
const OPS_TEMPLATE: Op[] = [
  { t: 'damage', sel: 'chosen', amt: { k: 'num', v: 3 } },
];

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'characters', label: 'Nhân vật', icon: '◈' },
  { id: 'cards', label: 'Thẻ bài & hiệu ứng', icon: '🂠' },
  { id: 'rules', label: 'Luật chơi', icon: '⚖' },
  { id: 'add', label: 'Thêm dữ liệu', icon: '＋' },
];

export function Admin() {
  const data = useGameData();
  const store = useDataStore();
  const [tab, setTab] = useState<Tab>('characters');
  const [notice, setNotice] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2400);
  };

  return (
    <div className="space-y-6 pb-10">
      <SectionTitle
        eyebrow="Quản trị"
        title="Xưởng chế tác"
        desc="Chỉnh chỉ số, thẻ bài, hiệu ứng và luật chơi. Mọi thay đổi lưu vào localStorage và áp dụng ngay cho trận mới."
        right={
          <button
            className="btn-danger !py-2 text-xs"
            onClick={() => {
              if (confirm('Khôi phục toàn bộ dữ liệu gốc? Các chỉnh sửa và dữ liệu thêm sẽ bị xóa.')) {
                store.resetData();
                flash('Đã khôi phục dữ liệu gốc.');
              }
            }}
          >
            Khôi phục gốc
          </button>
        }
      />

      <div className="rounded-xl border border-aurum-400/25 bg-aurum-500/[0.07] px-4 py-3 text-[11px] leading-relaxed text-aurum-200">
        ⚠ Dữ liệu nhân vật/thẻ hiện được lưu cục bộ (localStorage). Không tự ý thay đổi luật đã được xác định trong đề bài;
        các thông số chưa chốt được ghi chú “chờ xác nhận”. Bản production sẽ chuyển sang PostgreSQL/Supabase.
      </div>

      {notice && <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">{notice}</p>}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-xl border px-4 py-2 text-xs font-semibold transition',
              tab === t.id ? 'border-arcane-400/50 bg-arcane-500/15 text-white' : 'border-white/10 text-slate-400 hover:text-white',
            )}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'characters' && <CharacterAdmin data={data} flash={flash} />}
      {tab === 'cards' && <CardAdmin data={data} flash={flash} />}
      {tab === 'rules' && <RulesAdmin data={data} flash={flash} />}
      {tab === 'add' && <AddAdmin data={data} flash={flash} />}
    </div>
  );
}

function CharacterAdmin({ data, flash }: { data: ReturnType<typeof useGameData>; flash: (s: string) => void }) {
  const updateCharacter = useDataStore((s) => s.updateCharacter);
  const deleteCharacter = useDataStore((s) => s.deleteCharacter);
  const updateRules = useDataStore((s) => s.updateRules);
  const [selected, setSelected] = useState(data.characters[0]?.id ?? '');
  const char = data.characters.find((c) => c.id === selected) ?? data.characters[0];
  const [draft, setDraft] = useState<CharacterData | null>(char ?? null);
  const isBase = ['danheng', 'hanabi', 'march7', 'seraphine'].includes(char?.id ?? '');

  const pick = (c: CharacterData) => {
    setSelected(c.id);
    setDraft(c);
  };

  if (!char) return <p className="text-sm text-slate-400">Không có nhân vật.</p>;
  const d = draft ?? char;

  const save = () => {
    if (!d) return;
    let passives = d.passives;
    const pText = (document.getElementById('passives-json') as HTMLTextAreaElement | null)?.value;
    if (pText) {
      try {
        passives = JSON.parse(pText);
      } catch {
        flash('JSON nội tại không hợp lệ.');
        return;
      }
    }
    updateCharacter(d.id, {
      name: d.name,
      title: d.title,
      roleText: d.roleText,
      baseHp: Number(d.baseHp),
      baseAtk: Number(d.baseAtk),
      skillName: d.skillName,
      skillText: d.skillText,
      art: d.art,
      color: d.color,
      accent: d.accent,
      spCapBonus: Number(d.spCapBonus) || undefined,
      enabled: d.enabled !== false,
      passives,
    });
    if (d.id === 'march7') updateRules({ marchHp: Number(d.baseHp) });
    flash(`Đã lưu ${d.name}.`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-2">
        {data.characters.map((c) => (
          <button
            key={c.id}
            onClick={() => pick(c)}
            className={cn(
              'flex w-full items-center gap-2 rounded-xl border p-2 text-left transition',
              c.id === char.id ? 'border-aurum-400/60 bg-aurum-500/[0.07]' : 'border-white/10 bg-white/[0.02] hover:border-white/20',
            )}
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
              <ArtPortrait src={c.art} name={c.name} color={c.color} emblem={charEmblem(c.id)} className="h-full w-full" showRunes={false} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{c.name}</p>
              <p className="text-[9px] text-slate-500">HP {c.baseHp} · ATK {c.baseAtk} {c.enabled === false ? '· tắt' : ''}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">{char.name}</h2>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <input
                type="checkbox"
                checked={char.enabled !== false}
                onChange={(e) => updateCharacter(char.id, { enabled: e.target.checked })}
              />
              Bật nhân vật
            </label>
            {!isBase && (
              <button
                className="btn-danger !py-1.5 text-[11px]"
                onClick={() => {
                  if (confirm(`Xóa nhân vật ${char.name} và toàn bộ thẻ của nhân vật?`)) {
                    deleteCharacter(char.id);
                    setSelected('danheng');
                    setDraft(null);
                    flash('Đã xóa nhân vật.');
                  }
                }}
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Tên</label><input className="input" value={d.name} onChange={(e) => setDraft({ ...d, name: e.target.value })} /></div>
          <div><label className="label">Danh hiệu</label><input className="input" value={d.title} onChange={(e) => setDraft({ ...d, title: e.target.value })} /></div>
          <div><label className="label">Vai trò</label><input className="input" value={d.roleText} onChange={(e) => setDraft({ ...d, roleText: e.target.value })} /></div>
          <div><label className="label">Ảnh (URL / public path)</label><input className="input" value={d.art ?? ''} onChange={(e) => setDraft({ ...d, art: e.target.value })} /></div>
          <div>
            <label className="label">HP {d.id === 'march7' && <span className="text-aurum-400">(đang chờ xác nhận)</span>}</label>
            <input type="number" className="input" value={d.baseHp} onChange={(e) => setDraft({ ...d, baseHp: Number(e.target.value) })} />
          </div>
          <div><label className="label">ATK</label><input type="number" className="input" value={d.baseAtk} onChange={(e) => setDraft({ ...d, baseAtk: Number(e.target.value) })} /></div>
          <div><label className="label">Màu chính</label><input type="color" className="input !p-1" value={d.color} onChange={(e) => setDraft({ ...d, color: e.target.value })} /></div>
          <div><label className="label">Màu phụ</label><input type="color" className="input !p-1" value={d.accent} onChange={(e) => setDraft({ ...d, accent: e.target.value })} /></div>
        </div>

        <div><label className="label">Tên skill</label><input className="input" value={d.skillName} onChange={(e) => setDraft({ ...d, skillName: e.target.value })} /></div>
        <div><label className="label">Mô tả skill</label><textarea className="input min-h-[80px]" value={d.skillText} onChange={(e) => setDraft({ ...d, skillText: e.target.value })} /></div>
        <div>
          <label className="label">Nội tại / Trigger (JSON)</label>
          <textarea
            id="passives-json"
            key={char.id}
            className="input min-h-[140px] font-mono text-[11px]"
            defaultValue={JSON.stringify(char.passives ?? [], null, 2)}
          />
          <p className="mt-1 text-[10px] text-slate-500">Trigger: battleStart | turnStart | turnInterval · Hỗ trợ mainOnly, every, ifTurnAtLeast và mảng ops.</p>
        </div>

        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setDraft(char)}>Hoàn tác</button>
          <button className="btn-gold" onClick={save}>Lưu nhân vật</button>
        </div>
      </div>
    </div>
  );
}

function CardAdmin({ data, flash }: { data: ReturnType<typeof useGameData>; flash: (s: string) => void }) {
  const updateCard = useDataStore((s) => s.updateCard);
  const deleteCard = useDataStore((s) => s.deleteCard);
  const [charFilter, setCharFilter] = useState('all');
  const [selected, setSelected] = useState<string>('');
  const cards = useMemo(
    () => data.cards.filter((c) => charFilter === 'all' || c.charId === charFilter),
    [data, charFilter],
  );
  const card = cards.find((c) => c.id === selected) ?? cards[0];
  const [draft, setDraft] = useState<CardData | null>(card ?? null);
  const [opsText, setOpsText] = useState(() => JSON.stringify(card?.ops ?? [], null, 2));
  const [error, setError] = useState('');
  const isBase = ['dh_shield_team'].length > 0 && !card?.id.startsWith('custom_');

  const pick = (c: CardData) => {
    setSelected(c.id);
    setDraft(c);
    setOpsText(JSON.stringify(c.ops, null, 2));
    setError('');
  };

  if (!card) return <p className="text-sm text-slate-400">Không có thẻ bài.</p>;
  const d = draft ?? card;

  const save = () => {
    let ops: Op[];
    try {
      ops = JSON.parse(opsText);
      if (!Array.isArray(ops)) throw new Error('ops phải là mảng');
    } catch (e) {
      setError('JSON hiệu ứng không hợp lệ: ' + (e as Error).message);
      return;
    }
    setError('');
    updateCard(d.id, {
      name: d.name,
      cost: Number(d.cost),
      desc: d.desc,
      enabled: d.enabled !== false,
      ops,
      tags: d.tags,
      targeting: d.targeting,
    });
    flash(`Đã lưu ${d.name}.`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <div className="space-y-2">
        <select className="input !py-2 text-xs" value={charFilter} onChange={(e) => setCharFilter(e.target.value)}>
          <option value="all">Tất cả nhân vật</option>
          {data.characters.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
          {cards.map((c) => (
            <button
              key={c.id}
              onClick={() => pick(c)}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg border p-2 text-left text-xs transition',
                c.id === card.id ? 'border-aurum-400/60 bg-aurum-500/[0.07]' : 'border-white/10 bg-white/[0.02] hover:border-white/20',
              )}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-aurum-500/20 font-display text-[11px] font-bold text-aurum-300">{c.cost}</span>
              <span className="min-w-0 flex-1 truncate text-slate-200">{c.name}</span>
              {c.enabled === false && <span className="text-[9px] text-rose-300">tắt</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="panel space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">{card.name}</h2>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <input type="checkbox" checked={card.enabled !== false} onChange={(e) => updateCard(card.id, { enabled: e.target.checked })} />
              Bật thẻ
            </label>
            {card.id.startsWith('custom_') && (
              <button className="btn-danger !py-1.5 text-[11px]" onClick={() => { if (confirm('Xóa thẻ này?')) { deleteCard(card.id); setSelected(''); flash('Đã xóa thẻ.'); } }}>Xóa</button>
            )}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label">Tên thẻ</label><input className="input" value={d.name} onChange={(e) => setDraft({ ...d, name: e.target.value })} /></div>
          <div><label className="label">Chi phí SP (0–6)</label><input type="number" min={0} max={6} className="input" value={d.cost} onChange={(e) => setDraft({ ...d, cost: Number(e.target.value) })} /></div>
          <div>
            <label className="label">Mục tiêu</label>
            <select className="input" value={d.targeting} onChange={(e) => setDraft({ ...d, targeting: e.target.value as TargetKind })}>
              {TARGETS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div><label className="label">Mô tả hiệu ứng</label><textarea className="input min-h-[70px]" value={d.desc} onChange={(e) => setDraft({ ...d, desc: e.target.value })} /></div>
        <div>
          <label className="label">Loại thẻ</label>
          <div className="flex flex-wrap gap-2">
            {ALL_TAGS.map((t) => (
              <label key={t} className={cn('chip cursor-pointer', d.tags.includes(t) && 'border-aurum-400/50 text-aurum-300')}>
                <input
                  type="checkbox"
                  className="mr-1"
                  checked={d.tags.includes(t)}
                  onChange={(e) => setDraft({ ...d, tags: e.target.checked ? [...d.tags, t] : d.tags.filter((x) => x !== t) })}
                />
                {t}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Hiệu ứng (JSON ops)</label>
          <textarea className="input min-h-[220px] font-mono text-[11px]" value={opsText} onChange={(e) => setOpsText(e.target.value)} spellCheck={false} />
          {error && <p className="mt-1 text-[11px] text-rose-300">{error}</p>}
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            Op khả dụng: damage, heal, shield, buffAtk, buffMaxHp, selfHpLoss, sp, nextTurnSp, humor, spendHumor, spendAllHumorToAtk,
            grace, milktea, milkteaLink, summonLong, slash, attackWith, shareLowCard, negateStance, quickStance, draw, revive, destroy,
            cleanse, fullHealAll, doubleMilktea, regenTeam, spTrickle. Target: self, chosen, allAlliesAlive, allEnemiesAlive, randomEnemy,
            milkteaAlly, allyOther, mainSelf, deadAlly. Amount: {'{"k":"num","v":3}'} | shieldSelf | shieldSelfHalfUp | atkSelf | halfAtkSelf.
          </p>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-600">charId: {card.charId} · cardId: {card.id}{isBase ? '' : ' · custom'}</span>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => { setDraft(card); setOpsText(JSON.stringify(card.ops, null, 2)); setError(''); }}>Hoàn tác</button>
            <button className="btn-gold" onClick={save}>Lưu thẻ</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RulesAdmin({ data, flash }: { data: ReturnType<typeof useGameData>; flash: (s: string) => void }) {
  const updateRules = useDataStore((s) => s.updateRules);
  const r = data.rules;
  const set = (patch: Partial<RulesConfig>) => {
    updateRules(patch);
    flash('Đã lưu luật chơi.');
  };

  return (
    <div className="panel space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumField label="HP người chơi" value={r.playerHp} onChange={(v) => set({ playerHp: v })} hint="Mặc định 30" />
        <NumField label="Giới hạn SP cơ bản" value={r.spCap} onChange={(v) => set({ spCap: v })} hint="Diễm Hoa nâng lên 10" />
        <NumField label="HP Trà Yên" value={r.marchHp} onChange={(v) => set({ marchHp: v })} hint="Đang chờ xác nhận" />
        {r.spCurve.map((v, i) => (
          <NumField
            key={i}
            label={i < 4 ? `SP lượt ${i + 1}` : 'SP từ lượt 5'}
            value={v}
            hint={i === 0 ? 'Mặc định 2/3/4/5/6' : undefined}
            onChange={(next) => {
              const curve = [...r.spCurve] as [number, number, number, number, number];
              curve[i] = next;
              set({ spCurve: curve });
            }}
          />
        ))}
        <NumField label="Rút đầu trận" value={r.handDrawStart} onChange={(v) => set({ handDrawStart: v })} />
        <NumField label="Rút mỗi lượt" value={r.drawPerTurn} onChange={(v) => set({ drawPerTurn: v })} />
        <NumField label="Chi phí thay nhân vật" value={r.swapCost} onChange={(v) => set({ swapCost: v })} />
        <NumField label="Deck tối đa" value={r.deckMax} onChange={(v) => set({ deckMax: v })} hint="Mặc định 40" />
        <NumField label="Bản sao mỗi lá" value={r.copyMax} onChange={(v) => set({ copyMax: v })} hint="Mặc định 3" />
        <NumField label="Nâng cấp lượt 1" value={r.upgradeTurns[0]} onChange={(v) => set({ upgradeTurns: [v, r.upgradeTurns[1]] })} />
        <NumField label="Nâng cấp lượt 2" value={r.upgradeTurns[1]} onChange={(v) => set({ upgradeTurns: [r.upgradeTurns[0], v] })} />
        <NumField label="Nâng cấp +HP" value={r.upgradeHp} onChange={(v) => set({ upgradeHp: v })} />
        <NumField label="Nâng cấp +ATK" value={r.upgradeAtk} onChange={(v) => set({ upgradeAtk: v })} />
        <NumField label="Hồi sinh hiệp 1–2" value={r.reviveTurns.upTo2} onChange={(v) => set({ reviveTurns: { ...r.reviveTurns, upTo2: v } })} />
        <NumField label="Hồi sinh hiệp 3–4" value={r.reviveTurns.upTo4} onChange={(v) => set({ reviveTurns: { ...r.reviveTurns, upTo4: v } })} />
        <NumField label="Hồi sinh hiệp 5–6" value={r.reviveTurns.upTo6} onChange={(v) => set({ reviveTurns: { ...r.reviveTurns, upTo6: v } })} />
        <NumField label="Hồi sinh hiệp 7+" value={r.reviveTurns.else} onChange={(v) => set({ reviveTurns: { ...r.reviveTurns, else: v } })} />
      </div>
      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-slate-300">
        <input type="checkbox" checked={r.overkillToPlayer} onChange={(e) => set({ overkillToPlayer: e.target.checked })} />
        Sát thương vượt quá HP nhân vật trừ vào HP người chơi
        <span className="ml-auto rounded bg-fuchsia-400/15 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-fuchsia-300">Chờ xác nhận</span>
      </label>
      <p className="text-[10px] leading-relaxed text-slate-500">
        Thay đổi áp dụng cho trận mới. Các trận đang diễn ra giữ nguyên snapshot luật tại thời điểm bắt đầu.
      </p>
    </div>
  );
}

function NumField({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type="number"
        className="input"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={0}
      />
      {hint && <p className="mt-0.5 text-[9px] text-slate-500">{hint}</p>}
    </div>
  );
}

function AddAdmin({ data, flash }: { data: ReturnType<typeof useGameData>; flash: (s: string) => void }) {
  const addCharacter = useDataStore((s) => s.addCharacter);
  const addCard = useDataStore((s) => s.addCard);
  const [charForm, setCharForm] = useState({
    id: '',
    name: '',
    title: 'Linh hồn mới',
    roleText: 'Custom',
    baseHp: 10,
    baseAtk: 2,
    skillName: 'Kỹ năng mới',
    skillText: 'Mô tả kỹ năng.',
    color: '#9a7bff',
    accent: '#5f3fe0',
    art: '',
  });
  const [cardForm, setCardForm] = useState({
    charId: data.characters[0]?.id ?? 'danheng',
    name: 'Thẻ mới',
    cost: 1,
    desc: 'Mô tả hiệu ứng.',
    targeting: 'enemy' as TargetKind,
    tags: ['attack'] as CardTag[],
    ops: JSON.stringify(OPS_TEMPLATE, null, 2),
  });
  const [error, setError] = useState('');

  const submitChar = () => {
    const id = charForm.id.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!id || !charForm.name.trim()) return setError('Cần ID và tên nhân vật.');
    if (data.characters.some((c) => c.id === id)) return setError('ID nhân vật đã tồn tại.');
    addCharacter({
      ...charForm,
      id,
      baseHp: Number(charForm.baseHp),
      baseAtk: Number(charForm.baseAtk),
      passives: [],
      flavor: 'Nhân vật được tạo trong Admin Panel.',
    });
    setError('');
    flash('Đã thêm nhân vật. Hãy tạo thẻ bài cho nhân vật này.');
    setCardForm((f) => ({ ...f, charId: id }));
    setCharForm((f) => ({ ...f, id: '', name: '' }));
  };

  const submitCard = () => {
    let ops: Op[];
    try {
      ops = JSON.parse(cardForm.ops);
      if (!Array.isArray(ops)) throw new Error('ops phải là mảng');
    } catch (e) {
      setError('JSON hiệu ứng không hợp lệ: ' + (e as Error).message);
      return;
    }
    const id = `custom_${cardForm.charId}_${Date.now().toString(36)}`;
    addCard({
      id,
      charId: cardForm.charId,
      name: cardForm.name,
      cost: Number(cardForm.cost),
      desc: cardForm.desc,
      targeting: cardForm.targeting,
      tags: cardForm.tags,
      ops,
    });
    setError('');
    flash('Đã thêm thẻ bài.');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel space-y-3 p-5">
        <h2 className="font-display text-lg font-bold text-white">Thêm nhân vật</h2>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">ID (slug)</label><input className="input" value={charForm.id} onChange={(e) => setCharForm({ ...charForm, id: e.target.value })} placeholder="my_hero" /></div>
          <div><label className="label">Tên</label><input className="input" value={charForm.name} onChange={(e) => setCharForm({ ...charForm, name: e.target.value })} /></div>
          <div><label className="label">HP</label><input type="number" className="input" value={charForm.baseHp} onChange={(e) => setCharForm({ ...charForm, baseHp: Number(e.target.value) })} /></div>
          <div><label className="label">ATK</label><input type="number" className="input" value={charForm.baseAtk} onChange={(e) => setCharForm({ ...charForm, baseAtk: Number(e.target.value) })} /></div>
          <div><label className="label">Màu chính</label><input type="color" className="input !p-1" value={charForm.color} onChange={(e) => setCharForm({ ...charForm, color: e.target.value })} /></div>
          <div><label className="label">Ảnh URL</label><input className="input" value={charForm.art} onChange={(e) => setCharForm({ ...charForm, art: e.target.value })} placeholder="/art/..." /></div>
        </div>
        <div><label className="label">Skill</label><input className="input" value={charForm.skillName} onChange={(e) => setCharForm({ ...charForm, skillName: e.target.value })} /></div>
        <div><label className="label">Mô tả skill</label><textarea className="input min-h-[60px]" value={charForm.skillText} onChange={(e) => setCharForm({ ...charForm, skillText: e.target.value })} /></div>
        <button className="btn-primary w-full" onClick={submitChar}>Thêm nhân vật</button>
        <p className="text-[10px] leading-relaxed text-slate-500">Nhân vật mới chưa có nội tại và thẻ bài. Dùng tab Nhân vật để chỉnh nội tại JSON, tab Thẻ bài/Thêm thẻ để bổ sung đủ 10 thẻ.</p>
      </div>

      <div className="panel space-y-3 p-5">
        <h2 className="font-display text-lg font-bold text-white">Thêm thẻ bài</h2>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Nhân vật sở hữu</label>
            <select className="input" value={cardForm.charId} onChange={(e) => setCardForm({ ...cardForm, charId: e.target.value })}>
              {data.characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><label className="label">Tên thẻ</label><input className="input" value={cardForm.name} onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })} /></div>
          <div><label className="label">Chi phí SP</label><input type="number" min={0} max={6} className="input" value={cardForm.cost} onChange={(e) => setCardForm({ ...cardForm, cost: Number(e.target.value) })} /></div>
          <div>
            <label className="label">Mục tiêu</label>
            <select className="input" value={cardForm.targeting} onChange={(e) => setCardForm({ ...cardForm, targeting: e.target.value as TargetKind })}>
              {TARGETS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div><label className="label">Mô tả</label><textarea className="input min-h-[60px]" value={cardForm.desc} onChange={(e) => setCardForm({ ...cardForm, desc: e.target.value })} /></div>
        <div className="flex flex-wrap gap-2">
          {ALL_TAGS.map((t) => (
            <label key={t} className={cn('chip cursor-pointer', cardForm.tags.includes(t) && 'border-aurum-400/50 text-aurum-300')}>
              <input
                type="checkbox"
                className="mr-1"
                checked={cardForm.tags.includes(t)}
                onChange={(e) => setCardForm({ ...cardForm, tags: e.target.checked ? [...cardForm.tags, t] : cardForm.tags.filter((x) => x !== t) })}
              />
              {t}
            </label>
          ))}
        </div>
        <div><label className="label">Ops JSON</label><textarea className="input min-h-[140px] font-mono text-[11px]" value={cardForm.ops} onChange={(e) => setCardForm({ ...cardForm, ops: e.target.value })} spellCheck={false} /></div>
        <button className="btn-primary w-full" onClick={submitCard}>Thêm thẻ</button>
        {error && <p className="text-[11px] text-rose-300">{error}</p>}
      </div>
    </div>
  );
}
