import {
  PartnershipStatus,
  PlaceCategory,
  PlaceStatus,
  PrismaClient,
  RewardType,
  UserRole,
} from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const BADGES = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Warga Baru',
    tierName: 'Silver Member Card',
    minXp: 0,
    maxXp: 149,
    icon: 'eco',
    badgeColor: '#94A3B8',
    description:
      'Tingkatan pertama untuk pengguna baru yang mulai menjelajahi spot nongki.',
    perks: [
      'Akses pencarian direktori kafe di seluruh kampus',
      'Menulis ulasan & rating bintang tempat',
      'Membaca dan berinteraksi di Feeds komunitas',
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Hobi Nugas',
    tierName: 'Sapphire Blue Member Card',
    minXp: 150,
    maxXp: 499,
    icon: 'laptop_chromebook',
    badgeColor: '#38BDF8',
    description:
      'Level mahasiswa rajin yang aktif eksplor spot nugas berkoneksi kencang.',
    perks: [
      'Semua hak akses tingkat Warga Baru',
      'Lencana biru eksklusif di profil & forum Feeds',
      'Dapat menukarkan saldo poin dengan voucer kafe mitra',
      'Prioritas slot teman di sesi Ajak Nongkrong',
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    name: 'Sepuh Kopi',
    tierName: 'Gold Titanium Member Card',
    minXp: 500,
    maxXp: 999,
    icon: 'military_tech',
    badgeColor: '#FBBF24',
    description:
      'Tingkatan senior pencinta kopi dengan reputasi tinggi di komunitas.',
    perks: [
      'Semua hak akses tingkat Hobi Nugas',
      'Proses verifikasi tempat kontribusi diprioritaskan admin',
      'Akses penukaran merchandise edisi terbatas (Tumbler & Kaos)',
      'Lencana emas Sepuh Kopi di setiap postingan & balasan',
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    name: 'Master Nongki',
    tierName: 'Obsidian Emerald Card',
    minXp: 1000,
    maxXp: 999999,
    icon: 'diamond',
    badgeColor: '#34D399',
    description:
      'Tingkat tertinggi keanggotaan pNongki! dengan privilege maksimal komunitas.',
    perks: [
      'Kartu VIP eksklusif bertema Obsidian Black & Neon Green',
      'Akses instan ke seluruh rewards voucer & merchandise',
      'Undangan temu komunitas dan testing fitur rahasia platform',
      'Badge VIP Diamond hijau menyala di profil publik',
    ],
  },
];

const REWARDS = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    title: 'Tumbler Stainless pNongki! (500ml)',
    rewardType: RewardType.MERCHANDISE,
    pointCost: 300,
    stock: 12,
    voucherCode: null,
    merchant: 'Official Merchandise pNongki!',
    imageUrl:
      'https://images.unsplash.com/photo-1577741314755-048d8525d31e?auto=format&fit=crop&w=600&q=80',
    description:
      'Tumbler eksklusif tahan panas/dingin 12 jam, edisi terbatas komunitas mahasiswa.',
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    title: 'Voucer Diskon 50% Koffie & Co.',
    rewardType: RewardType.VOUCHER,
    pointCost: 150,
    stock: 30,
    voucherCode: 'KOFFIE50PNONGKI',
    merchant: 'Koffie & Co. Dago',
    imageUrl:
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=600&q=80',
    description:
      'Potongan 50% untuk seluruh varian Espresso Based & Pastry di Koffie & Co Dago.',
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    title: 'Voucer Potongan Rp 25.000 Ruang Teduh',
    rewardType: RewardType.VOUCHER,
    pointCost: 100,
    stock: 25,
    voucherCode: 'TEDUH25K',
    merchant: 'Ruang Teduh Backyard Cafe',
    imageUrl:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=600&q=80',
    description:
      'Potongan langsung Rp 25.000 tanpa minimum transaksi di Ruang Teduh Dipatiukur.',
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    title: 'T-Shirt Komunitas pNongki! Edisi Sepuh',
    rewardType: RewardType.MERCHANDISE,
    pointCost: 450,
    stock: 8,
    voucherCode: null,
    merchant: 'Official Merchandise pNongki!',
    imageUrl:
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80',
    description:
      'Kaos combed 24s premium dengan sablon lencana Sepuh Kopi pNongki!.',
  },
];

