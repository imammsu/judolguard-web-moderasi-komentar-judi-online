/**
 * Data contoh untuk simulasi dashboard di landing page.
 * Label, status, dan alur mengikuti dashboard asli JudolGuard
 * (VideosPage, VideoDetailPage, KeywordExtractionPanel, ChatbotPanel, Sentinel Telegram).
 */

export type Zone = 'judol' | 'review' | 'bukan';

export interface DemoComment {
  id: string;
  author: string;
  date: string;
  text: string;
  zone: Zone;
  score: number;
  likes: number;
  ruleHit: boolean;
}

export interface DemoKeyword {
  keyword: string;
  type: 'situs' | 'kata_kunci';
  frequency: number;
}

export interface DemoVideo {
  id: string;
  title: string;
  shortTitle: string;
  date: string;
  commentCount: number;
  /** Rona thumbnail (HSL hue). */
  hue: number;
  totals: Record<Zone, number>;
  comments: DemoComment[];
  keywords: DemoKeyword[];
}

export const DEMO_VIDEOS: DemoVideo[] = [
  {
    id: 'v1',
    title: 'Vlog Kuliner Malam Jogja — Gudeg & Bakmi Jawa',
    shortTitle: 'Vlog Kuliner Malam Jogja',
    date: '14 Nov 2026',
    commentCount: 1240,
    hue: 24,
    totals: { judol: 42, review: 8, bukan: 1190 },
    comments: [
      { id: 'v1c1', author: '@sultan_maxwin88', date: '14 Nov 2026, 21.14', text: 'Main di 𝗚𝗔𝗖𝗢𝗥𝟳𝟳 pasti maxwin bosku, modal receh auto WD!', zone: 'judol', score: 0.998, likes: 3, ruleHit: true },
      { id: 'v1c2', author: '@rizky_pratama', date: '14 Nov 2026, 20.52', text: 'Gudegnya kelihatan legit banget, besok mau mampir ke sana!', zone: 'bukan', score: 0.012, likes: 48, ruleHit: false },
      { id: 'v1c3', author: '@agen_resmi99', date: '14 Nov 2026, 20.31', text: 'wisdomtoto bonus new member 100% daftar sekarang di link bio', zone: 'judol', score: 0.999, likes: 1, ruleHit: true },
      { id: 'v1c4', author: '@pejuang_cuan', date: '14 Nov 2026, 19.47', text: 'info link gacor ketik di google aja bang', zone: 'review', score: 0.286, likes: 0, ruleHit: true },
      { id: 'v1c5', author: '@dinda_kurnia', date: '14 Nov 2026, 19.20', text: 'Bakmi jawanya buka sampai jam berapa ya kak?', zone: 'bukan', score: 0.004, likes: 12, ruleHit: false },
      { id: 'v1c6', author: '@info_hoki_4d', date: '14 Nov 2026, 18.58', text: 'p4s4d 4d wd cepat, daftar lewat WA 0812-xxxx-7890', zone: 'judol', score: 0.99, likes: 0, ruleHit: true },
      { id: 'v1c7', author: '@chip_harian', date: '14 Nov 2026, 18.11', text: 'bonus chip gratis buat member baru, hubungi telegram kami', zone: 'review', score: 0.245, likes: 0, ruleHit: true },
      { id: 'v1c8', author: '@dimas_ari', date: '14 Nov 2026, 17.40', text: 'Banyak banget spam judol di sini, semangat bersih-bersihnya bang', zone: 'bukan', score: 0.027, likes: 31, ruleHit: false },
    ],
    keywords: [
      { keyword: 'GACOR77', type: 'situs', frequency: 24 },
      { keyword: 'wisdomtoto', type: 'situs', frequency: 18 },
      { keyword: 'p4s4d', type: 'situs', frequency: 14 },
      { keyword: 'maxwin', type: 'kata_kunci', frequency: 31 },
      { keyword: 'auto WD', type: 'kata_kunci', frequency: 12 },
      { keyword: 'bonus new member', type: 'kata_kunci', frequency: 9 },
    ],
  },
  {
    id: 'v2',
    title: 'Rakit PC Gaming 8 Jutaan Terbaik 2026',
    shortTitle: 'Rakit PC Gaming 8 Jutaan',
    date: '10 Nov 2026',
    commentCount: 980,
    hue: 228,
    totals: { judol: 29, review: 6, bukan: 945 },
    comments: [
      { id: 'v2c1', author: '@slot_receh', date: '10 Nov 2026, 22.05', text: '𝙋𝙐𝙇𝘼𝙐𝙒𝙄𝙉 lagi gacor parah, depo 10rb jadi 2jt 🔥', zone: 'judol', score: 0.997, likes: 2, ruleHit: true },
      { id: 'v2c2', author: '@dinda_kurnia', date: '10 Nov 2026, 21.40', text: 'Kak, bagian pasang PSU di menit 12 itu kabelnya yang mana ya?', zone: 'bukan', score: 0.002, likes: 19, ruleHit: false },
      { id: 'v2c3', author: '@admin_jp', date: '10 Nov 2026, 21.02', text: 'm4x w1n tiap hari di situs ini, cek profil aku', zone: 'judol', score: 0.981, likes: 0, ruleHit: true },
      { id: 'v2c4', author: '@teknisi_muda', date: '10 Nov 2026, 20.33', text: 'Thermal paste-nya pakai merk apa bang? Suhu idle bagus banget', zone: 'bukan', score: 0.006, likes: 27, ruleHit: false },
      { id: 'v2c5', author: '@cuan_kilat', date: '10 Nov 2026, 19.58', text: 'mau penghasilan tambahan? chat aku aja ya', zone: 'review', score: 0.318, likes: 0, ruleHit: false },
      { id: 'v2c6', author: '@hoki_terus', date: '10 Nov 2026, 19.16', text: 'G A C O R 7 7 link alternatif anti blokir', zone: 'judol', score: 0.994, likes: 1, ruleHit: true },
      { id: 'v2c7', author: '@gamer_hemat', date: '10 Nov 2026, 18.44', text: 'Budget 8 juta udah dapet RTX, worth it banget sih ini', zone: 'bukan', score: 0.009, likes: 64, ruleHit: false },
    ],
    keywords: [
      { keyword: 'PULAUWIN', type: 'situs', frequency: 12 },
      { keyword: 'GACOR77', type: 'situs', frequency: 9 },
      { keyword: 'maxwin', type: 'kata_kunci', frequency: 15 },
      { keyword: 'depo 10rb', type: 'kata_kunci', frequency: 7 },
      { keyword: 'link alternatif', type: 'kata_kunci', frequency: 6 },
      { keyword: 'anti blokir', type: 'kata_kunci', frequency: 5 },
    ],
  },
  {
    id: 'v3',
    title: 'Tips Edit Video Cepat di Laptop Kentang',
    shortTitle: 'Tips Edit di Laptop Kentang',
    date: '04 Nov 2026',
    commentCount: 610,
    hue: 160,
    totals: { judol: 11, review: 3, bukan: 596 },
    comments: [
      { id: 'v3c1', author: '@bandar_resmi', date: '04 Nov 2026, 23.10', text: 'jackpot terus di T0G3L88, wd berapapun dibayar', zone: 'judol', score: 0.996, likes: 0, ruleHit: true },
      { id: 'v3c2', author: '@nadia_edit', date: '04 Nov 2026, 22.31', text: 'Akhirnya bisa render tanpa nge-lag, makasih tipsnya!', zone: 'bukan', score: 0.008, likes: 22, ruleHit: false },
      { id: 'v3c3', author: '@promo_harian', date: '04 Nov 2026, 21.47', text: 'yang mau bonus harian join grup tele kami', zone: 'review', score: 0.262, likes: 0, ruleHit: true },
      { id: 'v3c4', author: '@fajar_k', date: '04 Nov 2026, 20.15', text: 'Pakai proxy file emang ngebantu banget ya bang', zone: 'bukan', score: 0.005, likes: 9, ruleHit: false },
      { id: 'v3c5', author: '@rtp_live', date: '04 Nov 2026, 19.02', text: 'RTP live hari ini 98%, main sekarang sebelum turun', zone: 'judol', score: 0.985, likes: 1, ruleHit: true },
      { id: 'v3c6', author: '@yoga_p', date: '04 Nov 2026, 18.20', text: 'Laptop RAM 8GB aman nggak buat Premiere?', zone: 'bukan', score: 0.01, likes: 15, ruleHit: false },
    ],
    keywords: [
      { keyword: 'T0G3L88', type: 'situs', frequency: 6 },
      { keyword: 'RTP live', type: 'kata_kunci', frequency: 5 },
      { keyword: 'jackpot', type: 'kata_kunci', frequency: 4 },
      { keyword: 'bonus harian', type: 'kata_kunci', frequency: 3 },
    ],
  },
];

