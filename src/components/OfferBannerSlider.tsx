import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface OfferBannerSliderProps {
  onOpenOfferPage: (linkedOfferId?: string | null) => void;
}

export const OfferBannerSlider: React.FC<OfferBannerSliderProps> = ({ onOpenOfferPage }) => {
  const { offerBanners, offers, settings, setSelectedCategory } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const activeBanners = useMemo(
    () =>
      (offerBanners || [])
        .filter((b) => b.active && b.imageUrl && b.imageUrl.trim() !== '')
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [offerBanners]
  );

  useEffect(() => {
    if (activeIndex >= activeBanners.length) {
      setActiveIndex(0);
    }
  }, [activeBanners.length, activeIndex]);

  const currentBanner = activeBanners[activeIndex];
  const slideDurationMs = Math.max(2500, ((currentBanner?.autoSlideSec as number) || 5) * 1000);

  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeBanners.length);
    }, slideDurationMs);
    return () => clearInterval(timer);
  }, [activeBanners.length, slideDurationMs, isPaused, activeIndex]);

  if (settings.offerBannerEnabled === false || activeBanners.length === 0) {
    return null;
  }

  const handleBannerClick = (banner: (typeof activeBanners)[number]) => {
    if (banner.linkedOfferId) {
      onOpenOfferPage(banner.linkedOfferId);
      return;
    }
    const anyActiveOffer = offers.some((o) => o.active);
    if (anyActiveOffer) {
      onOpenOfferPage(null);
      return;
    }
    if (banner.targetCategory) {
      setSelectedCategory(banner.targetCategory);
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onOpenOfferPage(null);
  };

  return (
    <section
      className="px-3 sm:px-6 pt-3 sm:pt-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="rounded-3xl overflow-hidden shadow-lg border border-emerald-200/80 bg-emerald-950 w-full group">
        {/* Clean Unobstructed Banner Image Viewport */}
        <div className="relative aspect-[16/9] sm:aspect-[21/7] max-h-[420px] w-full overflow-hidden bg-emerald-950">
          {activeBanners.map((banner, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <div
                key={banner.id}
                onClick={() => handleBannerClick(banner)}
                className={`absolute inset-0 transition-opacity duration-500 cursor-pointer ${
                  isCurrent ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                }`}
              >
                <img
                  src={banner.imageUrl}
                  alt={banner.title || 'SUNDARBAN BD Special Offer'}
                  className="w-full h-full object-cover"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </div>
            );
          })}

          {activeBanners.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous banner"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
                }}
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-xs transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                aria-label="Next banner"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((prev) => (prev + 1) % activeBanners.length);
                }}
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-xs transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>

        {/* Clean Non-Overlapping Info Bar Below Image */}
        {(() => {
          const current = activeBanners[activeIndex] || activeBanners[0];
          if (!current) return null;
          return (
            <div
              onClick={() => handleBannerClick(current)}
              className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white px-3.5 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer border-t border-emerald-700/60"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400 text-emerald-950 font-black text-[10px] shrink-0">
                    অফার চলছে
                  </span>
                  {current.title && (
                    <h2 className="text-sm sm:text-base font-black text-white truncate">
                      {current.title}
                    </h2>
                  )}
                </div>
                {current.subtitle && (
                  <p className="text-[11px] sm:text-xs text-emerald-100/90 truncate">
                    {current.subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {activeBanners.length > 1 && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    {activeBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveIndex(idx);
                        }}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeIndex ? 'w-5 bg-amber-400' : 'w-2 bg-white/40 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs shadow-xs whitespace-nowrap">
                  <span>{current.ctaText || 'অফার দেখুন'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
};
