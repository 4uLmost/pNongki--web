import { calculateHaversineKm } from '../../lib/location.js';
import { hasValidCoordinates } from '../map/mapPins.js';

export const DEFAULT_SLIDES = [
  {
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCWrRd_gMGyStj2cI7cpmIs7eL-6im4WzOXeqBLEEH4n1KAm685BvNDWDsXzVIudE4Jobg6synRrnIYvkgIFHmlraZWxBFhJor6tbM563bGuTE4nqK7bTyAk-b0hGccMxdKxN0DgJPeR5X4ITdUxxQxEvpk_FRcMixv1G_UW6atKWXuuRd61Rrm1-dKVFQgL-hrh9fwbM-iE2QDbnVgyNOE-rX3BFy-uIb5BvrEiRfkCQfYkO0xOCDhHw',
    badge: 'MAIN WORKSPACE HUB',
    title: 'Area Indoor Khusus Nugas & Remote Work',
    desc: 'Dilengkapi stopkontak di bawah meja dan kursi ergonomis bersandaran tinggi.',
    tag: 'Foto Komunitas',
  },
  {
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDJwg--VcSsDWnbMNptfdSEWWwe0vFiktr99FNivyd4LwD8clxOvthkOcnSF8-qE80XckyVlPEQpnJq4FfFzpK0P5NXzl13uSot-WZr2Q-DRCwovBuBfEcyoTKVzbUQubvbBfb3D9SDXzVKsbDuSUMrHhXYE1ezqvWj5c5PsEkVfMjFwHhCtDQfAr35QQV1ZRB_PggcPvxcFHfQ7pXTBDpJd88NSxdwjphDv8SQ3Q15fj_lXPqrShcnQQ',
    badge: 'OUTDOOR & GARDEN',
    title: 'Area Outdoor Rimbun & Asri',
    desc: 'Suasana terbuka hijau dikelilingi tanaman rimbun sejuk, cocok buat ngobrol santai dan diskusi.',
    tag: 'Foto Komunitas',
  },
  {
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuATPT5PrSy8HPp4xkGfG_4N_6KAC2UtBwPBQuuFMHBU-YPZTw5d37rB3TrHEWKDzZMNL1CvsxNjnfjNsVjnP82VUeXmS4uBr2KnOLaD1aS7-QRDwKW4veBTJdPwRR9wMonddQ6wDxWta83Q9NrR0sNbzfJsRyUDU5Ul8bG1RsH2PGTyE6znFPmS3w1OHSVU62GTC0DmEIE1_T_K3vGMFuvuzZL73fiNVLoLuSZT8PnlLBdBMaLF6Oq87Q',
    badge: 'SPECIALTY COFFEE',
    title: 'Artisan Roastery & Espresso Bar',
    desc: 'Mesin espresso La Marzocco dengan kurasi biji arabika Ciwidey & Flores racikan barista profesional.',
    tag: 'Barista Choice',
  },
  {
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCAd2s-zfCHSqtSgh03Ygl455ESSeZQUsJ9SzF8hqYdhk2KJuZQ0LWDIpZArB1ad6Qh0OEFhswc8XP8-D08dLj0IsxOi4FoXAWP6qQHtB2qaFybsTqMuGY93MfS2lM_Cbh9etmV-jqtDXInEGtRdIo9I5TXj-7kCZ7YfterD5emUadjKtM9jz1nwNrii_1o6V87cREPllfN74bcjiwvdbVPE3b2LXc6NkkfRad4kkd338Kj1Bp7dgYdMQ',
    badge: 'PRIVATE POD',
    title: 'Focus Cubicle & Meeting Space',
    desc: 'Ruang privat kedap suara dengan panel akustik modern untuk online meeting dan diskusi kelompok terfokus.',
    tag: 'Fasilitas Khusus',
  },
];

