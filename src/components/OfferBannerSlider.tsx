import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useActiveStoreTheme } from '../utils/storeTheme';
import { Product } from '../types';

interface OfferBannerSliderProps {
  onOpenOfferPage: (linkedOfferId?: string | null) => void;
  onViewProduct?: (product: Product) => void;
  embedded?: boolean;
}

export const OfferBannerSlider: React.FC<OfferBannerSliderProps> = ({
  onOpenOfferPage,
  onViewProduct,
  embedded = false,
}) => {
  const { offerBanners, offers, products, services, settings, setSelectedCategory } = useStore();
  const storeTheme = useActiveStoreTheme();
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
    // 1. Linked Service or Services Section
    if (banner.linkedServiceId) {
      document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    // 2. Linked Combo / Offer
    if (banner.linkedOfferId) {
      onOpenOfferPage(banner.linkedOfferId);
      return;
    }

    // 3. Linked Specific Product(s)
    if (Array.isArray(banner.productIds) && banner.productIds.length > 0) {
      const targetProd = products.find((p) => p.id === banner.productIds![0] && !p.isHidden);
      if (targetProd && onViewProduct) {
        onViewProduct(targetProd);
        return;
      }
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // 4. Target Category
    if (banner.targetCategory) {
      setSelectedCategory(banner.targetCategory);
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // 5. Fallback: active offers page or products section
    const anyActiveOffer = offers.some((o) => o.active);
    if (anyActiveOffer) {
      onOpenOfferPage(null);
      return;
    }
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      className={embedded ? 'w-full h-full flex flex-col' : 'px-3 sm:px-6 pt-3 sm:pt-4'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className={`overflow-hidden border border-black/10 bg-gray-950 w-full group flex flex-col ${
          embedded ? 'rounded-xl h-full shadow-sm' : 'rounded-2xl shadow-md'
        }`}
      >
        {/* Clean Unobstructed Banner Image Viewport */}
        <div
          className={`relative w-full overflow-hidden bg-gray-950 ${
            embedded
              ? 'aspect-[16/8.5] sm:aspect-[21/7] max-h-[380px]'
              : 'aspect-[16/9] sm:aspect-[21/7] max-h-[420px]'
          }`}
        >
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
                  className="w-full h-full object-contain sm:object-cover bg-slate-900"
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
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-black/50 hover:bg-black/75 text-white backdrop-blur-xs transition-colors cursor-pointer"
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
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-black/50 hover:bg-black/75 text-white backdrop-blur-xs transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>

        {/* Clean Non-Overlapping Info Bar Below Image (Festival-Themed!) */}
        {(() => {
          const current = activeBanners[activeIndex] || activeBanners[0];
          if (!current) return null;
          return (
            <div
              onClick={() => handleBannerClick(current)}
              className={`bg-gradient-to-r ${storeTheme.config.gradient} text-white px-3.5 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer border-t border-white/15`}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded ${storeTheme.config.badgeBg} font-black text-[10px] shrink-0`}
                  >
                    {current.badgeText
                      ? current.badgeText
                      : current.linkedServiceId
                      ? services.find((sv) => sv.id === current.linkedServiceId)?.title
                        ? 'বিশেষ সার্ভিস'
                        : 'সার্ভিসসমূহ'
                      : current.linkedOfferId
                      ? 'কম্বো অফার'
                      : current.productIds && current.productIds.length > 0
                      ? 'বিশেষ পণ্য'
                      : storeTheme.isFestivalActive
                      ? storeTheme.festivalLabel
                      : 'অফার চলছে'}
                  </span>
                  {current.title && (
                    <h2 className="text-xs sm:text-sm font-black text-white truncate">
                      {current.title}
                    </h2>
                  )}
                </div>
                {current.subtitle && (
                  <p className="text-[11px] text-white/85 truncate">{current.subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeBanners.length > 1 && (
                  <div className="hidden sm:flex items-center gap-1">
                    {activeBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveIndex(idx);
                        }}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === activeIndex ? 'w-4 bg-amber-300' : 'w-1.5 bg-white/45 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${storeTheme.config.badgeBg} font-black text-[10px] sm:text-[11px] shadow-xs whitespace-nowrap max-w-[130px] sm:max-w-none`}
                >
                  <span className="truncate">{current.ctaText || 'অফার দেখুন'}</span>
                  <ArrowRight className="w-3 h-3 shrink-0" />
                </span>
              </div>
            </div>
          );
        })()}
      </div>
    </section>
  );
};
