import React from 'react';
import {
  DAYS_OF_WEEK,
  FACILITY_OPTIONS,
  OPERATING_HOUR_PRESETS,
} from './tambahTempatData';

export default function TambahTempatStep2({
  is24Hours,
  setIs24Hours,
  hoursMode,
  setHoursMode,
  weekdayOpen,
  setWeekdayOpen,
  weekdayClose,
  setWeekdayClose,
  weekendOpen,
  setWeekendOpen,
  weekendClose,
  setWeekendClose,
  dailyHours = {},
  onChangeDailyHour,
  applyHourPreset,
  facilities,
  toggleFacility,
  customFacilityInput,
  setCustomFacilityInput,
  handleAddCustomFacility,
  customFacilities,
  setCustomFacilities,
  fieldErrors,
  showToast,
}) {
  const selectHoursMode = (mode) => {
    if (mode === '24-hours') {
      setIs24Hours(true);
      setHoursMode('24-hours');
      return;
    }
    setIs24Hours(false);
    setHoursMode(mode);
  };

  const activeHoursMode = is24Hours ? '24-hours' : hoursMode;

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4]">
        <div>
          <h2 className="text-lg font-bold text-[#242424]">Jam Operasional &amp; Fasilitas</h2>
          <p className="text-xs text-[#6E6E6B]">Gunakan tombol preset cepat untuk mengatur jam buka</p>
        </div>
        <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
          Langkah 2 dari 4
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="pb-2 border-b border-[#E8E8E4]">
          <span className="text-xs font-bold text-[#242424]">
            Jadwal Jam Buka &amp; Tutup <span className="text-red-500">*</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'everyday', label: 'Buka Setiap Hari Sama' },
            { id: 'weekday-weekend', label: 'Beda Hari Kerja & Akhir Pekan' },
            { id: 'custom-days', label: 'Buka Setiap Hari Beda' },
            { id: '24-hours', label: 'Buka 24 Jam' },
          ].map((option) => {
            const isSelected = activeHoursMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectHoursMode(option.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'bg-[#242424] text-white shadow-xs'
                    : 'bg-white text-[#6E6E6B] border border-[#E8E8E4] hover:text-[#242424] hover:border-[#242424]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {!is24Hours && (
          <div className="flex flex-col gap-2 pt-1">
            <span className="text-[11px] font-semibold text-[#6E6E6B]">
              Pilihan Preset Populer (1-Klik):
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {OPERATING_HOUR_PRESETS.map((preset) => {
                const isPresetActive =
                  weekdayOpen === preset.open && weekdayClose === preset.close;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyHourPreset(preset.open, preset.close)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs transition-all font-semibold cursor-pointer border ${
                      isPresetActive
                        ? 'bg-[#d4e684] text-[#181e00] border-[#b8cc68] shadow-2xs'
                        : 'bg-white text-[#242424] border-[#E8E8E4] hover:border-[#242424]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {is24Hours ? (
          <p className="text-xs font-medium text-[#242424] pt-1">
            Tempat dipilih beroperasi penuh 24 jam setiap hari.
          </p>
        ) : hoursMode === 'custom-days' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {DAYS_OF_WEEK.map((day) => {
              const entry = dailyHours[day.id] || {
                isOpen: true,
                open: '08:00',
                close: '22:00',
              };
              return (
                <div
                  key={day.id}
                  className="p-3.5 rounded-xl bg-white border border-[#E8E8E4] flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#242424]">{day.label}</span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(entry.isOpen)}
                        onChange={(e) =>
                          onChangeDailyHour &&
                          onChangeDailyHour(day.id, 'isOpen', e.target.checked)
                        }
                        className="w-4 h-4 rounded accent-[#242424] cursor-pointer"
                      />
                      <span>{entry.isOpen ? 'Buka' : 'Tutup'}</span>
                    </label>
                  </div>

                  {entry.isOpen ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <label className="text-[10px] text-[#6E6E6B] block mb-0.5">
                          Jam Buka
                        </label>
                        <input
                          type="time"
                          aria-label={`Jam buka ${day.label}`}
                          value={entry.open}
                          onChange={(e) =>
                            onChangeDailyHour &&
                            onChangeDailyHour(day.id, 'open', e.target.value)
                          }
                          className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                        />
                      </div>
                      <span className="text-[#6E6E6B] font-bold mt-4" aria-hidden="true">
                        -
                      </span>
                      <div className="flex-1">
                        <label className="text-[10px] text-[#6E6E6B] block mb-0.5">
                          Jam Tutup
                        </label>
                        <input
                          type="time"
                          aria-label={`Jam tutup ${day.label}`}
                          value={entry.close}
                          onChange={(e) =>
                            onChangeDailyHour &&
                            onChangeDailyHour(day.id, 'close', e.target.value)
                          }
                          className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6E6E6B] py-2">Libur / Tutup</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-white border border-[#E8E8E4] flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#242424]">
                  {hoursMode === 'everyday'
                    ? 'Senin - Minggu (Setiap Hari)'
                    : 'Senin - Jumat (Hari Kerja)'}
                </span>
                <span className="text-[10px] bg-[#d4e684] text-[#181e00] px-2 py-0.5 rounded-full font-bold">
                  Buka
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-[#6E6E6B] block mb-0.5">Jam Buka</label>
                  <input
                    type="time"
                    value={weekdayOpen}
                    onChange={(e) => setWeekdayOpen(e.target.value)}
                    className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                  />
                </div>
                <span className="text-[#6E6E6B] font-bold mt-4" aria-hidden="true">
                  -
                </span>
                <div className="flex-1">
                  <label className="text-[10px] text-[#6E6E6B] block mb-0.5">Jam Tutup</label>
                  <input
                    type="time"
                    value={weekdayClose}
                    onChange={(e) => setWeekdayClose(e.target.value)}
                    className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                  />
                </div>
              </div>
            </div>

            {hoursMode === 'weekday-weekend' && (
              <div className="p-3.5 rounded-xl bg-white border border-[#E8E8E4] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#242424]">
                    Sabtu - Minggu (Akhir Pekan)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setWeekendOpen(weekdayOpen);
                      setWeekendClose(weekdayClose);
                      showToast('Jam akhir pekan disamakan.');
                    }}
                    className="text-[10px] text-[#242424] underline font-semibold hover:opacity-80 cursor-pointer"
                  >
                    Samakan
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-[#6E6E6B] block mb-0.5">Jam Buka</label>
                    <input
                      type="time"
                      value={weekendOpen}
                      onChange={(e) => setWeekendOpen(e.target.value)}
                      className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                    />
                  </div>
                  <span className="text-[#6E6E6B] font-bold mt-4" aria-hidden="true">
                    -
                  </span>
                  <div className="flex-1">
                    <label className="text-[10px] text-[#6E6E6B] block mb-0.5">Jam Tutup</label>
                    <input
                      type="time"
                      value={weekendClose}
                      onChange={(e) => setWeekendClose(e.target.value)}
                      className="w-full bg-white px-3 py-2 rounded-lg border border-[#E8E8E4] text-xs font-bold text-[#242424] focus:outline-none focus:border-[#242424]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {fieldErrors.hours && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              error
            </span>
            {fieldErrors.hours}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-3 border-t border-[#E8E8E4]">
        <label className="text-xs font-bold text-[#242424]">
          Fasilitas Tersedia <span className="text-red-500">*</span>
        </label>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
          {FACILITY_OPTIONS.map((item) => {
            const isChecked = facilities.includes(item.id);
            return (
              <li key={item.id}>
                <label className="min-h-[44px] flex items-center gap-2.5 py-1.5 cursor-pointer select-none text-xs text-[#242424]">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleFacility(item.id)}
                    className="w-4 h-4 rounded text-[#242424] accent-[#242424] cursor-pointer shrink-0"
                  />
                  <span className={isChecked ? 'font-bold text-[#242424]' : 'font-medium text-[#242424]'}>
                    {item.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        {fieldErrors.facilities && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              error
            </span>
            {fieldErrors.facilities}
          </p>
        )}

        <div className="flex flex-col gap-2.5 pt-3 border-t border-[#E8E8E4]">
          <span className="text-xs font-bold text-[#242424]">
            Tambah Fasilitas Kustom Lainnya
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Contoh: Private Meeting Pods, Meja Biliar, Rooftop..."
              value={customFacilityInput}
              onChange={(e) => setCustomFacilityInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomFacility();
                }
              }}
              className="flex-1 min-w-0 min-h-[44px] bg-white text-[#242424] rounded-xl px-3.5 py-2 text-xs border border-[#E8E8E4] focus:outline-none focus:border-[#242424]"
            />
            <button
              type="button"
              onClick={handleAddCustomFacility}
              className="min-h-[44px] px-4 py-2 bg-[#242424] text-white text-xs font-bold rounded-xl hover:bg-black transition-colors cursor-pointer shrink-0"
            >
              Tambah
            </button>
          </div>
          {customFacilities.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {customFacilities.map((fac) => (
                <span
                  key={fac}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E8E8E4] text-xs font-semibold text-[#242424]"
                >
                  <span>{fac}</span>
                  <button
                    type="button"
                    aria-label={`Hapus fasilitas ${fac}`}
                    onClick={() =>
                      setCustomFacilities(customFacilities.filter((f) => f !== fac))
                    }
                    className="text-[#6E6E6B] hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
