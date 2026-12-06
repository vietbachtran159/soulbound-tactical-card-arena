import type { CharacterData } from '../engine/types';

const num = (v: number) => ({ k: 'num' as const, v });

export const CHARACTERS: CharacterData[] = [
  {
    id: 'danheng',
    name: 'Dan Heng',
    title: 'Long Tộc Hộ Vệ',
    roleText: 'Shield · Support · AoE',
    color: '#4fd4f5',
    accent: '#1fb6de',
    baseHp: 10,
    baseAtk: 2,
    skillName: 'Khiên Long Tộc',
    skillText:
      'Tạo 2 điểm khiên. Sau mỗi 2 lượt, lượng khiên được tăng thêm 2 (tối đa 10 khiên). Khiên hấp thụ sát thương trước HP.',
    passives: [
      {
        trigger: 'battleStart',
        mainOnly: true,
        ops: [{ t: 'shield', sel: 'allAlliesAlive', amt: num(2), cap: 10 }],
      },
      {
        trigger: 'turnInterval',
        mainOnly: true,
        every: 2,
        ops: [{ t: 'shield', sel: 'mainSelf', amt: num(2), cap: 10 }],
      },
    ],
    art: '/art/danheng.png',
    flavor: 'Long mạch chảy trong huyết quản, khiên ngọc bất diệt.',
  },
  {
    id: 'hanabi',
    name: 'Hanabi',
    title: 'Nữ Hoàng Hài Kịch',
    roleText: 'SP Management · Buff · Negate',
    color: '#ff6fb5',
    accent: '#e04c96',
    baseHp: 8,
    baseAtk: 1,
    skillName: 'Sân Khấu Vô Tận',
    skillText:
      'Hồi 1 SP mỗi lượt (từ lượt 5: 2 SP). Tăng giới hạn SP tối đa từ 8 lên 10. Tích lũy Hài hước để vô hiệu hóa đòn đánh của địch.',
    spCapBonus: 10,
    passives: [
      { trigger: 'turnStart', mainOnly: true, ops: [{ t: 'sp', amt: num(1) }] },
      { trigger: 'turnStart', mainOnly: true, ifTurnAtLeast: 5, ops: [{ t: 'sp', amt: num(1) }] },
    ],
    art: '/art/hanabi.png',
    flavor: 'Mọi bi kịch đều có thể trở thành một trò đùa.',
  },
  {
    id: 'march7',
    name: 'March 7th – Hunt',
    title: 'Thợ Săn Trà Sữa',
    roleText: 'Hunt · Combo · ATK Scaling',
    color: '#ffb15c',
    accent: '#ff7a45',
    baseHp: 9,
    baseAtk: 6,
    hpPending: true,
    skillName: 'Trà Sữa Săn Bắt',
    skillText:
      'Chọn một đồng minh nhận hiệu ứng Trà sữa: tăng ATK/HP bằng nửa chỉ số của March. Mỗi hành động hợp lệ của đồng minh đó tăng 1 Milktea. Ở 7 Milktea, March kích hoạt Chém vào một nhân vật địch ngẫu nhiên. Số lần Chém được tính trong toàn trận.',
    passives: [{ trigger: 'battleStart', mainOnly: true, ops: [{ t: 'milkteaLink', sel: 'allyOther' }] }],
    art: '/art/march7.png',
    flavor: 'Một ly trà sữa, một nhát chém. Không hơn.',
  },
  {
    id: 'seraphine',
    name: 'Seraphine',
    title: 'Thánh Nữ Ân Điển',
    roleText: 'Healer · Sustain · Support',
    color: '#8ce7b0',
    accent: '#56c98a',
    baseHp: 10,
    baseAtk: 1,
    skillName: 'Ân Điển Chữa Lành',
    skillText:
      'Mỗi lượt hồi 1 HP cho toàn bộ đồng minh. Mỗi lần hồi máu thành công tích 1 Ân điển (tối đa 10). Một lần mỗi trận: tiêu hao 5 Ân điển để hồi sinh một đồng minh với 50% HP cơ bản.',
    passives: [
      { trigger: 'turnStart', mainOnly: true, ops: [{ t: 'heal', sel: 'allAlliesAlive', amt: num(1) }] },
    ],
    art: '/art/seraphine.png',
    flavor: 'Ánh sáng không xóa đi nỗi đau, nó chỉ cho ta sức mạnh để bước tiếp.',
  },
];

export const CHARACTER_IDS = CHARACTERS.map((c) => c.id);
