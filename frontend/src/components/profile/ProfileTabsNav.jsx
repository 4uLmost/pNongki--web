import React from 'react';

export const PROFILE_TAB_LABELS = {
  'tempat-saya': 'Tempat Ditambahkan',
  kemitraan: 'Kemitraan',
  'katalog-reward': 'Katalog Reward & Voucer',
  'riwayat-klaim': 'Tiket Hadiah Saya',
  favorit: 'Tempat Favorit',
  aktivitas: 'Riwayat Kontribusi',
};

export default function ProfileTabsNav({
  activeTab,
  onSelectTab,
  setActiveTab,
  myPlacesCount = 0,
  businessClaimsCount = 0,
  hasApprovedClaim = false,
  claimsHistoryCount = 0,
  favoritesCount = 0,
}) {
  const handleSelect = onSelectTab || setActiveTab;

  const tabs = [
    {
      id: 'tempat-saya',
      label: PROFILE_TAB_LABELS['tempat-saya'],
      icon: 'storefront',
      count: myPlacesCount,
    },
    {
      id: 'kemitraan',
      label: PROFILE_TAB_LABELS.kemitraan,
      icon: 'handshake',
      count: businessClaimsCount,
      statusDot: hasApprovedClaim
        ? 'bg-purple-500'
        : businessClaimsCount > 0
          ? 'bg-amber-500'
          : null,
    },
    {
      id: 'katalog-reward',
      label: PROFILE_TAB_LABELS['katalog-reward'],
      icon: 'redeem',
    },
    {
      id: 'riwayat-klaim',
      label: PROFILE_TAB_LABELS['riwayat-klaim'],
      icon: 'confirmation_number',
      count: claimsHistoryCount,
    },
    {
      id: 'favorit',
      label: PROFILE_TAB_LABELS.favorit,
      icon: 'favorite',
      iconClass: 'text-rose-500',
      count: favoritesCount,
    },
    {
      id: 'aktivitas',
      label: PROFILE_TAB_LABELS.aktivitas,
      icon: 'history_edu',
    },
  ];

  return (
    <div id="profile-tabs-section">
      {/* Desktop Horizontal Tabs */}
      <div className="hidden lg:flex items-center gap-1.5 p-1.5 bg-surface-card rounded-2xl border border-border-hairline shadow-2xs overflow-x-auto text-xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect?.(tab.id)}
              className={`px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isActive
                  ? 'bg-inverse-surface text-inverse-on-surface shadow-xs'
                  : 'text-charcoal-subtle hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  !isActive && tab.iconClass ? tab.iconClass : ''
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span>
                {tab.label}
                {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
              </span>
              {tab.statusDot && <span className={`w-2 h-2 rounded-full ${tab.statusDot}`} />}
            </button>
          );
        })}
      </div>

      {/* Mobile Vertical List Menu */}
      <nav
        aria-label="Menu bagian profil"
        className="flex lg:hidden flex-col bg-surface-card rounded-2xl border border-border-hairline shadow-2xs divide-y divide-border-hairline overflow-hidden"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSelect?.(tab.id)}
            className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-container active:bg-surface-container-high transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  tab.iconClass || 'text-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span className="text-sm font-bold text-on-surface truncate">
                {tab.label}
              </span>
            </span>

            <span className="flex items-center gap-2 shrink-0">
              {tab.statusDot && <span className={`w-2 h-2 rounded-full ${tab.statusDot}`} />}
              {typeof tab.count === 'number' && (
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-charcoal-subtle text-xs font-bold border border-border-hairline">
                  {tab.count}
                </span>
              )}
              <span
                className="material-symbols-outlined text-[20px] text-charcoal-subtle"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}