export const MENU_ITEMS = [
  {
    id: 1,
    name: 'Espresso Solo / Doppio',
    category: 'espresso',
    tag: 'House Blend',
    tagType: 'primary',
    desc: 'Ekstraksi ganda biji kopi arabika single origin Ciwidey & Flores Bajawa',
    price: 'Rp 28.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCn--_ifsN_Pdgf_gkKY0GLnq-w3_SsdnpgUxhFAFu0BX77OJvispbpF_5DXbNZjiHVwqI1Gu7w2pdhbBCfSQSxDpSUeFVEMsIuqMmgDzMvUZDcSDggFHWmxfr1g0fZihgnGPGbuu-wMsHAFRMq30J7ib5Kgn7O_v1GqaYFCKyTBFmsMakWgYzllzg-ufp-gKjbhynMcsgksPOV4CiE3vhWT5AWy2AywOQ4gHHpg06hSfSxqHCd8Vr3oA',
  },
  {
    id: 2,
    name: 'Americano / Long Black',
    category: 'espresso',
    tag: null,
    desc: 'Espresso shot dipadukan dengan air mineral murni, segar berkarakter clean',
    price: 'Rp 32.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBvEHbbT4iboLuIgh9bHW9pK0Va9lI73Y27cTFTBbhysTh8fjQ5iL3LdEcChmycxATX4ALf4dfdZ_-eWRRnqodfFlk67FfVqYdwf8XpPRxVV102-cH8QwnkpUq1OJUg7g8x5hjD4gdgnW9CrCcnEA8O7RDNqCzAd5BMDi_eNSO6H-AI-4nfGXaBSKsvLIsRQEV2WtUNgqUH7F3iTyqwT7jB8rLtnPtb67tcqf9lLK5t0Fpj0HbpyTPgbQ',
  },
  {
    id: 3,
    name: 'Cappuccino / Flat White',
    category: 'espresso',
    tag: 'Favorit Nugas',
    tagType: 'success',
    desc: 'Keseimbangan velvety steamed fresh milk dengan microfoam lembut',
    price: 'Rp 38.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC5gI5s2psnWxdCGVNoHlJxP382jbGqZqDBHy4FlxLStRPRcqFfsUA5SHFsZSrHDb1vauhG--9S52OAt6Ul4NcxgoUARg4KryiNGPCtkyi5ttx4BOPmok0_g7lpTVtdEktFR47MI3eO77LIfAze5_KH6D_HkEztip6OXVUU4ro0c_zQZHubTteZUqt5ZhzNyknwXHmmML2aU69MaB69NxIDbo4XR4RrBBYeEqSzk1iMizQYUaP72yrJeg',
  },
  {
    id: 4,
    name: 'Iced Koffie Kekinian (Gula Aren)',
    category: 'espresso',
    tag: 'Best Seller',
    tagType: 'primary',
    desc: 'Signature espresso, susu segar creamy, dan gula aren organik murni',
    price: 'Rp 40.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDTjVCwljqSio2yAfxJXNbMnzarUVSqLOvXJdyDYED9rWxdOtgrWh5klpcs4My_zGuXT0awW3cC7VcIrBenH69sRemAwWxs2tnt5K9MiAAWIfxdSw5ijIV4703P2yraPM17JgMF2a9OnZMkJy5EbzoObwJ20FT8EvmML8JERLnT6tAv_DdmorLvazVzkIRjYB8MYuyS003Atr6_9wmY0PSkqZiNzHvCThj4VRlQggvb70omdtyZvzta0A',
  },
  {
    id: 5,
    name: 'Croissant Plain Butter',
    category: 'pastries',
    tag: 'Fresh Daily',
    tagType: 'secondary',
    desc: '100% French butter, flaky berlapis renyah dengan aroma buttery harum',
    price: 'Rp 28.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDF4w8HsLZbZucVOHTXn5e5Cv7U4ElX2bcnA4MYikG3bkQUQLwMkPv9fKFUWDWIO21Y56WjbI275I6MgoNFz6iq-N_mS1acoFlfFonN8LwG2klH8xlLblhABFV2UHV2eDO2YTBpNz-nxRbkh8Jp4UsHRdGICTxXlu2fqV4DKqUXmLUSm3rqsaJO-C7j_dv3YWqtpDRg1NcvYmrsG5b3Ern9JhG4AgQbgHRk9Hav43JD-wYhriHe1nvn5w',
  },
  {
    id: 6,
    name: 'Chicken Nanban Rice Bowl',
    category: 'meals',
    tag: 'All Day Meals',
    tagType: 'primary',
    desc: 'Ayam krispi renyah disiram saus tartar homemade dan telur mata sapi lembut',
    price: 'Rp 42.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB843fOiqgxmXSrzXegm1qQKL8vI59kmINtCkRn8uSaaDnAZkdAJ0ujKOZwg9YT_8g-N8S-GVgjSfqsvqILwgkP7T7Y3PHQqFdQSNzdXkZyCWBX6PeltZk32akfsKTtDDLiaiyezoqmy6PJILH8EvNWlRiXokime609pgHUydSsx3w7kptk0CuwvJHqdakwkTCNWZpCqKSnuRNDZgd7Cfp0EUHoV464t9xmwKbAZsi1dd0k1k3bL5iEtw',
  },
  {
    id: 7,
    name: 'Pain Au Chocolat',
    category: 'pastries',
    tag: 'Pastries',
    tagType: 'secondary',
    desc: 'Pastry renyah dengan lelehan cokelat Belgia murni berkualitas tinggi',
    price: 'Rp 32.000',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD3VMDbRJuDNlMrrHGFHv3Mx6lQ76AMkwlRLiKvLWbcY2tSZ6U5FPbT07G4rCZyRLUZ_AELvU1QPg1JGMktZiunbVE581x2jUIMDzJxuWw9E2VzCOwKJdT6WQ5fxHp1jncFtyt6pX1UXQERLKOemgX7C0zsmafa8KdczWWctEhWUmILgzx83YFyHQKRyTRLDD_u5WD2nBnuU_boDP_sblUG-ZCYrAhDNEnu-PGpm8Ln3sNzUGdsA8uDdg',
  },
];