/** Contoh teks samaran yang tetap dikenali (bagian Keunggulan). */
export const DISGUISE_SAMPLES: { original: string; readAs: string; zone: Zone; score: number }[] = [
  { original: 'Main di 𝗚𝗔𝗖𝗢𝗥𝟳𝟳 pasti maxwin', readAs: 'main di gacor77 pasti maxwin', zone: 'judol', score: 0.998 },
  { original: 'G A C O R 7 7 link alternatif', readAs: 'gacor77 link alternatif', zone: 'judol', score: 0.994 },
  { original: 'm4x w1n tiap hari, cek profil', readAs: 'max win tiap hari, cek profil', zone: 'judol', score: 0.981 },
  { original: 'info link gacor ketik di google', readAs: 'info link gacor ketik di google', zone: 'review', score: 0.286 },
  { original: 'Bakmi jawanya buka sampai jam 12?', readAs: 'bakmi jawanya buka sampai jam 12?', zone: 'bukan', score: 0.004 },
];

/** Pertanyaan cepat — sama dengan saran di ChatbotPanel asli. */
export const CHAT_SUGGESTIONS: { q: string; intro: string; rows: { label: string; value: string }[]; note: string }[] = [
  {
    q: 'Akun mana yang paling sering spam?',
    intro: 'Tiga akun dengan komentar judol terbanyak di channel Anda:',
    rows: [
      { label: '@sultan_maxwin88', value: '19 komentar · 4 video' },
      { label: '@agen_resmi99', value: '14 komentar · 3 video' },
      { label: '@info_hoki_4d', value: '11 komentar · 2 video' },
    ],
    note: 'Akun-akun ini bisa Anda tinjau lalu sembunyikan dari channel lewat YouTube Studio.',
  },
  {
    q: 'Berapa jumlah komentar judol?',
    intro: 'Dari 2.830 komentar yang sudah discan di 3 video:',
    rows: [
      { label: 'Judol', value: '82 komentar (2,9%)' },
      { label: 'Perlu review', value: '17 komentar (0,6%)' },
      { label: 'Bukan judol', value: '2.731 komentar' },
    ],
    note: 'Video “Vlog Kuliner Malam Jogja” menyumbang komentar judol terbanyak.',
  },
  {
    q: 'Keyword apa yang paling sering muncul?',
    intro: 'Nama situs dan kata promosi yang paling sering dipakai spammer:',
    rows: [
      { label: 'GACOR77', value: 'Situs · 33 komentar' },
      { label: 'maxwin', value: 'Kata kunci · 46 komentar' },
      { label: 'wisdomtoto', value: 'Situs · 18 komentar' },
    ],
    note: 'Salin daftar ini ke Blocked words di YouTube Studio.',
  },
  {
    q: 'Jam berapa komentar judol paling banyak?',
    intro: 'Pola waktu masuknya komentar judol (WIB):',
    rows: [
      { label: '21.00 – 23.59', value: '46% komentar judol' },
      { label: '00.00 – 03.00', value: '31% komentar judol' },
      { label: '12.00 – 14.00', value: '12% komentar judol' },
    ],
    note: 'Serangan paling ramai terjadi malam hari setelah video tayang.',
  },
];

export const fmtNum = (value: number) => new Intl.NumberFormat('id-ID').format(value);
/** Sama dengan format skor di tabel komentar dashboard asli. */
export const fmtScore = (score: number) => `${(score * 100).toFixed(1)}%`;