interface SeedPlace {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  rating: number;
  reviewCount: number;
  priceRange: string;
  openStatus: string;
  isPartner: boolean;
  ownedByTestOwner?: boolean;
  description: string;
  facilities: string[];
  recommendedMenu: string;
  bookingUrl: string | null;
  contactPhone: string | null;
  instagram: string;
}

const PLACES: SeedPlace[] = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    slug: 'koffie-co',
    name: 'Koffie & Co. Workspace & Roastery',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Dago No. 112, Coblong, Kota Bandung',
    city: 'Dago, Bandung',
    latitude: -6.885,
    longitude: 107.614,
    coverImageUrl:
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewCount: 148,
    priceRange: 'Rp 20.000 - Rp 45.000',
    openStatus: 'Buka s/d 23:00',
    isPartner: true,
    ownedByTestOwner: true,
    description:
      'Coworking roastery dengan suasana tenang, colokan melimpah di setiap meja dan koneksi WiFi cepat. Pilihan favorit mahasiswa ITB & UNPAD untuk nugas skripsi.',
    facilities: [
      'WiFi 100 Mbps',
      'Stopkontak Tiap Meja',
      'Kursi Ergonomis',
      'Musholla Bersih',
      'Ruang AC',
    ],
    recommendedMenu: 'Signature Caramel Sea Salt Latte & Croissant Almond',
    bookingUrl:
      'https://wa.me/6281234567890?text=Halo%20Koffie%20Co,%20saya%20ingin%20reservasi%20meja%20nugas',
    contactPhone: '0812-3456-7890',
    instagram: '@koffieco.dago',
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    slug: 'ruang-teduh',
    name: 'Ruang Teduh Backyard Cafe',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Dipatiukur No. 48, Lebakgede, Coblong, Kota Bandung',
    city: 'Dipatiukur, Bandung',
    latitude: -6.892,
    longitude: 107.6185,
    coverImageUrl:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 95,
    priceRange: 'Rp 18.000 - Rp 40.000',
    openStatus: 'Buka s/d 00:00',
    isPartner: true,
    ownedByTestOwner: true,
    description:
      'Spot nongkrong adem dekat kampus UNPAD & ITHB, konsep semi-outdoor dengan pohon rindang, cocok untuk nugas santai dan kumpul komunitas.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak',
      'Outdoor Area',
      'Musholla Bersih',
      'Live Akustik',
    ],
    recommendedMenu: 'Kopi Susu Gula Aren & Truffle Fries',
    bookingUrl:
      'https://wa.me/6289876543210?text=Halo%20Ruang%20Teduh,%20saya%20ingin%20tanya%20slot%20kumpul',
    contactPhone: '0898-7654-3210',
    instagram: '@ruangteduh.bdg',
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    slug: 'saraga-itb',
    name: 'Sarana Olahraga Ganesha (Saraga ITB)',
    category: PlaceCategory.OLAHRAGA,
    address: 'Jl. Tamansari No. 73, Lebak Siliwangi, Coblong, Kota Bandung',
    city: 'Tamansari, Bandung',
    latitude: -6.8875,
    longitude: 107.6095,
    coverImageUrl:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewCount: 210,
    priceRange: 'Rp 5.000 - Rp 25.000',
    openStatus: 'Buka s/d 20:00',
    isPartner: false,
    description:
      'Fasilitas olahraga lengkap di kawasan kampus Ganesha, meliputi jogging track, lapangan basket, kolam renang berstandar olimpiade, dan gym.',
    facilities: [
      'Jogging Track Karet',
      'Kolam Renang',
      'Lapangan Basket',
      'Loker Kunci',
      'Kantin Sehat',
    ],
    recommendedMenu: 'Air Mineral Dingin & Pisang Goreng Madu',
    bookingUrl: null,
    contactPhone: '022-2500935',
    instagram: '@saragaitb',
  },
  {
    id: '20000000-0000-0000-0000-000000000004',
    slug: 'creative-hub-bandung',
    name: 'Bandung Creative Hub (BCH)',
    category: PlaceCategory.FASILITAS_PUBLIK,
    address: 'Jl. Laswi No. 7, Kacapiring, Batununggal, Kota Bandung',
    city: 'Laswi, Bandung',
    latitude: -6.9172,
    longitude: 107.6291,
    coverImageUrl:
      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80',
    rating: 4.6,
    reviewCount: 88,
    priceRange: 'Gratis (Fasilitas Publik)',
    openStatus: 'Buka s/d 21:00',
    isPartner: true,
    description:
      'Gedung sentra industri kreatif milik Pemkot Bandung. Menyediakan co-working space gratis, perpustakaan desain, studio audio visual, dan ruang pameran seni.',
    facilities: [
      'Ruang Co-working',
      'WiFi Publik Kencang',
      'Ruang Hening',
      'Musholla',
      'Lift & Kursi Roda',
    ],
    recommendedMenu: 'Kafe Koperasi BCH: Americano & Brownies Fudgy',
    bookingUrl:
      'https://wa.me/6287712345678?text=Halo%20BCH,%20ingin%20info%20ruang%20kolaborasi',
    contactPhone: '022-7201234',
    instagram: '@bandungcreativehub',
  },
  {
    id: '20000000-0000-0000-0000-000000000005',
    slug: 'kopi-sahabat-ganesha',
    name: 'Kopi Sahabat Kampus Ganesha',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Gelap Nyawang No. 14, Tamansari, Bandung',
    city: 'Tamansari, Bandung',
    latitude: -6.8905,
    longitude: 107.6105,
    coverImageUrl:
      'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=800&q=80',
    rating: 4.5,
    reviewCount: 64,
    priceRange: 'Rp 12.000 - Rp 25.000',
    openStatus: 'Buka 24 Jam',
    isPartner: false,
    description:
      'Tempat nongkrong malam favorit mahasiswa ITB, harga ramah di kantong dan buka hingga dini hari. Menyajikan aneka racikan kopi tubruk dan Indomie rebus.',
    facilities: [
      'WiFi Mahasiswa',
      'Stopkontak',
      'Buka 24 Jam',
      'Area Merokok',
      'Parkir Luas',
    ],
    recommendedMenu: 'Kopi Susu Sahabat & Roti Bakar Coklat Keju',
    bookingUrl: null,
    contactPhone: '0856-7890-1234',
    instagram: '@kopisahabat.ganesha',
  },
  {
    id: '20000000-0000-0000-0000-000000000006',
    slug: 'ruang-kolaborasi-malang',
    name: 'Ruang Kolaborasi Hub & Creative Lab',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Bunga Coklat No. 18, Lowokwaru',
    city: 'Lowokwaru, Malang',
    latitude: -7.942,
    longitude: 112.618,
    coverImageUrl:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewCount: 182,
    priceRange: 'Rp 22.000 - Rp 50.000',
    openStatus: 'Buka s/d 23:00',
    isPartner: true,
    description:
      'Creative lab dan coworking space modern di area kampus Malang. Dilengkapi private meeting room, podcast studio, dan kursi ergonomis untuk marathon tugas.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Musholla Bersih',
    ],
    recommendedMenu: 'Espresso Tonic & Smoked Beef Croissant',
    bookingUrl: 'https://wa.me/6281234567891?text=Halo%20Ruang%20Kolaborasi',
    contactPhone: '0812-3456-7891',
    instagram: '@ruangkolaborasi.mlg',
  },
  {
    id: '20000000-0000-0000-0000-000000000007',
    slug: 'senja-lounge-malang',
    name: 'Senja Lounge & Rooftop Cafe',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Ijen No. 12, Klojen',
    city: 'Ijen, Malang',
    latitude: -7.971,
    longitude: 112.623,
    coverImageUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 120,
    priceRange: 'Rp 25.000 - Rp 60.000',
    openStatus: 'Buka s/d 00:00',
    isPartner: true,
    description:
      'Rooftop lounge dengan panorama senja dan lampu kota. Suasana santai dengan alunan musik akustik, cocok untuk kumpul dan quality time bersama teman.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Outdoor Area',
      'Parkir Luas',
    ],
    recommendedMenu: 'Sunset Mocktail & Churros Cinnamon',
    bookingUrl: 'https://wa.me/6281234567892?text=Halo%20Senja%20Lounge',
    contactPhone: '0812-3456-7892',
    instagram: '@senjalounge.mlg',
  },
  {
    id: '20000000-0000-0000-0000-000000000008',
    slug: 'arena-sport-club-malang',
    name: 'Arena Sport Club & Badminton Hall',
    category: PlaceCategory.OLAHRAGA,
    address: 'Jl. Veteran No. 8, Klojen',
    city: 'Veteran, Malang',
    latitude: -7.955,
    longitude: 112.615,
    coverImageUrl:
      'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewCount: 92,
    priceRange: 'Rp 35.000 - Rp 60.000 / Jam',
    openStatus: 'Buka s/d 22:00',
    isPartner: false,
    description:
      'Pusat kebugaran dan 6 lapangan bulutangkis berkarpet BWF standar internasional. Fasilitas bersih, loker aman, dan area parkir sangat lega.',
    facilities: ['Parkir Luas', 'Outdoor Area', 'Loker Kunci'],
    recommendedMenu: 'Isotonic Fresh Water & Siomay Kantin',
    bookingUrl: null,
    contactPhone: '0812-3456-7897',
    instagram: '@arenasportclub',
  },
  {
    id: '20000000-0000-0000-0000-000000000009',
    slug: 'perpustakaan-literasi-hub',
    name: 'Perpustakaan Daerah & Literasi Hub',
    category: PlaceCategory.FASILITAS_PUBLIK,
    address: 'Jl. Merdeka No. 45, Sumur Bandung',
    city: 'Merdeka, Bandung',
    latitude: -6.914,
    longitude: 107.61,
    coverImageUrl:
      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewCount: 140,
    priceRange: 'Gratis 100% Akses',
    openStatus: 'Buka s/d 18:00',
    isPartner: false,
    description:
      'Pusat literasi publik dengan koleksi puluhan ribu buku dan ruang baca ber-AC yang sangat hening. Akses gratis untuk pelajar, mahasiswa dan umum.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Musholla Bersih',
    ],
    recommendedMenu: 'Air Mineral Refill Gratis & Corner Cafe',
    bookingUrl: null,
    contactPhone: '022-4201234',
    instagram: '@perpusda.jabar',
  },
  {
    id: '20000000-0000-0000-0000-000000000010',
    slug: 'workathome-studio',
    name: 'Work@Home Studio & Specialty Coffee',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Cimanuk No. 22, Riau',
    city: 'Riau, Bandung',
    latitude: -6.904,
    longitude: 107.621,
    coverImageUrl:
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewCount: 115,
    priceRange: 'Rp 25.000 - Rp 50.000',
    openStatus: 'Buka s/d 23:00',
    isPartner: true,
    description:
      'Boutique workspace dan specialty coffee roasters di kawasan Riau. Menyediakan single origin filter coffee terbaik dan colokan di setiap sudut meja.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Outdoor Area',
    ],
    recommendedMenu: 'Single Origin Filter Coffee & Quiche Lorraine',
    bookingUrl: 'https://wa.me/6281234567893?text=Halo%20Work%40Home',
    contactPhone: '0812-3456-7893',
    instagram: '@workathomestudio',
  },
  {
    id: '20000000-0000-0000-0000-000000000011',
    slug: 'armor-kopi-garden',
    name: 'Armor Kopi Garden Leuit Dago',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Bukit Pakar Barat No. 10, Ciburial',
    city: 'Dago Atas, Bandung',
    latitude: -6.862,
    longitude: 107.632,
    coverImageUrl:
      'https://images.unsplash.com/photo-1507133750040-4a8f57021571?auto=format&fit=crop&w=800&q=80',
    rating: 4.6,
    reviewCount: 260,
    priceRange: 'Rp 20.000 - Rp 45.000',
    openStatus: 'Buka s/d 22:00',
    isPartner: true,
    description:
      'Kafe bernuansa alam terbuka di tengah hutan pinus Dago Atas. Udara sejuk dan pemandangan danau buatan kecil yang menenangkan pikiran.',
    facilities: ['Outdoor Area', 'Parkir Luas', 'Musholla Bersih'],
    recommendedMenu: 'Kopi Robusta Honey & Cireng Bumbu Rujak',
    bookingUrl: null,
    contactPhone: '0813-4567-8901',
    instagram: '@armorkopigarden',
  },
  {
    id: '20000000-0000-0000-0000-000000000012',
    slug: 'el-dorado-sport-center',
    name: 'El Dorado Sport Center & Pool',
    category: PlaceCategory.OLAHRAGA,
    address: 'Jl. Dr. Setiabudi No. 438, Isola',
    city: 'Setiabudi, Bandung',
    latitude: -6.845,
    longitude: 107.597,
    coverImageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 175,
    priceRange: 'Rp 40.000 - Rp 80.000',
    openStatus: 'Buka s/d 21:00',
    isPartner: false,
    description:
      'Kompleks olahraga terpadu dengan kolam renang air hangat, lapangan tenis, dan gym modern di kawasan sejuk Setiabudi Bandung.',
    facilities: ['Parkir Luas', 'Outdoor Area', 'Loker Kunci'],
    recommendedMenu: 'Fresh Orange Juice & Roti Bakar Cokelat',
    bookingUrl: null,
    contactPhone: '022-2001234',
    instagram: '@eldoradosport',
  },
  {
    id: '20000000-0000-0000-0000-000000000013',
    slug: 'tahura-dago-pakar',
    name: 'Taman Hutan Raya Ir. H. Djuanda',
    category: PlaceCategory.FASILITAS_PUBLIK,
    address: 'Kompleks Tahura Dago Pakar',
    city: 'Ciburial, Bandung',
    latitude: -6.858,
    longitude: 107.631,
    coverImageUrl:
      'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewCount: 310,
    priceRange: 'Rp 15.000 (Tiket Masuk)',
    openStatus: 'Buka s/d 17:00',
    isPartner: false,
    description:
      'Kawasan konservasi alam dan hutan lindung terluas di Bandung. Tempat ideal untuk jogging, jalan santai, atau healing di tengah pepohonan rindang.',
    facilities: ['Outdoor Area', 'Parkir Luas', 'Musholla Bersih'],
    recommendedMenu: 'Kopi Jahe Hangat & Jagung Bakar Pedas Manis',
    bookingUrl: null,
    contactPhone: '022-2507890',
    instagram: '@tahuradjuanda',
  },
  {
    id: '20000000-0000-0000-0000-000000000014',
    slug: 'kopi-toko-djawa-braga',
    name: 'Kopi Toko Djawa Heritage Braga',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Braga No. 81, Sumur Bandung',
    city: 'Braga, Bandung',
    latitude: -6.917,
    longitude: 107.609,
    coverImageUrl:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewCount: 420,
    priceRange: 'Rp 18.000 - Rp 35.000',
    openStatus: 'Buka s/d 22:00',
    isPartner: true,
    description:
      'Kedai kopi legendaris di jantung Jalan Braga bernuansa retro klasik. Populer dengan Es Kopi Awan dan pastry kayu manis yang freshly baked.',
    facilities: ['WiFi Kencang', 'Stopkontak / Colokan'],
    recommendedMenu: 'Es Kopi Awan & Cinnamon Roll',
    bookingUrl: null,
    contactPhone: '0812-9876-5432',
    instagram: '@kopitokodjawa',
  },
  {
    id: '20000000-0000-0000-0000-000000000015',
    slug: 'sejiwa-coffee-progo',
    name: 'Sejiwa Coffee Progo Workspace',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Progo No. 15, Citarum, Bandung Wetan',
    city: 'Progo, Bandung',
    latitude: -6.905,
    longitude: 107.616,
    coverImageUrl:
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 340,
    priceRange: 'Rp 30.000 - Rp 65.000',
    openStatus: 'Buka s/d 23:00',
    isPartner: true,
    description:
      'Glass house cafe ikonik di Jl. Progo dengan pencahayaan alami yang cerah. Menjadi magnet mahasiswa untuk nugas skripsi dan content creation.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Musholla Bersih',
    ],
    recommendedMenu: 'Flat White Oat Milk & Truffle Mushroom Toast',
    bookingUrl: 'https://wa.me/6281234567894?text=Halo%20Sejiwa%20Coffee',
    contactPhone: '0812-3456-7894',
    instagram: '@sejiwacoffee',
  },
  {
    id: '20000000-0000-0000-0000-000000000016',
    slug: 'siliwangi-futsal-park',
    name: 'Siliwangi Futsal & Mini Soccer Park',
    category: PlaceCategory.OLAHRAGA,
    address: 'Jl. Lombok No. 10, Merdeka',
    city: 'Riau, Bandung',
    latitude: -6.911,
    longitude: 107.618,
    coverImageUrl:
      'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80',
    rating: 4.6,
    reviewCount: 85,
    priceRange: 'Rp 150.000 - Rp 300.000 / Jam',
    openStatus: 'Buka s/d 23:00',
    isPartner: false,
    description:
      'Fasilitas mini soccer berumput sintetis standar internasional dengan penerangan lampu malam berkualitas. Dilengkapi kantin dan loker pemain.',
    facilities: ['Parkir Luas', 'Outdoor Area', 'Loker Kunci'],
    recommendedMenu: 'Minuman Isotonik & Nasi Rames Atlet',
    bookingUrl: null,
    contactPhone: '0811-2345-6789',
    instagram: '@siliwangisoccer',
  },
  {
    id: '20000000-0000-0000-0000-000000000017',
    slug: 'gasibu-park-bandung',
    name: 'Alun-Alun & Ruang Terbuka Gasibu',
    category: PlaceCategory.FASILITAS_PUBLIK,
    address: 'Jl. Diponegoro No. 1, Citarum',
    city: 'Gedung Sate, Bandung',
    latitude: -6.901,
    longitude: 107.619,
    coverImageUrl:
      'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 290,
    priceRange: 'Gratis Akses Terbuka',
    openStatus: 'Buka 24 Jam',
    isPartner: false,
    description:
      'Ruang publik hijau ikonik di depan Gedung Sate dengan jogging track berkarpet biru sintetis. Buka 24 jam dengan suasana aman dan semarak.',
    facilities: ['Outdoor Area', 'Parkir Luas', 'Buka 24 Jam'],
    recommendedMenu: 'Bandrek Susu Hangat & Cuanki Serayu Gasibu',
    bookingUrl: null,
    contactPhone: null,
    instagram: '@gasibupark',
  },
  {
    id: '20000000-0000-0000-0000-000000000018',
    slug: 'wheels-coffee-heritage',
    name: 'Wheels Coffee Roasters Heritage',
    category: PlaceCategory.NUGAS,
    address: 'Jl. LLRE Martadinata No. 65, Citarum',
    city: 'Riau, Bandung',
    latitude: -6.908,
    longitude: 107.615,
    coverImageUrl:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewCount: 410,
    priceRange: 'Rp 30.000 - Rp 70.000',
    openStatus: 'Buka s/d 22:00',
    isPartner: true,
    description:
      'Restoran dan roastery berkelas di kawasan heritage Riau dengan menu western premium dan varian kopi specialty kelas dunia yang memikat.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Musholla Bersih',
      'Parkir Luas',
    ],
    recommendedMenu: 'French Toast Classic & Manual Brew Geisha',
    bookingUrl: 'https://wa.me/6281234567895?text=Halo%20Wheels%20Coffee',
    contactPhone: '0812-3456-7895',
    instagram: '@wheelscoffee',
  },
  {
    id: '20000000-0000-0000-0000-000000000019',
    slug: 'nordic-house-sukajadi',
    name: 'Nordic House Cafe & 24H Lounge',
    category: PlaceCategory.NUGAS,
    address: 'Jl. Sukajadi No. 198, Pasteur',
    city: 'Sukajadi, Bandung',
    latitude: -6.884,
    longitude: 107.595,
    coverImageUrl:
      'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80',
    rating: 4.6,
    reviewCount: 78,
    priceRange: 'Rp 20.000 - Rp 45.000',
    openStatus: 'Buka 24 Jam',
    isPartner: true,
    description:
      'Kafe minimalis bergaya Scandinavian yang beroperasi nonstop 24 jam. Sangat cocok bagi night owl dan mahasiswa yang butuh fokus di malam hari.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Kursi Ergonomis',
      'Buka 24 Jam',
    ],
    recommendedMenu: 'Iced Vanilla Latte & Bagel Cream Cheese',
    bookingUrl: null,
    contactPhone: '0813-9876-5432',
    instagram: '@nordichousecafe',
  },
  {
    id: '20000000-0000-0000-0000-000000000020',
    slug: 'kopi-titik-temu-yard',
    name: 'Kopi Titik Temu & Community Yard',
    category: PlaceCategory.NONGKRONG,
    address: 'Jl. Gandapura No. 55, Merdeka',
    city: 'Riau, Bandung',
    latitude: -6.912,
    longitude: 107.625,
    coverImageUrl:
      'https://images.unsplash.com/photo-1525610553991-2bede1a236e2?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewCount: 165,
    priceRange: 'Rp 20.000 - Rp 45.000',
    openStatus: 'Buka s/d 23:00',
    isPartner: true,
    description:
      'Kedai kopi dengan halaman rumput luas dan atmosfer santai di Gandapura. Ramah hewan peliharaan (pet friendly) dan kerap menggelar pasar komunitas.',
    facilities: [
      'WiFi Kencang',
      'Stopkontak / Colokan',
      'Outdoor Area',
      'Parkir Luas',
    ],
    recommendedMenu: 'Aren Cold Brew & Bitterballen Belanda',
    bookingUrl: 'https://wa.me/6281234567896?text=Halo%20Titik%20Temu',
    contactPhone: '0812-3456-7896',
    instagram: '@titiktemu.yard',
  },
];

