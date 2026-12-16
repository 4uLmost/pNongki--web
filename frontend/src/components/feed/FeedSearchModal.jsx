import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';

function PlaceThumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-11 h-11 rounded-xl bg-surface-container flex items-center justify-center shrink-0 border border-border-hairline">
        <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
          local_cafe
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={44}
      height={44}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-xl object-cover shrink-0 bg-surface-container border border-border-hairline"
    />
  );
}

function FeedSearchBody({
  initialQuery,
  isDesktop,
  posts,
  allPlaces,
  popularPlacesList,
  partnerPlacesList,
  onSubmitQuery,
  onSelectPost,
  onSelectPlace,
  onNavigate,
  onClose,
}) {
  const inputRef = useRef(null);
  const [draftQuery, setDraftQuery] = useState(initialQuery || '');
  const [remotePosts, setRemotePosts] = useState([]);
  const [isSearchingPosts, setIsSearchingPosts] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const trimmedQuery = draftQuery.trim();

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingPosts(true);
      setSearchError('');
      try {
        const res = await api.getPosts({
          page: 1,
          limit: 5,
          search: trimmedQuery,
        });
        if (!cancelled) {
          setRemotePosts(Array.isArray(res?.data) ? res.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setRemotePosts([]);
          setSearchError(err?.message || 'Gagal memuat saran utas.');
        }
      } finally {
        if (!cancelled) {
          setIsSearchingPosts(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const suggestedPosts = useMemo(() => {
    if (!trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    const localMatches = (Array.isArray(posts) ? posts : []).filter((p) => {
      const contentMatch = p.content && p.content.toLowerCase().includes(q);
      const authorMatch = p.author?.name && p.author.name.toLowerCase().includes(q);
      const placeMatch = p.taggedPlace?.name && p.taggedPlace.name.toLowerCase().includes(q);
      return Boolean(contentMatch || authorMatch || placeMatch);
    });

    const merged = [];
    const seen = new Set();
    const sourceList = trimmedQuery.length >= 2 ? [...remotePosts, ...localMatches] : localMatches;
    for (const item of sourceList) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
      if (merged.length >= 5) break;
    }
    return merged;
  }, [trimmedQuery, posts, remotePosts]);

  const suggestedPlaces = useMemo(() => {
    if (!trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    return (Array.isArray(allPlaces) ? allPlaces : [])
      .filter((p) => {
        const nameMatch = p.name && p.name.toLowerCase().includes(q);
        const addrMatch = p.address && p.address.toLowerCase().includes(q);
        const cityMatch = (p.city || p.location) && (p.city || p.location).toLowerCase().includes(q);
        return Boolean(nameMatch || addrMatch || cityMatch);
      })
      .slice(0, 5);
  }, [trimmedQuery, allPlaces]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitQuery(trimmedQuery);
    onClose();
  };

  return (
    <div
      className={
        isDesktop
          ? 'w-[min(42rem,calc(100%-2rem))] rounded-3xl bg-surface-card border border-border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[min(78dvh,640px)] text-on-surface animate-in fade-in zoom-in-95 duration-150'
          : 'w-full h-full bg-surface-card flex flex-col text-on-surface'
      }
      onClick={(e) => e.stopPropagation()}
    >
      <form
        onSubmit={handleSubmit}
        className="px-3 sm:px-4 py-2.5 border-b border-border-hairline flex items-center gap-2 shrink-0 bg-surface-card"
      >
        {!isDesktop && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Kembali ke Feeds"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-surface-container text-on-surface cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
          </button>
        )}

        <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-2xl bg-surface-container-low border border-border-hairline focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0" aria-hidden="true">
            search
          </span>
          <input
            ref={inputRef}
            type="text"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder="Cari utas, spot, atau topik..."
            aria-label="Kata kunci pencarian Feeds"
            className="w-full bg-transparent text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none font-medium"
          />
          {draftQuery && (
            <button
              type="button"
              onClick={() => {
                setDraftQuery('');
                setRemotePosts([]);
                inputRef.current?.focus();
              }}
              aria-label="Hapus ketikan"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full text-charcoal-subtle hover:text-on-surface cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cancel</span>
            </button>
          )}
        </div>

        {isDesktop && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-surface-container text-charcoal-subtle hover:text-on-surface cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        )}
      </form>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-5">
        {!trimmedQuery ? (
          <>
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-border-hairline">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    trending_up
                  </span>
                  <h3 className="font-bold text-xs uppercase tracking-wide text-on-surface">
                    Tempat Populer
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate?.('explore');
                  }}
                  className="min-h-[36px] px-2 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  Lihat Semua
                </button>
              </div>

              {popularPlacesList.length === 0 ? (
                <p className="text-xs text-charcoal-subtle py-2">
                  Belum ada data tempat populer.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border-hairline/60">
                  {popularPlacesList.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onSelectPlace) {
                          onSelectPlace(place);
                        } else {
                          onNavigate?.('detail', { place });
                        }
                      }}
                      className="w-full min-h-[56px] py-2.5 flex items-center gap-3 hover:bg-surface-container-low rounded-xl px-2 text-left transition-colors cursor-pointer group"
                    >
                      <PlaceThumbnail src={place.imageUrl || place.image} alt={place.name} />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary truncate">
                          {place.name}
                        </h4>
                        <p className="text-[11px] text-charcoal-subtle truncate mt-0.5">
                          {place.address ? place.address.split(',')[0] : (place.location || place.city || 'Bandung')}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-on-surface">
                            <span className="material-symbols-outlined text-[13px] text-amber-500 fill-1" aria-hidden="true">
                              star
                            </span>
                            {Number(place.rating) > 0 ? Number(place.rating).toFixed(1) : '0'}
                          </span>
                          <span className="text-[10px] text-charcoal-subtle">
                            • {place.category || 'Nongkrong'}
                          </span>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-border-hairline">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    verified
                  </span>
                  <h3 className="font-bold text-xs uppercase tracking-wide text-on-surface">
                    Mitra Resmi pNongki
                  </h3>
                </div>
              </div>

              {partnerPlacesList.length === 0 ? (
                <p className="text-xs text-charcoal-subtle py-2">
                  Belum ada mitra resmi terdaftar.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {partnerPlacesList.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onSelectPlace) {
                          onSelectPlace(place);
                        } else {
                          onNavigate?.('detail', { place });
                        }
                      }}
                      className="w-full min-h-[64px] p-3 rounded-2xl bg-surface-container-low/70 hover:bg-surface-container transition-colors border border-border-hairline/80 cursor-pointer group flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <PlaceThumbnail src={place.imageUrl || place.image} alt={place.name} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <h4 className="text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary truncate">
                              {place.name}
                            </h4>
                            <span className="material-symbols-outlined text-[13px] text-primary shrink-0" aria-hidden="true">
                              check_circle
                            </span>
                          </div>
                          <p className="text-[11px] text-charcoal-subtle truncate mt-0.5">
                            {place.city || place.location || 'Bandung'} • {place.openStatus || 'Buka'}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-primary flex items-center gap-0.5 text-[11px] shrink-0">
                        <span>Lihat Spot</span>
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              onClick={() => {
                onSubmitQuery(trimmedQuery);
                onClose();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-primary-container/50 hover:bg-primary-container text-on-primary-fixed font-bold text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">search</span>
                <span className="truncate">Cari &ldquo;{trimmedQuery}&rdquo; di linimasa Feeds</span>
              </span>
              <span className="text-[10px] font-extrabold uppercase shrink-0">Enter</span>
            </button>

            {searchError && (
              <p className="text-xs text-error font-semibold px-1">{searchError}</p>
            )}

            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle">
                  Utas Feeds Terkait
                </h3>
                {isSearchingPosts && (
                  <span className="text-[11px] text-charcoal-subtle">Mencari...</span>
                )}
              </div>

              {suggestedPosts.length === 0 ? (
                <p className="text-xs text-charcoal-subtle py-1">
                  {isSearchingPosts ? 'Memuat saran utas...' : 'Tidak ada utas yang cocok dengan kata kunci ini.'}
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border-hairline/60">
                  {suggestedPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectPost(post);
                      }}
                      className="w-full min-h-[52px] py-2.5 px-2 rounded-xl hover:bg-surface-container-low text-left flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-on-surface truncate">
                            {post.author?.name || 'Pengguna pNongki'}
                          </span>
                          <span className="text-[10px] text-charcoal-subtle shrink-0">
                            {post.timeAgo}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5">
                          {post.content}
                        </p>
                      </div>
                      <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0 mt-1" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle">
                Tempat &amp; Kafe
              </h3>
              {suggestedPlaces.length === 0 ? (
                <p className="text-xs text-charcoal-subtle py-1">
                  Tidak ada tempat yang cocok.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-border-hairline/60">
                  {suggestedPlaces.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onSelectPlace) {
                          onSelectPlace(place);
                        } else {
                          onNavigate?.('detail', { place });
                        }
                      }}
                      className="w-full min-h-[52px] py-2.5 px-2 rounded-xl hover:bg-surface-container-low text-left flex items-center gap-3 cursor-pointer"
                    >
                      <PlaceThumbnail src={place.imageUrl || place.image} alt={place.name} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-on-surface truncate">{place.name}</p>
                        <p className="text-[11px] text-charcoal-subtle truncate">
                          {place.address || place.location || place.city}
                        </p>
                      </div>
                      <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FeedSearchModal({
  isOpen,
  initialQuery = '',
  posts = [],
  allPlaces = [],
  popularPlacesList = [],
  partnerPlacesList = [],
  onSubmitQuery,
  onSelectPost,
  onSelectPlace,
  onNavigate,
  onClose,
}) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Feeds Komunitas"
      onClick={isDesktop ? onClose : undefined}
      className={
        isDesktop
          ? 'fixed inset-0 z-55 bg-black/45 backdrop-blur-xs flex items-start justify-center pt-16 px-4'
          : 'fixed inset-0 z-55 bg-surface-card flex flex-col'
      }
    >
      <FeedSearchBody
        initialQuery={initialQuery}
        isDesktop={isDesktop}
        posts={posts}
        allPlaces={allPlaces}
        popularPlacesList={popularPlacesList}
        partnerPlacesList={partnerPlacesList}
        onSubmitQuery={onSubmitQuery}
        onSelectPost={onSelectPost}
        onSelectPlace={onSelectPlace}
        onNavigate={onNavigate}
        onClose={onClose}
      />
    </div>
  );
}