export const MENU_BOOK_PHOTOS = [
  {
    id: 1,
    title: 'Menu Utama • Spread',
    caption: 'Buku Menu Meja Kafe',
    sub: 'Halaman Espresso & Makanan',
    image:
      'https://lh3.googleusercontent.com/aida/AEtjO1XBfhMLEgkeLc-nhtUAfAgwIYqdQUP6eCIZEKNMxH1Abx44-t8J8Bn2hKj0KLx01fH8j7HXMXmny3D14RGZziDOHO4FmYCfTwiEqa_N_P68AhkX5Xz1aebkT2za5v9PIaSu-FCsEdZyQBHOMJNCwxLZEf-bkMV5CaJXD_Y5OP7ltFXBtqTW7ko8gfODPPwz5jI_lXTwD61LohwUJDI45Mp2Dsn0tOx4JA3AoppbHT9lOGoDzPCNk3nordM',
  },
  {
    id: 2,
    title: 'Specialty & Tea',
    caption: 'Daftar Minuman & Dessert',
    sub: 'Lembar Single Sheet Ringkas',
    image:
      'https://lh3.googleusercontent.com/aida/AEtjO1VevKgBXkhIZfyk6nm6WPvZlrYd-EChuD0YXSgAPTjqRJJY0qUV10QAuI95mSIy5LMme2pI3iJ_icfaTviou8RqY_o9NoBRhFI9gEjR6RmSlL2w3qSj02nNwSX0J48yrzKfInTfqsmaVN38kyMAZCz80zSZireaPoJVV0G2nOpRb95slyQ8_sq80KQd5apDkdNheLP6FqAw0mhxWFXR7s_vaTcYYbuo9M19XEpAjMc5Wl6RIinSUJOmyEw',
  },
];

export const INITIAL_REVIEWS = [
  {
    id: 1,
    author: 'Farhan Ramadhan',
    initials: 'FR',
    bg: 'bg-surface-container-high',
    role: '3 hari lalu • Mahasiswa ITB',
    rating: 5.0,
    stars: 5,
    text: 'Colokannya ada di tiap meja dan banyak pilihan menu murah di bawah 35k. AC dingin dan playlistnya gak berisik, beneran tenang buat ngerjain tugas kalkulus. Recommended banget buat anak kampus sekitaran Coblong dan Tamansari.',
  },
  {
    id: 2,
    author: 'Nabila Putri',
    initials: 'NP',
    bg: 'bg-secondary-container',
    role: '1 minggu lalu • Pengguna Terverifikasi',
    rating: 4.8,
    stars: 5,
    text: 'Kopinya enak banget dan pastry selalu hangat disajikan. Suasana malam hari lampu warm lighting bikin mood nugas jadi betah berlama-lama sampai tutup jam 23:00.',
  },
  {
    id: 3,
    author: 'Dimas Arya',
    initials: 'DA',
    bg: 'bg-primary-container',
    role: '2 minggu lalu • Mahasiswa Unpad',
    rating: 4.9,
    stars: 5,
    text: 'Tempat favorit nugas bareng tim capstone. Barista ramah, colokan melimpah, dan AC-nya pas gak bikin masuk angin!',
  },
];

export const RATING_LABELS = [
  'Kurang Nyaman (1/5)',
  'Biasa Saja (2/5)',
  'Cukup Bagus (3/5)',
  'Sangat Nyaman (4/5)',
  'Sempurna! (5/5)',
];

export const REVIEW_VERDICT_LABELS = [
  'Buruk',
  'Kurang',
  'Cukup',
  'Bagus',
  'Luar Biasa',
];

export const VISIT_WITH_OPTIONS = [
  'Nugas Sendiri',
  'Bareng Teman',
  'Rapat Tim',
  'Pasangan',
  'Keluarga',
];

export const REVIEW_ASPECTS = [
  { key: 'facilityScore', label: 'Fasilitas' },
  { key: 'atmosphereScore', label: 'Suasana' },
  { key: 'valueScore', label: 'Menu & Harga' },
  { key: 'serviceScore', label: 'Pelayanan' },
];

export function getRatingVerdict(rating) {
  const num = Number(rating) || 0;
  if (num <= 0) return '';
  if (num >= 4.5) return 'Luar Biasa';
  if (num >= 3.5) return 'Bagus';
  if (num >= 2.5) return 'Cukup';
  if (num >= 1.5) return 'Kurang';
  return 'Buruk';
}

