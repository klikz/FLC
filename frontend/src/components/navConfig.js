/**
 * Navbar bo'limlari. columns — panel ustunlari (sarlavha ixtiyoriy).
 * match — bo'lim faol hisoblanadigan yo'l prefikslari.
 * badge: 'alerts' — zayavka alertlari soni ko'rsatiladi.
 */
export const NAV_SECTIONS = [
  {
    key: 'zayavka',
    label: 'Tender buyurtmalari',
    icon: '📋',
    match: ['/zayavka'],
    badge: 'alerts',
    columns: [
      {
        items: [
          { to: '/zayavka/yaratish', label: 'Yaratish', icon: '＋', hint: 'Yangi zayavka' },
          { to: '/zayavka/royhat', label: "Ro'yxat", icon: '📋', hint: 'Faol zayavkalar' },
          { to: '/zayavka/alerts', label: 'Alertlar', icon: '⏰', hint: 'Kechikish va muammolar', badge: 'alerts' },
        ],
      },
    ],
  },
  {
    key: 'tracking',
    label: 'Yuklash',
    icon: '🚚',
    match: ['/tracking'],
    columns: [
      {
        items: [
          { to: '/tracking/yaratish', label: 'Yuk ortish', icon: '＋', hint: 'Yangi tracking' },
          { to: '/tracking/royhat', label: "Yuklar ro'yxati", icon: '🛰', hint: "Yo'ldagi mashinalar" },
        ],
      },
    ],
  },
  {
    key: 'ombor',
    label: 'Ombor',
    icon: '🏬',
    match: ['/ombor'],
    columns: [
      {
        title: 'Tashqi ombor',
        items: [
          { to: '/ombor/kirim-yaratish', label: 'Kirim', icon: '📥' },
          { to: '/ombor/chiqim-ichki', label: 'Ichki omborga yuklash', icon: '🔁' },
          { to: '/ombor/balans', label: 'Balans', icon: '📦' },
          { to: '/ombor/muammolar', label: 'Muammolar', icon: '⚠' },
        ],
      },
      {
        title: 'Tranzit',
        items: [{ to: '/ombor/xitoy-tranzit', label: 'Xitoy-tranzit', icon: '🛣', hint: "Yo'ldagi transferlar" }],
      },
      {
        title: 'Ichki ombor',
        items: [
          { to: '/ombor/ichki/kirim', label: 'Kirim', icon: '📥' },
          { to: '/ombor/ichki/chiqim', label: 'Chiqim', icon: '📤' },
          { to: '/ombor/ichki/balans', label: 'Balans', icon: '📦' },
          { to: '/ombor/ichki/muammolar', label: 'Muammolar', icon: '⚠' },
        ],
      },
    ],
  },
  {
    key: 'moliya',
    label: 'Moliya',
    icon: '💵',
    match: ['/moliya'],
    columns: [
      {
        items: [
          { to: '/moliya/kirim', label: 'Buyurtmachi mijozlar (Kirim)', icon: '⬇', hint: 'Mijoz to‘lovlari' },
          { to: '/moliya/chiqim', label: 'Kontragentlar (Chiqim)', icon: '⬆', hint: 'Agentlarga to‘lov' },
          { to: '/moliya/ombor', label: 'Ombor', icon: '🏬', hint: 'Ombor xarajatlari' },
        ],
      },
    ],
  },
  {
    key: 'hisobot',
    label: 'Hisobot',
    icon: '📊',
    match: ['/hisobot'],
    columns: [
      {
        items: [
          { to: '/hisobot/agentlar', label: 'Balans', icon: '📒', hint: 'Ledger va qoldiq' },
          { to: '/hisobot/furalar', label: 'Furalar', icon: '⭐', hint: 'Tashishlar va haydovchi bahosi' },
          { to: '/hisobot/zayavkalar', label: 'Tenderlarga asosan balans', icon: '📑', hint: 'Tender va chiqimlar' },
        ],
      },
    ],
  },
  {
    key: 'gps',
    label: 'GPS qurilmalar',
    icon: '📍',
    match: ['/gps'],
    align: 'right',
    columns: [
      {
        items: [{ to: '/gps/test', label: 'GPS qurilmalar', icon: '🛰', hint: "Oxirgi holat, USB va eco sozlash" }],
      },
    ],
  },
  {
    key: 'tools',
    label: 'Sozlamalar',
    icon: '⚙',
    match: ['/tools'],
    align: 'right',
    columns: [
      {
        title: "Ma'lumotnomalar",
        items: [
          { to: '/tools/yur-turlari', label: 'Yuk turlari' },
          { to: '/tools/olchov-birliklari', label: "O'lchov birliklari" },
          { to: '/tools/zayavka-statuslari', label: 'Zayavka statuslari' },
          { to: '/tools/regionlar', label: 'Regionlar' },
        ],
      },
      {
        title: 'Kontragentlar',
        items: [
          { to: '/tools/yetkazib-beruvchi', label: 'Yetkazib beruvchilar' },
          { to: '/tools/qabul-qiluvchi', label: 'Qabul qiluvchilar' },
          { to: '/tools/agentlar', label: 'Agentlar' },
          { to: '/tools/tashqi-omborlar', label: 'Tashqi omborlar' },
          { to: '/tools/ichki-omborlar', label: 'Ichki omborlar' },
        ],
      },
      {
        title: 'Mashina va kurs',
        items: [
          { to: '/tools/furalar', label: 'Furalar' },
          { to: '/tools/xitoy-yuk-mashinasi', label: 'Xitoy yuk mashinasi' },
          { to: '/tools/uzb-yuk-mashinasi', label: 'Uzb yuk mashinasi' },
          { to: '/tools/usd-kurs', label: 'USD kursi' },
        ],
      },
    ],
  },
  {
    key: 'admin',
    label: 'Admin',
    icon: '🛡',
    match: ['/admin'],
    adminOnly: true,
    align: 'right',
    columns: [{ items: [{ to: '/admin/users', label: 'Foydalanuvchilar', icon: '👥', hint: 'Rollar va ruxsatlar' }] }],
  },
]

/** Joriy yo'l bo'limga tegishlimi. */
export function isSectionActive(section, pathname) {
  return section.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}
