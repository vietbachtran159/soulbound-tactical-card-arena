import type { RulesConfig } from '../engine/types';

export const DEFAULT_RULES: RulesConfig = {
  playerHp: 30,
  spCap: 8,
  spCurve: [2, 3, 4, 5, 6],
  handDrawStart: 5,
  drawPerTurn: 1,
  upgradeTurns: [3, 5],
  upgradeHp: 2,
  upgradeAtk: 2,
  swapCost: 2,
  deckMax: 40,
  copyMax: 3,
  reviveTurns: { upTo2: 2, upTo4: 3, upTo6: 4, else: 5 },
  marchHp: 9,
  overkillToPlayer: true,
  allowReserveTarget: false,
};

export const SANDBOX_RULES: RulesConfig = {
  ...DEFAULT_RULES,
  spCap: 99,
  spCurve: [10, 10, 10, 10, 10],
  upgradeTurns: [1, 2],
};

export const PENDING_RULES = [
  {
    key: 'playerHp',
    title: 'HP người chơi (30)',
    note: 'Sát thương vượt quá HP của nhân vật được tính vào HP người chơi. Đây là luật tạm thời để HP 30 có ý nghĩa — đang chờ xác nhận.',
  },
  {
    key: 'marchHp',
    title: 'HP của Trà Yên',
    note: 'Đề bài chưa xác định HP. Giá trị hiện tại lấy từ Admin Panel (mặc định 9) — đang chờ xác nhận.',
  },
  {
    key: 'revive',
    title: 'Thời gian hồi sinh',
    note: 'Tính theo lượt của chủ sở hữu, dựa trên hiệp lúc nhân vật bị hạ gục. Có thể chỉnh trong Admin Panel.',
  },
  {
    key: 'swap',
    title: 'Điều kiện thay nhân vật dự bị',
    note: 'Chỉ thay nhân vật Chính hiện tại bằng nhân vật dự bị, tiêu hao 2 SP. Dự bị vào vị trí Chính; nhân vật cũ xuống Dự bị và giữ nâng cấp, trạng thái cùng trạng thái hồi sinh. Bài trên tay được thu hồi và rút lại từ bộ bài mới.',
  },
  {
    key: 'deck',
    title: 'Deck Builder 40 lá',
    note: 'Deck Builder giới hạn 40 lá cho cả đội 4 người, tối đa 3 bản/lá. Chỉ 3 nhân vật trên sân được xáo vào Deck khi bắt đầu; bài của dự bị chờ sẵn để thêm khi thay nhân vật.',
  },
  {
    key: 'endgame',
    title: 'Điều kiện kết thúc trận',
    note: 'Thua khi toàn bộ 4 nhân vật bị hạ gục hoặc HP người chơi về 0.',
  },
  {
    key: 'order',
    title: 'Thứ tự xử lý hiệu ứng',
    note: 'Hiệu ứng của lá bài xử lý tuần tự từ trên xuống. Hiệu ứng đầu lượt: SP → hồi sinh → hồi máu theo lượt → nội tại → rút bài → nâng cấp.',
  },
];