export const FACILITY_ICON_MAP = {
  wifi: 'wifi_tethering',
  stopkontak: 'electrical_services',
  colokan: 'electrical_services',
  kursi: 'chair',
  ergonomis: 'chair',
  ac: 'ac_unit',
  outdoor: 'yard',
  musholla: 'mosque',
  ibadah: 'mosque',
  parkir: 'local_parking',
  qris: 'qr_code_scanner',
  digital: 'payments',
  nontunai: 'payments',
  pet: 'pets',
  meeting: 'meeting_room',
  proyektor: 'tv',
  rokok: 'smoking_rooms',
  toilet: 'wc',
  food: 'restaurant',
  makanan: 'restaurant',
  minum: 'local_cafe',
  kopi: 'coffee',
};

export function getFacilityDetails(fac) {
  const str = String(fac || '').trim();
  const lower = str.toLowerCase();
  let icon = 'interests';
  for (const [key, ic] of Object.entries(FACILITY_ICON_MAP)) {
    if (lower.includes(key)) {
      icon = ic;
      break;
    }
  }
  return { label: str, icon };
}

export const TRANSIT_CORRIDORS = [
  {
    id: 'bdg-mjt-4d',
    city: 'Bandung',
    mode: 'bus',
    type: 'Metro Jabar Trans (TMP)',
    code: 'Koridor 4D (Leuwipanjang - Dago)',
    color: 'Bus Merah-Putih ber-AC',
    fare: 'Rp 4.900',
    paymentMethod: 'QRIS / Kartu E-Money',
    operatingHours: '05:00 - 21:00 WIB',
    stops: [
      { id: 'bdg-lwpanjang', name: 'Terminal Leuwipanjang', lat: -6.9462, lng: 107.5936 },
      { id: 'bdg-alun-alun', name: 'Halte Alun-Alun Bandung', lat: -6.9218, lng: 107.607 },
      { id: 'bdg-balaikota', name: 'Halte Balai Kota / Wastukencana', lat: -6.9122, lng: 107.6095 },
      { id: 'bdg-bip', name: 'Halte Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
      { id: 'bdg-itb', name: 'Halte Tamansari / ITB Ganesha', lat: -6.8925, lng: 107.6104 },
      { id: 'bdg-du', name: 'Halte Unpad Dipatiukur', lat: -6.8926, lng: 107.6174 },
      { id: 'bdg-simpang-dago', name: 'Halte Simpang Dago', lat: -6.885, lng: 107.614 },
      { id: 'bdg-term-dago', name: 'Terminal Dago', lat: -6.8725, lng: 107.6195 },
    ],
  },
  {
    id: 'bdg-mjt-2d',
    city: 'Bandung',
    mode: 'bus',
    type: 'Metro Jabar Trans (TMP)',
    code: 'Koridor 2D (Cimahi - Alun-Alun)',
    color: 'Bus Merah-Putih ber-AC',
    fare: 'Rp 4.900',
    paymentMethod: 'QRIS / Kartu E-Money',
    operatingHours: '05:00 - 21:00 WIB',
    stops: [
      { id: 'bdg-cimahi-alun', name: 'Halte Alun-Alun Cimahi', lat: -6.8732, lng: 107.5425 },
      { id: 'bdg-cimahi-cibabat', name: 'Halte Cibabat Cimahi', lat: -6.8841, lng: 107.5413 },
      { id: 'bdg-pasteur', name: 'Halte Pasteur / Dr. Djunjunan', lat: -6.8935, lng: 107.5865 },
      { id: 'bdg-bip', name: 'Halte Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
      { id: 'bdg-alun-alun', name: 'Halte Alun-Alun Bandung', lat: -6.9218, lng: 107.607 },
    ],
  },
  {
    id: 'bdg-mjt-3d',
    city: 'Bandung',
    mode: 'bus',
    type: 'Metro Jabar Trans (TMP)',
    code: 'Koridor 3D (Bojongsoang - Merdeka)',
    color: 'Bus Merah-Putih ber-AC',
    fare: 'Rp 4.900',
    paymentMethod: 'QRIS / Kartu E-Money',
    operatingHours: '05:00 - 21:00 WIB',
    stops: [
      { id: 'bdg-telkom', name: 'Halte Telkom University / Bojongsoang', lat: -6.9745, lng: 107.6322 },
      { id: 'bdg-buahbatu', name: 'Halte Simpang Buahbatu', lat: -6.9452, lng: 107.6385 },
      { id: 'bdg-laswi', name: 'Halte Laswi / Gatot Subroto', lat: -6.919, lng: 107.629 },
      { id: 'bdg-riau', name: 'Halte Riau / Citarum', lat: -6.9065, lng: 107.6185 },
      { id: 'bdg-bip', name: 'Halte Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
    ],
  },
  {
    id: 'bdg-tmb-k2',
    city: 'Bandung',
    mode: 'bus',
    type: 'Trans Metro Bandung (TMB)',
    code: 'Koridor Setiabudi - Alun-Alun',
    color: 'Bus Biru-Kuning TMB',
    fare: 'Rp 4.000',
    paymentMethod: 'QRIS / Kartu E-Money',
    operatingHours: '05:30 - 20:30 WIB',
    stops: [
      { id: 'bdg-alun-alun', name: 'Halte Alun-Alun Bandung', lat: -6.9218, lng: 107.607 },
      { id: 'bdg-bip', name: 'Halte Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
      { id: 'bdg-sukajadi', name: 'Halte Sukajadi / PVJ', lat: -6.8878, lng: 107.596 },
      { id: 'bdg-setiabudi', name: 'Halte Setiabudi Bawah', lat: -6.8765, lng: 107.5975 },
      { id: 'bdg-ledeng', name: 'Halte Terminal Ledeng', lat: -6.8575, lng: 107.5945 },
    ],
  },
  {
    id: 'bdg-angkot-02',
    city: 'Bandung',
    mode: 'angkot',
    type: 'Angkot Kota Bandung',
    code: 'Angkot 02 (Abdul Muis - Dago)',
    color: 'Hijau Garis Oranye',
    fare: 'Rp 4.000 - Rp 6.000',
    paymentMethod: 'Tunai',
    operatingHours: '05:30 - 21:30 WIB',
    stops: [
      { id: 'bdg-kalapa', name: 'Terminal Kebon Kalapa / Alun-Alun', lat: -6.9255, lng: 107.6062 },
      { id: 'bdg-braga', name: 'Jl. Braga / Asia Afrika', lat: -6.918, lng: 107.6092 },
      { id: 'bdg-bip', name: 'Jl. Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
      { id: 'bdg-riau-west', name: 'Jl. LLRE Martadinata (Riau)', lat: -6.9078, lng: 107.6152 },
      { id: 'bdg-gasibu', name: 'Simpang Gasibu / Diponegoro', lat: -6.9012, lng: 107.619 },
      { id: 'bdg-itb', name: 'Gerbang ITB Ganesha', lat: -6.8915, lng: 107.6107 },
      { id: 'bdg-simpang-dago', name: 'Simpang Dago', lat: -6.885, lng: 107.614 },
      { id: 'bdg-term-dago', name: 'Terminal Dago', lat: -6.8725, lng: 107.6195 },
    ],
  },
  {
    id: 'bdg-angkot-18',
    city: 'Bandung',
    mode: 'angkot',
    type: 'Angkot Kota Bandung',
    code: 'Angkot 18 (Dipatiukur - Riau - Laswi)',
    color: 'Cokelat Putih / Hijau',
    fare: 'Rp 4.000 - Rp 5.000',
    paymentMethod: 'Tunai',
    operatingHours: '06:00 - 21:00 WIB',
    stops: [
      { id: 'bdg-simpang-dago', name: 'Simpang Dago', lat: -6.885, lng: 107.614 },
      { id: 'bdg-du', name: 'Kampus Unpad Dipatiukur', lat: -6.8926, lng: 107.6174 },
      { id: 'bdg-gasibu', name: 'Monumen Perjuangan / Gasibu', lat: -6.9005, lng: 107.6188 },
      { id: 'bdg-progo', name: 'Jl. Progo / Cimanuk', lat: -6.905, lng: 107.6185 },
      { id: 'bdg-gandapura', name: 'Jl. Gandapura / Riau Timur', lat: -6.9115, lng: 107.6245 },
      { id: 'bdg-laswi', name: 'Jl. Laswi / Kosambi', lat: -6.9172, lng: 107.6291 },
    ],
  },
  {
    id: 'bdg-angkot-05',
    city: 'Bandung',
    mode: 'angkot',
    type: 'Angkot Kota Bandung',
    code: 'Angkot 05 / 15 (Ledeng - Sukajadi - Riau)',
    color: 'Kuning Hijau / Biru',
    fare: 'Rp 4.000 - Rp 6.000',
    paymentMethod: 'Tunai',
    operatingHours: '05:30 - 21:00 WIB',
    stops: [
      { id: 'bdg-ledeng', name: 'Terminal Ledeng', lat: -6.8575, lng: 107.5945 },
      { id: 'bdg-setiabudi', name: 'Jl. Dr. Setiabudi', lat: -6.8765, lng: 107.5975 },
      { id: 'bdg-sukajadi', name: 'Jl. Sukajadi / PVJ', lat: -6.8845, lng: 107.5955 },
      { id: 'bdg-bip', name: 'Jl. Merdeka / BIP', lat: -6.9088, lng: 107.6107 },
      { id: 'bdg-lombok', name: 'Jl. Lombok / Riau', lat: -6.9108, lng: 107.6182 },
      { id: 'bdg-laswi', name: 'Jl. Laswi', lat: -6.9172, lng: 107.6291 },
    ],
  },
  {
    id: 'bdg-angkot-08',
    city: 'Bandung',
    mode: 'angkot',
    type: 'Angkot Kota Bandung',
    code: 'Angkot Buahbatu - Bojongsoang - Braga',
    color: 'Merah Putih / Hijau',
    fare: 'Rp 5.000 - Rp 7.000',
    paymentMethod: 'Tunai',
    operatingHours: '05:30 - 21:00 WIB',
    stops: [
      { id: 'bdg-telkom', name: 'Bojongsoang / Telkom University', lat: -6.9745, lng: 107.6322 },
      { id: 'bdg-buahbatu', name: 'Simpang Buahbatu', lat: -6.9452, lng: 107.6385 },
      { id: 'bdg-laswi', name: 'Jl. Laswi / Kosambi', lat: -6.9172, lng: 107.6291 },
      { id: 'bdg-braga', name: 'Jl. Braga / Asia Afrika', lat: -6.918, lng: 107.6092 },
      { id: 'bdg-kalapa', name: 'Terminal Kebon Kalapa / Alun-Alun', lat: -6.9255, lng: 107.6062 },
    ],
  },
  {
    id: 'mlg-tj-1',
    city: 'Malang',
    mode: 'bus',
    type: 'Trans Jatim / Bus Koridor Malang',
    code: 'Koridor Pelajar (Suhat - Ijen - Alun-Alun)',
    color: 'Bus Hijau-Biru ber-AC',
    fare: 'Rp 5.000',
    paymentMethod: 'QRIS / Kartu E-Money',
    operatingHours: '05:00 - 21:00 WIB',
    stops: [
      { id: 'mlg-suhat', name: 'Halte Soekarno Hatta / Lowokwaru', lat: -7.9425, lng: 112.6182 },
      { id: 'mlg-veteran', name: 'Halte Gerbang UB / Jl. Veteran', lat: -7.9548, lng: 112.615 },
      { id: 'mlg-ijen', name: 'Halte Jl. Ijen / Klojen', lat: -7.971, lng: 112.623 },
      { id: 'mlg-alun', name: 'Halte Alun-Alun Malang', lat: -7.9826, lng: 112.6308 },
    ],
  },
  {
    id: 'mlg-angkot-gl',
    city: 'Malang',
    mode: 'angkot',
    type: 'Angkot Kota Malang',
    code: 'Angkot GL / AL (Lowokwaru - Veteran - Ijen)',
    color: 'Biru Tua Khas Malang',
    fare: 'Rp 4.000 - Rp 5.000',
    paymentMethod: 'Tunai',
    operatingHours: '05:30 - 20:30 WIB',
    stops: [
      { id: 'mlg-suhat', name: 'Simpang Suhat / Bunga Coklat', lat: -7.9425, lng: 112.6182 },
      { id: 'mlg-veteran', name: 'Bundaran UB / Jl. Veteran', lat: -7.9548, lng: 112.615 },
      { id: 'mlg-ijen', name: 'Simpang Balapan / Jl. Ijen', lat: -7.971, lng: 112.623 },
      { id: 'mlg-alun', name: 'Alun-Alun Malang', lat: -7.9826, lng: 112.6308 },
    ],
  },
];

const WALK_ONLY_THRESHOLD_KM = 0.45;
const MAX_WALK_TO_STOP_KM = 1.2;
const MAX_URBAN_TRANSIT_KM = 35;
const MAX_TRANSFER_WALK_KM = 0.35;

function formatWalkSummary(distanceKm) {
  const meters = Math.max(30, Math.round(distanceKm * 1000));
  const minutes = Math.max(1, Math.round(distanceKm * 13));
  return {
    meters,
    minutes,
    text: meters >= 1000 ? `${distanceKm.toFixed(1)} km (${minutes} mnt)` : `${meters} m (${minutes} mnt)`,
  };
}

function estimateTransitDurationText(totalWalkKm, rideKm, transferCount) {
  const walkMins = totalWalkKm * 13;
  const rideMins = (rideKm / 18) * 60;
  const overhead = 4 + transferCount * 6;
  const minTotal = Math.max(6, Math.round(walkMins + rideMins + overhead - 2));
  const maxTotal = minTotal + 6;
  return `${minTotal} - ${maxTotal} menit`;
}

function findNearestStop(stops, lat, lng) {
  let bestStop = null;
  let bestDistKm = Infinity;
  for (const stop of stops) {
    const dist = calculateHaversineKm(lat, lng, stop.lat, stop.lng);
    if (dist < bestDistKm) {
      bestDistKm = dist;
      bestStop = stop;
    }
  }
  return { stop: bestStop, distKm: bestDistKm };
}

function findBestModeRoute(mode, userLat, userLng, placeLat, placeLng, directKm) {
  const corridors = TRANSIT_CORRIDORS.filter((c) => c.mode === mode);
  if (corridors.length === 0) return null;

  let bestDirect = null;
  let bestDirectScore = Infinity;

  for (const corridor of corridors) {
    const origin = findNearestStop(corridor.stops, userLat, userLng);
    const dest = findNearestStop(corridor.stops, placeLat, placeLng);
    if (!origin.stop || !dest.stop || origin.stop.id === dest.stop.id) continue;
    if (origin.distKm > MAX_WALK_TO_STOP_KM || dest.distKm > MAX_WALK_TO_STOP_KM) continue;

    const totalWalkKm = origin.distKm + dest.distKm;
    if (totalWalkKm >= directKm * 0.95) continue;

    const rideKm = calculateHaversineKm(origin.stop.lat, origin.stop.lng, dest.stop.lat, dest.stop.lng);
    const score = totalWalkKm + rideKm * 0.25;
    if (score < bestDirectScore) {
      bestDirectScore = score;
      bestDirect = { corridor, origin, dest, totalWalkKm, rideKm };
    }
  }

  if (bestDirect) {
    const { corridor, origin, dest, totalWalkKm, rideKm } = bestDirect;
    const walkStart = formatWalkSummary(origin.distKm);
    const walkEnd = formatWalkSummary(dest.distKm);
    return {
      mode,
      isTransfer: false,
      type: corridor.type,
      code: corridor.code,
      color: corridor.color,
      fare: corridor.fare,
      paymentMethod: corridor.paymentMethod,
      operatingHours: corridor.operatingHours,
      duration: estimateTransitDurationText(totalWalkKm, rideKm, 0),
      pickupPoint: origin.stop.name,
      walkToPickup: walkStart.text,
      dropPoint: dest.stop.name,
      walkToDest: walkEnd.text,
      legs: [
        {
          code: corridor.code,
          type: corridor.type,
          color: corridor.color,
          fare: corridor.fare,
          paymentMethod: corridor.paymentMethod,
          operatingHours: corridor.operatingHours,
          fromStop: origin.stop.name,
          toStop: dest.stop.name,
        },
      ],
    };
  }

  // Try 1x transfer between two corridors of the same mode
  let bestTransfer = null;
  let bestTransferScore = Infinity;

  for (const c1 of corridors) {
    const origin = findNearestStop(c1.stops, userLat, userLng);
    if (!origin.stop || origin.distKm > MAX_WALK_TO_STOP_KM) continue;

    for (const c2 of corridors) {
      if (c1.id === c2.id) continue;
      const dest = findNearestStop(c2.stops, placeLat, placeLng);
      if (!dest.stop || dest.distKm > MAX_WALK_TO_STOP_KM) continue;

      for (const s1 of c1.stops) {
        if (s1.id === origin.stop.id) continue;
        for (const s2 of c2.stops) {
          if (s2.id === dest.stop.id) continue;
          const transferWalkKm = calculateHaversineKm(s1.lat, s1.lng, s2.lat, s2.lng);
          if (transferWalkKm > MAX_TRANSFER_WALK_KM) continue;

          const totalWalkKm = origin.distKm + dest.distKm + transferWalkKm;
          if (totalWalkKm >= directKm * 0.95) continue;

          const ride1Km = calculateHaversineKm(origin.stop.lat, origin.stop.lng, s1.lat, s1.lng);
          const ride2Km = calculateHaversineKm(s2.lat, s2.lng, dest.stop.lat, dest.stop.lng);
          const score = totalWalkKm + (ride1Km + ride2Km) * 0.25 + 0.5;
          if (score < bestTransferScore) {
            bestTransferScore = score;
            bestTransfer = {
              c1,
              c2,
              origin,
              dest,
              hub1: s1,
              hub2: s2,
              transferWalkKm,
              totalWalkKm,
              rideKm: ride1Km + ride2Km,
            };
          }
        }
      }
    }
  }

  if (!bestTransfer) return null;

  const { c1, c2, origin, dest, hub1, hub2, transferWalkKm, totalWalkKm, rideKm } = bestTransfer;
  const walkStart = formatWalkSummary(origin.distKm);
  const walkEnd = formatWalkSummary(dest.distKm);
  const sameHubName = hub1.name === hub2.name ? hub1.name : `${hub1.name} / ${hub2.name}`;

  return {
    mode,
    isTransfer: true,
    type: `${c1.type} (1x Transit)`,
    code: `${c1.code} -> ${c2.code}`,
    color: `${c1.color} / ${c2.color}`,
    fare: c1.fare === c2.fare ? `${c1.fare} (2x tap / naik)` : `${c1.fare} + ${c2.fare}`,
    paymentMethod: c1.paymentMethod === c2.paymentMethod ? c1.paymentMethod : `${c1.paymentMethod} & ${c2.paymentMethod}`,
    operatingHours: c1.operatingHours,
    duration: estimateTransitDurationText(totalWalkKm, rideKm, 1),
    pickupPoint: origin.stop.name,
    walkToPickup: walkStart.text,
    transferPoint: sameHubName,
    transferWalkText: transferWalkKm > 0.05 ? formatWalkSummary(transferWalkKm).text : 'Di halte yang sama',
    dropPoint: dest.stop.name,
    walkToDest: walkEnd.text,
    legs: [
      {
        code: c1.code,
        type: c1.type,
        color: c1.color,
        fare: c1.fare,
        paymentMethod: c1.paymentMethod,
        operatingHours: c1.operatingHours,
        fromStop: origin.stop.name,
        toStop: hub1.name,
      },
      {
        code: c2.code,
        type: c2.type,
        color: c2.color,
        fare: c2.fare,
        paymentMethod: c2.paymentMethod,
        operatingHours: c2.operatingHours,
        fromStop: hub2.name,
        toStop: dest.stop.name,
      },
    ],
  };
}

export function getTransitGuide(place, userLocation) {
  const destinationName = place?.name || 'Tempat Tujuan';
  const originLabel =
    typeof userLocation === 'object' && userLocation?.label
      ? String(userLocation.label).trim()
      : typeof userLocation === 'string' && userLocation.trim()
      ? userLocation.trim()
      : 'Lokasi Anda';

  if (!hasValidCoordinates(place)) {
    return {
      status: 'unavailable',
      reason: 'Koordinat lokasi tempat tujuan belum tersedia.',
      directKm: null,
      userOrigin: originLabel,
      destinationName,
      angkot: null,
      bus: null,
    };
  }

  if (!hasValidCoordinates(userLocation)) {
    return {
      status: 'unavailable',
      reason: 'Koordinat lokasi Anda belum tersedia. Aktifkan GPS untuk memeriksa rute.',
      directKm: null,
      userOrigin: originLabel,
      destinationName,
      angkot: null,
      bus: null,
    };
  }

  const userLat = Number(userLocation.latitude);
  const userLng = Number(userLocation.longitude);
  const placeLat = Number(place.latitude);
  const placeLng = Number(place.longitude);

  const directKm = calculateHaversineKm(userLat, userLng, placeLat, placeLng);

  if (directKm < WALK_ONLY_THRESHOLD_KM) {
    const walk = formatWalkSummary(directKm);
    return {
      status: 'walk_only',
      directKm,
      walkMeters: walk.meters,
      walkMinutes: walk.minutes,
      walkText: walk.text,
      reason: `Jarak ke tujuan hanya ${walk.text}. Anda dapat berjalan kaki langsung tanpa naik transportasi umum.`,
      userOrigin: originLabel,
      destinationName,
      angkot: null,
      bus: null,
    };
  }

  if (directKm > MAX_URBAN_TRANSIT_KM) {
    return {
      status: 'no_route',
      reason: `Jarak ke tujuan (${directKm.toFixed(1)} km) berada di luar jangkauan layanan angkutan umum dalam kota.`,
      directKm,
      userOrigin: originLabel,
      destinationName,
      angkot: null,
      bus: null,
    };
  }

  const angkot = findBestModeRoute('angkot', userLat, userLng, placeLat, placeLng, directKm);
  const bus = findBestModeRoute('bus', userLat, userLng, placeLat, placeLng, directKm);

  if (!angkot && !bus) {
    const allStops = TRANSIT_CORRIDORS.flatMap((c) => c.stops);
    const nearestToUser = findNearestStop(allStops, userLat, userLng);
    const nearestToPlace = findNearestStop(allStops, placeLat, placeLng);

    let reason = 'Belum ada jalur angkutan kota atau bus yang menghubungkan lokasi Anda ke tempat tujuan.';
    if (nearestToPlace.distKm > MAX_WALK_TO_STOP_KM) {
      reason = `Area tujuan berjarak ${nearestToPlace.distKm.toFixed(1)} km dari halte atau jalur angkutan terdekat.`;
    } else if (nearestToUser.distKm > MAX_WALK_TO_STOP_KM) {
      reason = `Lokasi Anda berjarak ${nearestToUser.distKm.toFixed(1)} km dari halte atau jalur angkutan terdekat.`;
    }

    return {
      status: 'no_route',
      reason,
      directKm,
      userOrigin: originLabel,
      destinationName,
      angkot: null,
      bus: null,
    };
  }

  return {
    status: 'available',
    directKm,
    userOrigin: originLabel,
    destinationName,
    angkot,
    bus,
  };
}

