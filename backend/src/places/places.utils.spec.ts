import {
  calculateHaversineKm,
  isPlaceOpenNow,
  matchesFacilities,
} from './places.utils.js';

describe('places.utils', () => {
  describe('calculateHaversineKm', () => {
    it('returns 0 for identical coordinates', () => {
      expect(calculateHaversineKm(-6.8915, 107.6107, -6.8915, 107.6107)).toBe(0);
    });

    it('computes accurate short distance (ITB Dago to Dipatiukur)', () => {
      const dist = calculateHaversineKm(-6.8915, 107.6107, -6.892, 107.6185);
      expect(dist).toBeGreaterThan(0.7);
      expect(dist).toBeLessThan(1.1);
    });

    it('computes accurate inter-city distance (Bandung to Malang)', () => {
      const dist = calculateHaversineKm(-6.8915, 107.6107, -7.942, 112.618);
      expect(dist).toBeGreaterThan(550);
      expect(dist).toBeLessThan(600);
    });
  });

  describe('isPlaceOpenNow', () => {
    it('always returns true for 24-hour places', () => {
      expect(isPlaceOpenNow('Buka 24 Jam', null, new Date('2026-12-12T20:00:00Z'))).toBe(true);
    });

    it('returns false when status explicitly indicates closed', () => {
      expect(isPlaceOpenNow('Tutup Sementara', null, new Date('2026-12-12T05:00:00Z'))).toBe(false);
    });

    it('handles s/d midnight (00:00) cleanly without inverting range', () => {
      // 15:00 UTC = 22:00 WIB
      const nightWib = new Date('2026-12-12T15:00:00Z');
      expect(isPlaceOpenNow('Buka s/d 00:00', null, nightWib)).toBe(true);

      // 20:00 UTC = 03:00 WIB
      const lateNightWib = new Date('2026-12-12T20:00:00Z');
      expect(isPlaceOpenNow('Buka s/d 00:00', null, lateNightWib)).toBe(false);
    });

    it('evaluates openingHours weekday vs weekend schedule in WIB', () => {
      const schedule = {
        senin_jumat: '09:00 - 17:00',
        sabtu_minggu: '10:00 - 22:00',
      };
      // Saturday 12:00 UTC = 19:00 WIB -> open on weekend schedule
      expect(isPlaceOpenNow('Buka', schedule, new Date('2026-12-12T12:00:00Z'))).toBe(true);
      // Monday 12:00 UTC = 19:00 WIB -> closed on weekday schedule
      expect(isPlaceOpenNow('Buka', schedule, new Date('2026-12-14T12:00:00Z'))).toBe(false);
    });
  });

  describe('matchesFacilities', () => {
    it('matches synonym filters using AND logic across requested facilities', () => {
      const placeFacilities = ['WiFi 100 Mbps', 'Stopkontak Tiap Meja', 'Kursi Ergonomis'];
      expect(matchesFacilities(placeFacilities, ['WiFi Kencang', 'Stopkontak / Colokan'])).toBe(true);
      expect(matchesFacilities(placeFacilities, ['WiFi Kencang', 'Parkir Luas'])).toBe(false);
    });

    it('matches custom facility strings case-insensitively', () => {
      expect(matchesFacilities(['Musholla Bersih', 'Ruang AC'], ['musholla'])).toBe(true);
    });
  });
});
