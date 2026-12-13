import React from 'react';

const MENU_PAGE_SIZE = 6;
const FALLBACK_MENU_IMAGE =
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';

export default function DetailMenuTab({
  currentPlace,
  selectedMenuCategory,
  setSelectedMenuCategory,
  menuPage = 1,
  setMenuPage,
  filteredMenuItems = [],
  dynamicMenuBookPhotos = [],
  openLightboxWithIndex,
  openLightboxWithImage,
}) {
  const allCategories = Array.from(
    new Set(
      (Array.isArray(currentPlace?.menus) ? currentPlace.menus : [])
        .map((m) => m.category)
        .filter(Boolean),
    ),
  );

  const categoryLabelMap = {
    kopi: 'Kopi & Minuman',
    makanan: 'Makanan Utama',
    pastry: 'Pastry & Cemilan',
  };

  const totalPages = Math.max(1, Math.ceil(filteredMenuItems.length / MENU_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, menuPage), totalPages);
  const startIdx = (safePage - 1) * MENU_PAGE_SIZE;
  const paginatedMenuItems = filteredMenuItems.slice(startIdx, startIdx + MENU_PAGE_SIZE);
  const recommendedMenuText = currentPlace?.recommendedMenu || currentPlace?.recommended_menu;

  const handleImageError = (e) => {
    if (e.currentTarget.src !== FALLBACK_MENU_IMAGE) {
      e.currentTarget.src = FALLBACK_MENU_IMAGE;
    }
  };

  return (
    <div className="bg-surface-card rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">menu_book</span>
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-on-surface">Daftar Menu</h2>
            <p className="text-xs text-charcoal-subtle">Harga dan ketersediaan menu diperbarui oleh pengelola tempat</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-6">
          {allCategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedMenuCategory('all');
                  setMenuPage(1);
                }}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  selectedMenuCategory === 'all'
                    ? 'bg-inverse-surface text-inverse-on-surface font-bold'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
              >
                Semua Menu
              </button>
              {allCategories.map((catKey) => (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => {
                    setSelectedMenuCategory(catKey);
                    setMenuPage(1);
                  }}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer capitalize shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    selectedMenuCategory === catKey
                      ? 'bg-inverse-surface text-inverse-on-surface font-bold'
                      : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                  }`}
                >
                  {categoryLabelMap[catKey] || catKey}
                </button>
              ))}
            </div>
          )}

          <div className="bg-surface-container-low rounded-xl p-4 md:p-5 flex flex-col gap-3 border border-border-hairline">
            <div className="flex items-center justify-between pb-2 border-b border-border-hairline flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">
                  Daftar Menu Pilihan
                </h3>
                {recommendedMenuText && (
                  <span className="text-[11px] font-semibold bg-primary-container text-on-primary-fixed px-2.5 py-0.5 rounded-full">
                    Andalan: {recommendedMenuText}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-charcoal-subtle">
                {filteredMenuItems.length} Menu Ditampilkan
              </span>
            </div>

            {paginatedMenuItems.length === 0 ? (
              <div className="p-8 border border-dashed border-border-hairline rounded-2xl bg-surface-card text-center flex flex-col items-center justify-center">
                <span className="material-symbols-outlined text-[36px] text-charcoal-subtle mb-2" aria-hidden="true">restaurant_menu</span>
                <p className="text-xs font-semibold text-on-surface">Belum ada daftar menu khusus yang diunggah.</p>
                <p className="text-[11px] text-charcoal-subtle mt-1">Pengelola tempat belum mengunggah rincian menu ke sistem.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedMenuItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-4 pb-2.5 ${
                      idx !== paginatedMenuItems.length - 1 ? 'border-b border-border-hairline/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.image ? (
                        <button
                          type="button"
                          onClick={() => openLightboxWithImage && openLightboxWithImage(item.image)}
                          aria-label={`Perbesar foto ${item.name}`}
                          className="relative group/thumb cursor-pointer shrink-0 rounded-xl overflow-hidden w-14 h-14 border border-border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Klik untuk memperbesar foto menu"
                        >
                          <img
                            alt={item.name}
                            width={56}
                            height={56}
                            loading="lazy"
                            decoding="async"
                            onError={handleImageError}
                            className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform duration-300"
                            src={item.image}
                          />
                          <div className="absolute inset-0 bg-black/45 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">zoom_in</span>
                          </div>
                        </button>
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-surface-container flex items-center justify-center text-charcoal-subtle shrink-0 border border-border-hairline">
                          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                            {item.category === 'makanan' ? 'lunch_dining' : item.category === 'pastry' ? 'bakery_dining' : 'local_cafe'}
                          </span>
                        </div>
                      )}
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-on-surface">{item.name}</span>
                          {item.tag && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                item.tagType === 'primary'
                                  ? 'bg-primary-container text-on-primary-fixed'
                                  : item.tagType === 'success'
                                  ? 'bg-status-open/15 text-status-open'
                                  : 'bg-surface-container text-on-surface'
                              }`}
                            >
                              {item.tag}
                            </span>
                          )}
                        </div>
                        {item.desc ? (
                          <span className="text-xs text-charcoal-subtle line-clamp-1">{item.desc}</span>
                        ) : null}
                      </div>
                    </div>
                    {item.price ? (
                      <span className="text-sm font-bold text-on-surface shrink-0">{item.price}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="bg-surface-card rounded-xl p-3 border border-border-hairline flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-charcoal-subtle">
                Menampilkan <strong className="text-on-surface font-semibold">{startIdx + 1}-{Math.min(startIdx + MENU_PAGE_SIZE, filteredMenuItems.length)}</strong> dari{' '}
                <strong className="text-on-surface font-semibold">{filteredMenuItems.length}</strong> menu
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Halaman menu sebelumnya"
                  disabled={safePage <= 1}
                  onClick={() => setMenuPage((p) => Math.max(1, p - 1))}
                  className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-charcoal-subtle hover:bg-surface-container transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setMenuPage(pageNum)}
                    aria-current={safePage === pageNum ? 'page' : undefined}
                    className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      safePage === pageNum
                        ? 'bg-inverse-surface text-inverse-on-surface'
                        : 'hover:bg-surface-container text-on-surface'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Halaman menu selanjutnya"
                  disabled={safePage >= totalPages}
                  onClick={() => setMenuPage((p) => Math.min(totalPages, p + 1))}
                  className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">photo_camera</span>
              Buku Menu Fisik
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {dynamicMenuBookPhotos.length === 0 ? (
              <div className="p-8 border border-dashed border-border-hairline rounded-2xl bg-surface-card text-center flex flex-col items-center justify-center">
                <span className="material-symbols-outlined text-[32px] text-charcoal-subtle mb-1" aria-hidden="true">photo_camera</span>
                <p className="text-xs font-semibold text-on-surface">Buku menu fisik belum tersedia.</p>
                <p className="text-[11px] text-charcoal-subtle mt-0.5">Belum ada foto lembar buku menu yang diunggah.</p>
              </div>
            ) : (
              dynamicMenuBookPhotos.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => (openLightboxWithImage ? openLightboxWithImage(book.image) : openLightboxWithIndex(0))}
                  aria-label={`Perbesar ${book.title}`}
                  className="relative text-left rounded-2xl overflow-hidden bg-surface-container shadow-2xs group border border-border-hairline cursor-pointer aspect-[16/10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <img
                    alt={book.title}
                    width={640}
                    height={400}
                    loading="lazy"
                    decoding="async"
                    onError={handleImageError}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    src={book.image}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-75 group-hover:opacity-60 transition-opacity pointer-events-none" />
                  <div className="absolute top-3 left-3">
                    <span className="bg-black/70 text-white px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-white/15">
                      {book.title}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between pointer-events-none">
                    <div className="text-white flex flex-col">
                      <span className="text-xs font-bold drop-shadow-sm">{book.caption}</span>
                      <span className="text-[11px] text-white/90">{book.sub}</span>
                    </div>
                    <span className="bg-black/70 text-white px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border border-white/15">
                      <span className="material-symbols-outlined text-[15px] text-primary-container" aria-hidden="true">fullscreen</span>
                      Perbesar
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
