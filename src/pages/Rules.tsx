import { Link } from 'react-router-dom';
import { useGameData } from '../lib/hooks';
import { PENDING_RULES } from '../data/rules';
import { SectionTitle } from '../components/ui';

const SECTIONS = [
  { id: 'muc-tieu', title: 'Mục tiêu & kết thúc' },
  { id: 'doi-hinh', title: 'Đội hình' },
  { id: 'luot-sp', title: 'Lượt & SP' },
  { id: 'bo-bai', title: 'Bộ bài' },
  { id: 'tan-cong', title: 'Tấn công' },
  { id: 'hoi-sinh', title: 'Hồi sinh' },
  { id: 'nang-cap', title: 'Nâng cấp' },
  { id: 'thay-nhan-vat', title: 'Thay nhân vật' },
  { id: 'hieu-ung', title: 'Hiệu ứng & trạng thái' },
  { id: 'cho-xac-nhan', title: 'Luật chờ xác nhận' },
];

function RuleCard({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel scroll-mt-24 p-5">
      <h2 className="font-display text-lg font-bold text-white">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-400">{children}</div>
    </section>
  );
}

export function Rules() {
  const data = useGameData();
  const r = data.rules;

  return (
    <div className="space-y-6 pb-10">
      <SectionTitle
        eyebrow="Luật chơi"
        title="Sổ tay đấu trường"
        desc="Toàn bộ luật đang được Effect Engine thực thi trong bản MVP. Các điểm chưa được chốt trong đề bài được đánh dấu rõ."
        right={<Link to="/modes" className="btn-gold">⚔ Vào trận</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="hidden lg:block">
          <div className="panel sticky top-24 p-3">
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Mục lục</p>
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="block rounded-lg px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-white/[0.05] hover:text-white">
                {s.title}
              </a>
            ))}
          </div>
        </nav>

        <div className="space-y-4">
          <RuleCard id="muc-tieu" title="Mục tiêu & kết thúc">
            <p>Mỗi người chơi có <b className="text-white">{r.playerHp} HP người chơi</b> và 4 nhân vật. Trận đấu kết thúc khi:</p>
            <ul className="list-inside list-disc space-y-1">
              <li>Toàn bộ 4 nhân vật của một bên bị hạ gục, hoặc</li>
              <li>HP người chơi của một bên về 0.</li>
            </ul>
            <p className="text-xs text-slate-500">Sát thương vượt quá HP còn lại của nhân vật được trừ vào HP người chơi (luật tạm thời — xem mục “Luật chờ xác nhận”).</p>
          </RuleCard>

          <RuleCard id="doi-hinh" title="Đội hình">
            <p>Mỗi đội gồm 1 <b className="text-white">nhân vật Chính</b>, 2 <b className="text-white">hỗ trợ</b> và 1 <b className="text-white">dự bị</b>. Mỗi nhân vật có HP, ATK, skill và bộ bài riêng 10 thẻ; Deck Builder giới hạn <b className="text-white">{r.deckMax} lá</b> cho cả đội và <b className="text-white">{r.copyMax} bản/lá</b>.</p>
            <ul className="list-inside list-disc space-y-1">
              <li>Nhân vật chính hưởng skill đặc biệt (nội tại chính).</li>
              <li>Hỗ trợ vẫn dùng bài và nội tại riêng, nhưng không hưởng skill chính.</li>
              <li>Dự bị không thể bị chọn làm mục tiêu và không dùng bài cho tới khi được thay vào sân.</li>
              <li>Nhân vật có HP ≤ 0 bị hạ gục và bắt đầu đếm hồi sinh.</li>
            </ul>
          </RuleCard>

          <RuleCard id="luot-sp" title="Lượt & SP (Skill Points)">
            <ul className="list-inside list-disc space-y-1">
              <li>
                Mỗi người chơi bắt đầu lượt của mình với SP cơ bản theo lượt: <b className="text-white">{r.spCurve.join(' → ')}</b>
                {' '}(lượt 1→5; từ lượt 6 dùng mức cuối).
              </li>
              <li>SP thừa bị <b className="text-white">xóa khi kết thúc lượt</b>; không cộng dồn sang lượt sau và không bao giờ âm.</li>
              <li>Giới hạn cơ bản <b className="text-white">{r.spCap} SP</b>. Diễm Hoa nâng giới hạn lên <b className="text-white">10</b> khi có mặt trên sân, đồng thời hồi thêm 1 SP mỗi lượt (2 SP từ lượt 5).</li>
              <li>SP do hiệu ứng tạo ra (bài, nội tại, next-turn) tuân thủ giới hạn hiện tại và cũng bị xóa nếu còn thừa.</li>
              <li>Thẻ tiêu hao 0–6 SP. Thay nhân vật Chính tốn <b className="text-white">{r.swapCost} SP</b>. Không thể dùng bài khi không đủ SP.</li>
              <li>Mỗi lượt chỉ được thực hiện <b className="text-white">một lần tấn công</b>.</li>
            </ul>
          </RuleCard>

          <RuleCard id="bo-bai" title="Bộ bài">
            <ul className="list-inside list-disc space-y-1">
              <li>Deck Builder giới hạn <b className="text-white">{r.deckMax} lá</b> cho cả 4 nhân vật và <b className="text-white">{r.copyMax} bản</b> cho mỗi Card ID; phải có ít nhất 1 lá.</li>
              <li>Khi vào trận, chỉ 3 nhân vật trên sân được xáo vào Deck. Bài của dự bị chờ sẵn (sideboard) và chỉ được thêm khi thay nhân vật.</li>
              <li>Trận mới bị chặn nếu Deck vượt giới hạn, có lá không tồn tại, bị vô hiệu hóa hoặc thuộc nhân vật không có trong đội.</li>
              <li>Rút ngẫu nhiên <b className="text-white">{r.handDrawStart} lá</b> khi bắt đầu; mỗi lượt (kể cả lượt đầu) rút thêm <b className="text-white">{r.drawPerTurn} lá</b>.</li>
              <li>Không giới hạn số lá trên tay. Bài đã sử dụng đi vào <b className="text-white">Mộ (Graveyard)</b>.</li>
            </ul>
          </RuleCard>

          <RuleCard id="tan-cong" title="Tấn công">
            <ol className="list-inside list-decimal space-y-1">
              <li>Người tấn công chọn một nhân vật của mình còn sống trên sân.</li>
              <li>Người phòng thủ chọn một nhân vật chính hoặc hỗ trợ còn sống (không chọn dự bị).</li>
              <li>Hai nhân vật <b className="text-white">đồng thời</b> gây sát thương bằng ATK của mình.</li>
              <li>Khiên hấp thụ sát thương trước khi trừ HP. HP ≤ 0 → hạ gục.</li>
            </ol>
            <p className="text-xs text-slate-500">Đòn đánh thường không bị vô hiệu hóa bởi Negate; Negate chỉ chặn lá bài mang tag Tấn công.</p>
          </RuleCard>

          <RuleCard id="hoi-sinh" title="Hồi sinh">
            <p>Thời gian hồi sinh phụ thuộc hiệp lúc bị hạ gục, đếm theo lượt của chủ sở hữu:</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { k: 'Hiệp 1–2', v: r.reviveTurns.upTo2 },
                { k: 'Hiệp 3–4', v: r.reviveTurns.upTo4 },
                { k: 'Hiệp 5–6', v: r.reviveTurns.upTo6 },
                { k: 'Hiệp 7+', v: r.reviveTurns.else },
              ].map((x) => (
                <div key={x.k} className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">{x.k}</p>
                  <p className="font-display text-lg font-bold text-soul-300">{x.v} lượt</p>
                </div>
              ))}
            </div>
            <p>Khi hồi sinh: HP/ATK về cơ bản + nâng cấp vĩnh viễn, xóa buff/debuff tạm thời và khiên.</p>
          </RuleCard>

          <RuleCard id="nang-cap" title="Nâng cấp">
            <ul className="list-inside list-disc space-y-1">
              <li>Nhận 1 điểm nâng cấp ở lượt <b className="text-white">{r.upgradeTurns[0]}</b> và lượt <b className="text-white">{r.upgradeTurns[1]}</b>.</li>
              <li>Chọn một nhân vật còn sống trên sân và <b className="text-white">chưa từng được nâng cấp</b>: +{r.upgradeHp} HP, +{r.upgradeAtk} ATK vĩnh viễn.</li>
              <li>Mở khóa vĩnh viễn <b className="text-white">trạng thái Nhân vật chính</b> và skill chính của nhân vật đó; vị trí hiện tại không đổi.</li>
              <li>Mỗi nhân vật chỉ nhận nâng cấp này một lần. Hai điểm ở lượt {r.upgradeTurns[0]} và {r.upgradeTurns[1]} có thể dùng cho hai nhân vật khác nhau.</li>
              <li>Chỉ số, trạng thái Chính và skill đã mở khóa được giữ khi gục, hồi sinh, xuống Dự bị và trở lại sân.</li>
            </ul>
          </RuleCard>

          <RuleCard id="thay-nhan-vat" title="Thay nhân vật Chính">
            <p>Chỉ được thay <b className="text-white">nhân vật Chính hiện tại</b> bằng nhân vật dự bị, chi phí <b className="text-white">{r.swapCost} SP</b>. Dự bị vào vị trí Chính, nhân vật cũ xuống Dự bị.</p>
            <ol className="list-inside list-decimal space-y-1">
              <li>Thu hồi toàn bộ bài trên tay (đưa trở lại Deck).</li>
              <li>Loại các lá chưa dùng của nhân vật bị thay khỏi Deck; bài đã dùng giữ nguyên trong Mộ.</li>
              <li>Đưa các bản đã cấu hình của nhân vật dự bị vào Deck và xáo trộn.</li>
              <li>Rút lại đúng số lá đã thu hồi.</li>
            </ol>
            <p>Nhân vật cũ giữ nguyên chỉ số vĩnh viễn, trạng thái Nhân vật chính, skill đã mở khóa, nâng cấp và trạng thái hồi sinh. Nhân vật dự bị vào Chính kích hoạt skill theo vị trí nhưng không tự nhận +{r.upgradeHp}/+{r.upgradeAtk}.</p>
            <p className="text-xs text-slate-500">Nếu tổng Deck sau khi thay vượt {r.deckMax} lá hoặc {r.copyMax} bản/lá, hệ thống báo lỗi rõ ràng và không thực hiện thay. Khi toàn bộ nhân vật trên sân đã gục, dự bị được tung vào sân miễn phí vào đầu lượt kế tiếp.</p>
          </RuleCard>

          <RuleCard id="hieu-ung" title="Hiệu ứng & trạng thái">
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ['Khiên ◈', 'Hấp thụ sát thương trước HP. Một số hiệu ứng kích hoạt khi khiên bị phá.'],
                ['Hài hước 🎭', 'Tài nguyên của Diễm Hoa. Dùng cho Negate, hồi SP và buff ATK.'],
                ['Ân điển ✦', 'Tài nguyên của Seraphine. Tích 1 mỗi lần hồi máu thành công, tối đa 10.'],
                ['Milktea 🧋', 'Tài nguyên của Trà Yên. Đạt 7 (hoặc 4 sau khi giảm ngưỡng) → kích hoạt Chém.'],
                ['Trà sữa', 'Đồng minh được Trà Yên chọn: +½ ATK/HP của Trà Yên, mỗi hành động hợp lệ +1 Milktea.'],
                ['Negate ⊘', 'Vô hiệu lá bài Tấn công của đối phương, tiêu hao 5 Hài hước.'],
                ['Quick ⚡', 'Phản đòn khi đối phương sử dụng lá Buff.'],
                ['Retain ↻', 'Lá bài được giữ lại trên tay sau khi sử dụng.'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                  <p className="text-xs font-semibold text-slate-200">{k}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Thứ tự xử lý đầu lượt: SP → hồi sinh → hiệu ứng hồi máu theo lượt → nội tại → rút bài → nâng cấp. Hiệu ứng lá bài xử lý tuần tự từ trên xuống, dừng ngay khi trận đấu kết thúc.
            </p>
          </RuleCard>

          <RuleCard id="cho-xac-nhan" title="Luật chờ xác nhận">
            <p className="text-xs">Các thông số dưới đây có thể chỉnh trong <Link to="/admin" className="font-semibold text-aurum-300 underline">Quản trị</Link>. Chúng không tự thay đổi luật đã được xác định.</p>
            <div className="space-y-2">
              {PENDING_RULES.map((p) => (
                <div key={p.key} className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/[0.06] p-3">
                  <p className="flex items-center gap-2 text-xs font-semibold text-fuchsia-200">
                    <span className="rounded bg-fuchsia-400/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider">Chờ xác nhận</span>
                    {p.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{p.note}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">HP người chơi</p><p className="font-bold text-slate-200">{r.playerHp}</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">HP Trà Yên</p><p className="font-bold text-slate-200">{r.marchHp}</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">Giới hạn SP cơ bản</p><p className="font-bold text-slate-200">{r.spCap}</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">Nâng cấp lượt</p><p className="font-bold text-slate-200">{r.upgradeTurns.join(' & ')}</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">Chi phí thay nhân vật</p><p className="font-bold text-slate-200">{r.swapCost} SP</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">Giới hạn Deck / bản sao</p><p className="font-bold text-slate-200">{r.deckMax} / {r.copyMax}</p></div>
              <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2"><p className="text-slate-500">Sát thương dư → HP người chơi</p><p className="font-bold text-slate-200">{r.overkillToPlayer ? 'Bật' : 'Tắt'}</p></div>
            </div>
          </RuleCard>
        </div>
      </div>
    </div>
  );
}
