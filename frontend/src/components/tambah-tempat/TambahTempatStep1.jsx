import React, { useState } from 'react';
import {
  CATEGORY_OPTIONS,
  PRICE_RANGE_OPTIONS,
  parsePriceDigits,
  resolvePriceRangeLabel,
} from './tambahTempatData';
import SearchableSelect from './SearchableSelect';
import InteractiveMapPicker from '../map/InteractiveMapPicker';
import AiWritingAssistantBox, { AiWriteTriggerButton } from '../ai/AiWritingAssistantBox';

export default function TambahTempatStep1({
  name,
  setName,
  nameInputRef,
  categories,
  handleToggleCategory,
  categorySectionRef,
  city,
  setCity,
  cityOptions,
  citySectionRef,
  district,
  setDistrict,
  districtOptions,
  districtSectionRef,
  priceRange,
  setPriceRange,
  customPriceMin,
  setCustomPriceMin,
  customPriceMax,
  setCustomPriceMax,
  priceSectionRef,
  address,
  setAddress,
  addressInputRef,
  description,
  setDescription,
  latitude,
  setLatitude,
  longitude,
  setLongitude,
  mapSectionRef,
  fieldErrors,
  setFieldErrors,
  showToast,
}) {
  const [isAiDescOpen, setIsAiDescOpen] = useState(false);

  const aiPriceLabel =
    priceRange === 'custom'
      ? resolvePriceRangeLabel('custom', customPriceMin, customPriceMax)
      : PRICE_RANGE_OPTIONS.find((opt) => opt.value === priceRange)?.label || '';

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4]">
        <div>
          <h2 className="text-lg font-bold text-[#242424]">Informasi Tempat &amp; Titik Lokasi</h2>
          <p className="text-xs text-[#6E6E6B]">Pastikan data yang kamu masukkan sesuai kondisi fisik lapangan</p>
        </div>
        <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
          Langkah 1 dari 4
        </span>
      </div>

      <div className="flex flex-col gap-1.5" ref={nameInputRef}>
        <label className="text-xs font-bold text-[#242424] flex items-center justify-between" htmlFor="place-name">
          <span>
            Nama Tempat / Usaha <span className="text-red-500">*</span>
          </span>
          <span className="text-[11px] text-[#6E6E6B] font-normal">{name.length}/60</span>
        </label>
        <input
          id="place-name"
          type="text"
          maxLength={60}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: null }));
          }}
          placeholder="Contoh: Koffie & Co. Workspace, Kopi Siliwangi, Gelora Futsal"
          className={`w-full rounded-xl px-4 py-3 text-sm transition-all focus:outline-none ${
            fieldErrors.name
              ? 'border-2 border-red-500 bg-red-50/60 text-[#242424] ring-2 ring-red-400/20'
              : 'border border-[#E8E8E4] bg-white text-[#242424] focus:border-[#242424] focus:ring-1 focus:ring-[#242424]'
          }`}
        />
        {fieldErrors.name && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2" ref={categorySectionRef}>
        <label className="text-xs font-bold text-[#242424]">
          Kategori Utama <span className="text-red-500">*</span>
        </label>

        <div
          className={`grid grid-cols-2 lg:grid-cols-4 gap-2.5 p-1 rounded-2xl ${
            fieldErrors.categories ? 'border-2 border-red-500 bg-red-50/30' : ''
          }`}
        >
          {CATEGORY_OPTIONS.map((cat) => {
            const isSelected = categories.includes(cat.val);
            return (
              <button
                key={cat.val}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleCategory(cat.val)}
                className={`min-h-[44px] px-3.5 py-3 rounded-2xl cursor-pointer transition-all border flex items-center justify-between gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'bg-[#d4e684]/20 border-[#242424] text-[#242424] shadow-xs'
                    : 'bg-[#F8F8F6] border-[#E8E8E4] text-[#6E6E6B] hover:border-[#242424]'
                }`}
              >
                <span className="text-xs font-bold text-[#242424] leading-snug">
                  {cat.label}
                </span>
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 text-[14px] ${
                    isSelected
                      ? 'bg-[#242424] text-white border-[#242424]'
                      : 'border-[#E8E8E4] bg-white'
                  }`}
                >
                  {isSelected && (
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      check
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        {fieldErrors.categories && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.categories}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5" ref={citySectionRef}>
          <label className="text-xs font-bold text-[#242424]">
            Kota / Wilayah <span className="text-red-500">*</span>
          </label>
          <SearchableSelect
            value={city}
            onChange={(val) => {
              setCity(val);
              setDistrict('');
              if (fieldErrors.city) setFieldErrors((prev) => ({ ...prev, city: null }));
              if (fieldErrors.district) setFieldErrors((prev) => ({ ...prev, district: null }));
            }}
            options={cityOptions}
            placeholder="Pilih Kota / Wilayah"
            searchPlaceholder="Cari wilayah (cth: Kota Bandung, Kab. Bandung)..."
            hasError={Boolean(fieldErrors.city)}
            errorMessage={fieldErrors.city}
          />
        </div>

        <div className="flex flex-col gap-1.5" ref={districtSectionRef}>
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#242424]">
              Kawasan / Kecamatan <span className="text-red-500">*</span>
            </label>
            {!city && (
              <span className="text-[10px] text-[#6E6E6B] font-medium">
                Pilih kota terlebih dahulu
              </span>
            )}
          </div>
          <SearchableSelect
            value={district}
            onChange={(val) => {
              setDistrict(val);
              if (fieldErrors.district) setFieldErrors((prev) => ({ ...prev, district: null }));
            }}
            options={districtOptions}
            placeholder={city ? `Pilih Kawasan di ${city}` : 'Pilih kota/wilayah terlebih dahulu'}
            searchPlaceholder={city ? `Cari kawasan / kecamatan di ${city}...` : 'Pilih kota terlebih dahulu...'}
            disabled={!city}
            hasError={Boolean(fieldErrors.district)}
            errorMessage={fieldErrors.district}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5" ref={priceSectionRef}>
        <label className="text-xs font-bold text-[#242424]" htmlFor="place-price">
          Estimasi Pengeluaran per Menu / Orang <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <select
            id="place-price"
            value={priceRange}
            onChange={(e) => {
              const nextValue = e.target.value;
              setPriceRange(nextValue);
              if (nextValue !== 'custom' && fieldErrors.priceRange) {
                setFieldErrors((prev) => ({ ...prev, priceRange: null }));
              }
            }}
            className="w-full min-h-[44px] appearance-none bg-white text-[#242424] rounded-xl px-4 py-3 text-xs font-medium border border-[#E8E8E4] focus:outline-none focus:border-[#242424] pr-8 cursor-pointer"
          >
            {PRICE_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#6E6E6B] text-[18px]">
            expand_more
          </span>
        </div>

        {priceRange === 'custom' && (
          <div className="mt-1.5 p-3.5 rounded-2xl bg-[#F8F8F6] border border-[#E8E8E4] flex flex-col gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#242424]" htmlFor="place-price-min">
                  Harga Minimal <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-[#6E6E6B] pointer-events-none">
                    Rp
                  </span>
                  <input
                    id="place-price-min"
                    type="text"
                    inputMode="numeric"
                    placeholder="15000"
                    value={customPriceMin}
                    onChange={(e) => {
                      setCustomPriceMin(parsePriceDigits(e.target.value));
                      if (fieldErrors.priceRange) {
                        setFieldErrors((prev) => ({ ...prev, priceRange: null }));
                      }
                    }}
                    className={`w-full min-h-[44px] rounded-xl pl-9 pr-3 py-2.5 text-xs font-medium transition-all focus:outline-none ${
                      fieldErrors.priceRange
                        ? 'border-2 border-red-500 bg-red-50/60 text-[#242424] ring-2 ring-red-400/20'
                        : 'border border-[#E8E8E4] bg-white text-[#242424] focus:border-[#242424] focus:ring-1 focus:ring-[#242424]'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#242424]" htmlFor="place-price-max">
                  Harga Maksimal <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-[#6E6E6B] pointer-events-none">
                    Rp
                  </span>
                  <input
                    id="place-price-max"
                    type="text"
                    inputMode="numeric"
                    placeholder="35000"
                    value={customPriceMax}
                    onChange={(e) => {
                      setCustomPriceMax(parsePriceDigits(e.target.value));
                      if (fieldErrors.priceRange) {
                        setFieldErrors((prev) => ({ ...prev, priceRange: null }));
                      }
                    }}
                    className={`w-full min-h-[44px] rounded-xl pl-9 pr-3 py-2.5 text-xs font-medium transition-all focus:outline-none ${
                      fieldErrors.priceRange
                        ? 'border-2 border-red-500 bg-red-50/60 text-[#242424] ring-2 ring-red-400/20'
                        : 'border border-[#E8E8E4] bg-white text-[#242424] focus:border-[#242424] focus:ring-1 focus:ring-[#242424]'
                    }`}
                  />
                </div>
              </div>
            </div>

            {resolvePriceRangeLabel('custom', customPriceMin, customPriceMax) && (
              <p className="text-[11px] text-[#6E6E6B] font-medium">
                Tampilan rentang harga:{' '}
                <span className="font-bold text-[#242424]">
                  {resolvePriceRangeLabel('custom', customPriceMin, customPriceMax)}
                </span>
              </p>
            )}

            {fieldErrors.priceRange && (
              <p className="text-xs text-red-600 font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                {fieldErrors.priceRange}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5" ref={addressInputRef}>
        <label className="text-xs font-bold text-[#242424]" htmlFor="place-address">
          Alamat Lengkap <span className="text-red-500">*</span>
        </label>
        <textarea
          id="place-address"
          rows={2}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            if (fieldErrors.address) setFieldErrors((prev) => ({ ...prev, address: null }));
          }}
          placeholder="Nama jalan, nomor gedung, lantai, dan patokan agar mudah ditemukan pengunjung..."
          className={`w-full rounded-xl px-4 py-3 text-xs resize-none transition-all focus:outline-none ${
            fieldErrors.address
              ? 'border-2 border-red-500 bg-red-50/60 text-[#242424] ring-2 ring-red-400/20'
              : 'border border-[#E8E8E4] bg-white text-[#242424] focus:border-[#242424] focus:ring-1 focus:ring-[#242424]'
          }`}
        />
        {fieldErrors.address && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.address}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label className="text-xs font-bold text-[#242424] flex items-center gap-2" htmlFor="place-description">
            <span>Deskripsi Singkat &amp; Suasana Tempat (Opsional)</span>
            <span className="text-[11px] text-[#6E6E6B] font-normal tabular-nums">{description.length}/350</span>
          </label>
          {!isAiDescOpen && (
            <AiWriteTriggerButton
              label="Buat dengan AI"
              onClick={() => setIsAiDescOpen(true)}
            />
          )}
        </div>

        {isAiDescOpen ? (
          <AiWritingAssistantBox
            mode="place-description"
            title="Buat Deskripsi Tempat dengan AI"
            currentText={description}
            maxLength={350}
            context={{
              placeName: name || undefined,
              categories: categories.length > 0 ? categories : undefined,
              city: city || undefined,
              district: district || undefined,
              priceRange: aiPriceLabel || undefined,
              address: address || undefined,
            }}
            onApplyDraft={(draft) => {
              setDescription(draft);
              setIsAiDescOpen(false);
              showToast?.('Draf deskripsi AI berhasil diterapkan.');
            }}
            onClose={() => setIsAiDescOpen(false)}
          />
        ) : (
          <textarea
            id="place-description"
            rows={3}
            maxLength={350}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ceritakan suasana, keunggulan kopi/makanan, tipe pengunjung (cocok nugas/santai/meeting), atau hal unik yang wajib dicoba..."
            className="w-full rounded-xl px-4 py-3 text-xs resize-none transition-all border border-[#E8E8E4] bg-white text-[#242424] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#242424]"
          />
        )}
      </div>

      <div ref={mapSectionRef}>
        <InteractiveMapPicker
          variant="preview-modal"
          latitude={latitude}
          longitude={longitude}
          categoryKey={categories[0] || 'nongkrong'}
          hasError={Boolean(fieldErrors.coordinates)}
          errorMessage={fieldErrors.coordinates || ''}
          onToast={showToast}
          onChange={({ latitude: nextLat, longitude: nextLng }) => {
            setLatitude(nextLat);
            setLongitude(nextLng);
            if (fieldErrors.coordinates) {
              setFieldErrors((prev) => ({ ...prev, coordinates: null }));
            }
          }}
        />
      </div>
    </div>
  );
}

