import React, { useMemo, useState } from 'react';
import { Package, ShoppingCart, Sparkles, ArrowRight, Check } from 'lucide-react';
import { Offer, Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { useActiveStoreTheme } from '../utils/storeTheme';

interface ComboBazaarSectionProps {
  onOpenOfferPage: (offerId?: string) => void;
}

export const ComboBazaarSection: React.FC<ComboBazaarSectionProps> = ({ onOpenOfferPage }) => {
  const { offers, products, settings, addToCart } = useStore();
  const { t } = useLanguage();
  const storeTheme = useActiveStoreTheme();
  const [addedOfferId, setAddedOfferId] = useState<string | null>(null);

  const activeCombos = useMemo(
    () =>
      (offers || [])
        .filter((o) => o && o.active)
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [offers]
  );

  const productsMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      if (p.status !== 'draft' && !p.isHidden) {
        map.set(p.id, p);
      }
    }
    return map;
  }, [products]);

  // Stay cleanly hidden when admin hasn't activated any combo/offer
  if (activeCombos.length === 0) return null;

  const getComboProducts = (offer: Offer): Product[] => {
    if (!Array.isArray(offer.productIds)) return [];
    return offer.productIds
      .map((id) => productsMap.get(id))
      .filter((p): p is Product => Boolean(p));
  };

  const handleAddComboToCart = (offer: Offer, linkedProducts: Product[]) => {
    let added = 0;
    for (const prod of linkedProducts) {
      if (Number(prod.stockQuantity) > 0) {
        addToCart(prod, 1);
        added += 1;
      }
    }
    if (added > 0) {
      setAddedOfferId(offer.id);
      setTimeout(() => setAddedOfferId(null), 2200);
    } else {
      onOpenOfferPage(offer.id);
    }
  };

  const currency = settings.currencySymbol || '৳';

  return (
    <section className="px-3 sm:px-6 my-4" id="combo-bazaar-section">
      <div className="bg-gradient-to-br from-amber-50 via-white to-emerald-50/70 rounded-2xl border border-amber-200/90 shadow-xs p-3.5 sm:p-5 space-y-3.5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-200/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-400 text-gray-950 flex items-center justify-center shrink-0 shadow-2xs">
              <Package className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-gray-900 flex items-center gap-1.5 truncate">
                <span>{t('কম্বো বাজার প্যাক', 'Combo Bazaar Packs')}</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              </h3>
              <p className="text-[10.5px] sm:text-xs text-gray-600 truncate">
                {t(
                  'একসাথে সাজানো সাশ্রয়ী বাজার — ১-ক্লিকেই সব কার্টে নিন',
                  'Curated value bundles — add everything to cart in 1 tap'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenOfferPage()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black shrink-0 cursor-pointer transition-colors"
          >
            <span>{t('সব দেখুন', 'View All')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean Responsive Grid / Horizontal Scroll on Mobile */}
        <div
          className={`flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:overflow-visible ${
            activeCombos.length === 1
              ? 'sm:grid-cols-1'
              : activeCombos.length === 2
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {activeCombos.map((offer) => {
            const linked = getComboProducts(offer);
            const sumRegular = linked.reduce(
              (acc, p) => acc + (Number(p.regularPrice || p.salePrice) || 0),
              0
            );
            const displayOfferPrice =
              offer.offerPrice !== undefined && offer.offerPrice > 0
                ? offer.offerPrice
                : linked.reduce((acc, p) => acc + (Number(p.salePrice) || 0), 0);
            const displayRegularPrice =
              offer.regularPrice !== undefined && offer.regularPrice > displayOfferPrice
                ? offer.regularPrice
                : sumRegular > displayOfferPrice
                ? sumRegular
                : 0;
            const savedAmount =
              displayRegularPrice > displayOfferPrice ? displayRegularPrice - displayOfferPrice : 0;
            const discountPct =
              offer.discountPercent ||
              (savedAmount > 0 && displayRegularPrice > 0
                ? Math.round((savedAmount / displayRegularPrice) * 100)
                : 0);
            const justAdded = addedOfferId === offer.id;

            return (
              <div
                key={offer.id}
                className="min-w-[82vw] max-w-[360px] sm:min-w-0 sm:max-w-none snap-start bg-white rounded-2xl border border-gray-200 hover:border-emerald-300 shadow-2xs overflow-hidden flex flex-col transition-all"
              >
                {/* Top visual row */}
                <div className="flex items-start gap-3 p-3.5 pb-2.5">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-amber-50 border border-amber-200 overflow-hidden shrink-0 flex items-center justify-center relative">
                    {offer.imageUrl ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Package className="w-7 h-7 text-amber-600" />
                    )}
                    {discountPct > 0 && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black shadow">
                        -{discountPct}%
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    {offer.badgeText && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px]">
                        {offer.badgeText}
                      </span>
                    )}
                    <h4 className="font-black text-gray-900 text-sm leading-snug line-clamp-1">
                      {offer.title}
                    </h4>
                    {(offer.subtitle || offer.description) && (
                      <p className="text-[11px] text-gray-600 line-clamp-2 leading-relaxed">
                        {offer.subtitle || offer.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Included Items List (Super clear & easy to scan) */}
                {linked.length > 0 && (
                  <div className="px-3.5 pb-2.5 space-y-1.5">
                    <p className="text-[10.5px] font-bold text-emerald-900">
                      {t(`এই প্যাকে যা থাকছে (${linked.length}টি পণ্য):`, `Includes (${linked.length} items):`)}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {linked.slice(0, 4).map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50/80 border border-emerald-200/70 text-[10.5px] font-semibold text-emerald-950 max-w-full"
                        >
                          <span className="truncate max-w-[130px]">{p.nameBn}</span>
                          <span className="text-emerald-700 font-bold shrink-0">
                            {currency}{p.salePrice}
                          </span>
                        </span>
                      ))}
                      {linked.length > 4 && (
                        <span className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[10px] font-bold">
                          +{linked.length - 4}টি আরও
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Bottom Price & Action Bar */}
                <div className="mt-auto px-3.5 py-2.5 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-black text-emerald-900 tabular-nums">
                        {currency}{displayOfferPrice}
                      </span>
                      {displayRegularPrice > 0 && (
                        <span className="text-[11px] text-gray-400 line-through tabular-nums">
                          {currency}{displayRegularPrice}
                        </span>
                      )}
                    </div>
                    {savedAmount > 0 && (
                      <p className="text-[10px] font-bold text-rose-600">
                        সাশ্রয় {currency}{savedAmount}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenOfferPage(offer.id)}
                      className="px-2.5 py-2 rounded-xl bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 text-[11px] font-bold cursor-pointer"
                    >
                      {t('বিস্তারিত', 'View')}
                    </button>
                    {linked.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleAddComboToCart(offer, linked)}
                        className={`px-3 py-2 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors shadow-2xs ${
                          justAdded
                            ? 'bg-emerald-600 text-white'
                            : `bg-gradient-to-r ${storeTheme.config.gradient} text-white hover:opacity-95`
                        }`}
                      >
                        {justAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t('যোগ হয়েছে', 'Added')}</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5 text-amber-300" />
                            <span>{t('কার্টে নিন', 'Add Pack')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
