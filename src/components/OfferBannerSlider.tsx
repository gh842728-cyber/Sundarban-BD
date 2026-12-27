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
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-emerald-200/80 bg-emerald-950 aspect-[16/9] sm:aspect-[21/8] max-h-[360px] w-full group">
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
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-4 sm:p-7">
                <div className="max-w-xl space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/95 text-emerald-950 font-black text-[10px] sm:text-xs shadow-xs">
                    অফার চলছে
                  </span>
                  {banner.title && (
                    <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-white drop-shadow-sm line-clamp-1">
                      {banner.title}
                    </h2>
                  )}
                  {banner.subtitle && (
                    <p className="text-xs sm:text-sm text-emerald-100 font-medium line-clamp-1">
                      {banner.subtitle}
                    </p>
                  )}
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold text-xs shadow-sm transition-transform group-hover:translate-x-0.5">
                      <span>{banner.ctaText || 'অফার দেখুন'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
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
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-xs transition-colors cursor-pointer"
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
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-xs transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="absolute bottom-2.5 right-4 z-20 flex items-center gap-1.5">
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
                    idx === activeIndex ? 'w-6 bg-amber-400' : 'w-2 bg-white/60 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