async function main() {
  for (const badge of BADGES) {
    await prisma.badge.upsert({
      where: { id: badge.id },
      update: {
        name: badge.name,
        tierName: badge.tierName,
        minXp: badge.minXp,
        maxXp: badge.maxXp,
        icon: badge.icon,
        badgeColor: badge.badgeColor,
        description: badge.description,
        perks: badge.perks,
      },
      create: badge,
    });
  }

  for (const reward of REWARDS) {
    await prisma.reward.upsert({
      where: { id: reward.id },
      update: {
        title: reward.title,
        rewardType: reward.rewardType,
        pointCost: reward.pointCost,
        stock: reward.stock,
        voucherCode: reward.voucherCode,
        merchant: reward.merchant,
        imageUrl: reward.imageUrl,
        description: reward.description,
      },
      create: reward,
    });
  }

  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'Password123!';
  const passwordHash = await hash(defaultPassword, 10);

  const testUsers = [
    {
      id: '30000000-0000-0000-0000-000000000001',
      email: 'superadmin@admin.pnongki',
      fullName: 'Super Admin pNongki',
      role: UserRole.SUPER_ADMIN,
      campus: 'pNongki Core Team',
      phoneNumber: '0811-0000-0001',
      xpPoints: 1200,
      pointsBalance: 1000,
      badgeId: '00000000-0000-0000-0000-000000000004',
    },
    {
      id: '30000000-0000-0000-0000-000000000002',
      email: 'admin@admin.pnongki',
      fullName: 'Admin Kurasi pNongki',
      role: UserRole.ADMIN,
      campus: 'pNongki Moderation Team',
      phoneNumber: '0811-0000-0002',
      xpPoints: 600,
      pointsBalance: 500,
      badgeId: '00000000-0000-0000-0000-000000000003',
    },
    {
      id: '30000000-0000-0000-0000-000000000003',
      email: 'owner@pnongki.id',
      fullName: 'Pemilik Koffie & Co',
      role: UserRole.OWNER,
      campus: 'Mitra Resmi Bandung',
      phoneNumber: '0812-3456-7890',
      xpPoints: 300,
      pointsBalance: 200,
      badgeId: '00000000-0000-0000-0000-000000000002',
    },
    {
      id: '30000000-0000-0000-0000-000000000004',
      email: 'mahasiswa@pnongki.id',
      fullName: 'Mahasiswa Uji pNongki',
      role: UserRole.MAHASISWA,
      campus: 'Institut Teknologi Bandung',
      phoneNumber: '0813-0000-0004',
      xpPoints: 180,
      pointsBalance: 250,
      badgeId: '00000000-0000-0000-0000-000000000002',
    },
  ];

  for (const user of testUsers) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        fullName: user.fullName,
        role: user.role,
        campus: user.campus,
        phoneNumber: user.phoneNumber,
        badgeId: user.badgeId,
      },
      create: {
        ...user,
        passwordHash,
        isActive: true,
        pointsExpiry: new Date('2026-12-31'),
      },
    });
  }

  const ownerUserId = '30000000-0000-0000-0000-000000000003';

  for (const place of PLACES) {
    const partnershipStatus = place.isPartner
      ? PartnershipStatus.APPROVED
      : PartnershipStatus.NONE;
    const ownerId = place.ownedByTestOwner ? ownerUserId : null;

    await prisma.place.upsert({
      where: { id: place.id },
      update: {
        slug: place.slug,
        name: place.name,
        category: place.category,
        address: place.address,
        city: place.city,
        latitude: place.latitude,
        longitude: place.longitude,
        coverImageUrl: place.coverImageUrl,
        priceRange: place.priceRange,
        openStatus: place.openStatus,
        isPartner: place.isPartner,
        partnershipStatus,
        status: PlaceStatus.APPROVED,
        ownerId,
      },
      create: {
        id: place.id,
        slug: place.slug,
        name: place.name,
        category: place.category,
        address: place.address,
        city: place.city,
        latitude: place.latitude,
        longitude: place.longitude,
        coverImageUrl: place.coverImageUrl,
        rating: 0,
        reviewCount: 0,
        priceRange: place.priceRange,
        openStatus: place.openStatus,
        isPartner: place.isPartner,
        partnershipStatus,
        status: PlaceStatus.APPROVED,
        ownerId,
      },
    });

    await prisma.placeDetail.upsert({
      where: { placeId: place.id },
      update: {
        description: place.description,
        facilities: place.facilities,
        recommendedMenu: place.recommendedMenu,
        bookingUrl: place.bookingUrl,
        contactPhone: place.contactPhone,
        instagram: place.instagram,
      },
      create: {
        placeId: place.id,
        description: place.description,
        facilities: place.facilities,
        recommendedMenu: place.recommendedMenu,
        bookingUrl: place.bookingUrl,
        contactPhone: place.contactPhone,
        instagram: place.instagram,
      },
    });
  }

  const ratingAggregates = await prisma.rating.groupBy({
    by: ['placeId'],
    _avg: { score: true },
    _count: { score: true },
  });
  const aggregateMap = new Map(
    ratingAggregates.map((agg) => [
      agg.placeId,
      {
        rating: Math.round((agg._avg.score ?? 0) * 100) / 100,
        reviewCount: agg._count.score,
      },
    ]),
  );

  for (const place of PLACES) {
    const agg = aggregateMap.get(place.id) ?? { rating: 0, reviewCount: 0 };
    await prisma.place.update({
      where: { id: place.id },
      data: {
        rating: agg.rating,
        reviewCount: agg.reviewCount,
      },
    });
  }

  console.log(
    `Seed selesai: ${BADGES.length} badges, ${REWARDS.length} rewards, ${testUsers.length} users, ${PLACES.length} places.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
