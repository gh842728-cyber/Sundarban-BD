import React, { useMemo, useState } from 'react';
import { Package, ShoppingCart, Sparkles, ArrowRight, Check, Truck, Zap, Clock } from 'lucide-react';
import { Offer, Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { useActiveStoreTheme } from '../utils/storeTheme';
import { buildComboProduct, getComboBreakdown } from '../utils/comboUtils';

interface ComboBazaarSectionProps {
  onOpenOfferPage: (offerId?: string) => void;
  onDirectOrder?: (product: Product, quantity?: number) => void;
}

export const ComboBazaarSection: React.FC<ComboBazaarSectionProps> = ({
  onOpenOfferPage,
  onDirectOrder,
}) => {
  const { offers, products, settings, addToCart } = useStore();
  const { t } = useLanguage();
  const storeTheme = useActiveStoreTheme();
  const [addedOfferId, setAddedOfferId] = useState<string | null>(null);

  const activeCombos = useMemo(
    () =>
      (offers || [])
        .filter((o) => {
          if (!o || !o.active) return false;
          const bd = getComboBreakdown(o, products);
          return !bd.isExpired;
        })
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [offers, products]
  );

  // Stay cleanly hidden when admin hasn't activated any combo/offer
  if (activeCombos.length === 0) return null;

  const currency = settings.currencySymbol || '৳';

  const handleAddComboToCart = (offer: Offer) => {
    const bundleProd = buildComboProduct(offer, products);
    addToCart(bundleProd, 1);
    setAddedOfferId(offer.id);
    setTimeout(() => setAddedOfferId(null), 2200);
  };

  const handleDirectOrderCombo = (offer: Offer) => {
    const bundleProd = buildComboProduct(offer, products);
    if (onDirectOrder) {
      onDirectOrder(bundleProd, 1);
    } else {
      addToCart(bundleProd, 1);
      onOpenOfferPage(offer.id);
    }
  };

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
                  'একসাথে সাজানো সাশ্রয়ী কম্বো — ১ ক্লিকেই পুরো প্যাক একসাথে অর্ডার করুন',
                  'Curated value bundles — order the full pack together in 1 tap'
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

        {/* Responsive Grid / Horizontal Scroll on Mobile */}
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
            const bd = getComboBreakdown(offer, products);
            const justAdded = addedOfferId === offer.id;
            const coverImg = offer.imageUrl || bd.items[0]?.imageUrl || '';

            return (
              <div
                key={offer.id}
                className="min-w-[84vw] max-w-[380px] sm:min-w-0 sm:max-w-none snap-start bg-white rounded-2xl border border-gray-200 hover:border-emerald-300 shadow-2xs overflow-hidden flex flex-col transition-all"
              >
                {/* Top visual row */}
                <div
                  onClick={() => onOpenOfferPage(offer.id)}
                  className="flex items-start gap-3 p-3.5 pb-2.5 cursor-pointer"
                >
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl bg-amber-50 border border-amber-200 overflow-hidden shrink-0 flex items-center justify-center relative">
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={offer.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Package className="w-7 h-7 text-amber-600" />
                    )}
                    {bd.discountPercent > 0 && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black shadow">
                        -{bd.discountPercent}%
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1">
                      {offer.badgeText && (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px]">
                          {offer.badgeText}
                        </span>
                      )}
                      {bd.freeDelivery && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-teal-100 text-teal-900 font-black text-[10px]">
                          <Truck className="w-2.5 h-2.5" />
                          <span>{t('ফ্রি ডেলিভারি', 'Free Delivery')}</span>
                        </span>
                      )}
                      {bd.daysLeft !== null && bd.daysLeft > 0 && bd.daysLeft <= 14 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
                          <Clock className="w-2.5 h-2.5" />
                          <span>{bd.daysLeft} দিন বাকি</span>
                        </span>
                      )}
                    </div>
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

                {/* Included Items List (Both Store Products & Custom Items with Separate Photos!) */}
                {bd.items.length > 0 && (
                  <div className="px-3.5 pb-2.5 space-y-1.5">
                    <p className="text-[10.5px] font-bold text-emerald-900">
                      {t(
                        `এই কম্বো প্যাকে যা থাকছে (${bd.itemCount}টি আইটেম):`,
                        `Inside this pack (${bd.itemCount} items):`
                      )}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {bd.items.slice(0, 4).map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center gap-1.5 p-1 rounded-lg bg-emerald-50/70 border border-emerald-200/70 min-w-0"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-7 h-7 rounded-md object-cover border border-white shrink-0"
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1 text-[10px] leading-tight">
                            <p className="font-bold text-emerald-950 truncate">{item.name}</p>
                            <p className="text-emerald-700 font-semibold truncate">
                              ×{item.quantity} {item.isCustom && item.unitLabel ? `(${item.unitLabel})` : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {bd.items.length > 4 && (
                      <button
                        type="button"
                        onClick={() => onOpenOfferPage(offer.id)}
                        className="text-[10.5px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        + আরও {bd.items.length - 4}টি পণ্য দেখুন →
                      </button>
                    )}
                  </div>
                )}

                {/* Bottom Price & Direct Combo Order Bar */}
                <div className="mt-auto px-3.5 py-2.5 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-black text-emerald-900 tabular-nums">
                        {currency}{bd.packPrice}
                      </span>
                      {bd.compareAtPrice > bd.packPrice && (
                        <span className="text-[11px] text-gray-400 line-through tabular-nums">
                          {currency}{bd.compareAtPrice}
                        </span>
                      )}
                    </div>
                    {bd.savedAmount > 0 ? (
                      <p className="text-[10px] font-bold text-rose-600">
                        সাশ্রয় {currency}{bd.savedAmount}
                      </p>
                    ) : bd.freeDelivery ? (
                      <p className="text-[10px] font-bold text-teal-700">
                        ডেলিভারি সম্পূর্ণ ফ্রি!
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={bd.hasOutOfStock}
                      onClick={() => handleAddComboToCart(offer)}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 ${
                        justAdded
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                      }`}
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('যোগ হয়েছে', 'Added')}</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>{t('কার্টে নিন', 'Cart')}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={bd.hasOutOfStock}
                      onClick={() => handleDirectOrderCombo(offer)}
                      className={`px-3 py-2 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition-opacity shadow-2xs disabled:opacity-40 bg-gradient-to-r ${storeTheme.config.gradient} text-white hover:opacity-95`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      <span>{bd.hasOutOfStock ? 'স্টক শেষ' : t('অর্ডার করুন', 'Order')}</span>
                    </button>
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
