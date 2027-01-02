import React, { useMemo, useState } from 'react';
import {
  X,
  Tag,
  ShoppingCart,
  Zap,
  Sparkles,
  ArrowLeft,
  Package,
  Truck,
  Check,
  Clock,
} from 'lucide-react';
import { Offer, Product } from '../types';
import { useStore } from '../context/StoreContext';
import { buildComboProduct, getComboBreakdown } from '../utils/comboUtils';

interface OfferShowcasePageProps {
  isOpen: boolean;
  initialOfferId?: string | null;
  onClose: () => void;
  onDirectOrder: (
    product: Product,
    quantity?: number,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onViewDetails: (product: Product) => void;
}

export const OfferShowcasePage: React.FC<OfferShowcasePageProps> = ({
  isOpen,
  initialOfferId,
  onClose,
  onDirectOrder,
  onViewDetails,
}) => {
  const { offers, products, settings, addToCart } = useStore();
  const [addedComboId, setAddedComboId] = useState<string | null>(null);
  const currency = settings.currencySymbol || '৳';

  // Only show currently ACTIVE, non-expired offers
  const activeOffers = useMemo(() => {
    const list = (offers || [])
      .filter((o) => {
        if (!o || !o.active) return false;
        const bd = getComboBreakdown(o, products);
        return !bd.isExpired;
      })
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));

    if (initialOfferId) {
      const idx = list.findIndex((o) => o.id === initialOfferId);
      if (idx > 0) {
        const picked = list[idx];
        return [picked, ...list.filter((o) => o.id !== initialOfferId)];
      }
    }
    return list;
  }, [offers, products, initialOfferId]);

  if (!isOpen) return null;

  const handleAddCombo = (offer: Offer) => {
    const bundleProd = buildComboProduct(offer, products);
    addToCart(bundleProd, 1);
    setAddedComboId(offer.id);
    setTimeout(() => setAddedComboId(null), 2200);
  };

  const handleDirectOrderCombo = (offer: Offer) => {
    const bundleProd = buildComboProduct(offer, products);
    onClose();
    onDirectOrder(bundleProd, 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-50 flex flex-col overflow-hidden animate-in fade-in"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white px-4 sm:px-6 py-3.5 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="ফিরে যান"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base sm:text-xl font-black flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-300" />
              <span>কম্বো বাজার ও বিশেষ অফার — SUNDARBAN BD</span>
            </h1>
            <p className="text-[11px] sm:text-xs text-emerald-200">
              একসাথে সাজানো কম্বো প্যাক ১ ক্লিকেই অর্ডার করুন অথবা আলাদা পণ্য বেছে নিন
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">হোমপেজে ফিরুন</span>
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
        <div className="w-full max-w-6xl mx-auto space-y-6">
          {activeOffers.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-200 shadow-xs space-y-3 max-w-lg mx-auto my-8">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Tag className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-black text-gray-900">
                এই মুহূর্তে কোনো কম্বো বা বিশেষ অফার চালু নেই
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                খুব শীঘ্রই নতুন আকর্ষণীয় কম্বো যুক্ত করা হবে। আমাদের নিয়মিত পণ্যসমূহ দেখতে হোমপেজে ফিরে যান।
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer"
              >
                সকল পণ্য দেখুন ➔
              </button>
            </div>
          ) : (
            activeOffers.map((offer) => {
              const bd = getComboBreakdown(offer, products);
              const coverImg = offer.imageUrl || bd.items[0]?.imageUrl || '';
              const justAdded = addedComboId === offer.id;

              return (
                <section
                  key={offer.id}
                  className={`bg-white rounded-3xl overflow-hidden border shadow-sm ${
                    initialOfferId === offer.id
                      ? 'border-amber-400 ring-2 ring-amber-300/60'
                      : 'border-emerald-100'
                  }`}
                >
                  {/* Offer / Combo Hero Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-12 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white">
                    {coverImg && (
                      <div className="md:col-span-5 aspect-video md:aspect-auto bg-black/20 overflow-hidden">
                        <img
                          src={coverImg}
                          alt={offer.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div
                      className={`${
                        coverImg ? 'md:col-span-7' : 'md:col-span-12'
                      } p-5 sm:p-7 flex flex-col justify-center space-y-3`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-amber-400 text-emerald-950 font-black text-xs">
                          {offer.badgeText || 'কম্বো প্যাক'}
                        </span>
                        {bd.discountPercent > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-black text-xs">
                            -{bd.discountPercent}% ছাড়
                          </span>
                        )}
                        {bd.freeDelivery && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-400 text-emerald-950 font-black text-xs">
                            <Truck className="w-3.5 h-3.5" />
                            <span>ফ্রি ডেলিভারি</span>
                          </span>
                        )}
                        {bd.daysLeft !== null && bd.daysLeft > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-amber-200 font-bold text-xs">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{bd.daysLeft} দিন বাকি</span>
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white">
                        {offer.title}
                      </h2>

                      {offer.subtitle && (
                        <p className="text-xs sm:text-sm text-amber-200 font-bold">{offer.subtitle}</p>
                      )}

                      {offer.description && (
                        <p className="text-xs sm:text-sm text-emerald-100 whitespace-pre-line leading-relaxed">
                          {offer.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-baseline gap-3 pt-1">
                        <span className="text-2xl sm:text-3xl font-black text-amber-300 tabular-nums">
                          {currency}{bd.packPrice}
                        </span>
                        {bd.compareAtPrice > bd.packPrice && (
                          <span className="text-sm text-emerald-300/70 line-through tabular-nums">
                            {currency}{bd.compareAtPrice}
                          </span>
                        )}
                        {bd.savedAmount > 0 && (
                          <span className="px-2 py-0.5 rounded-lg bg-rose-500/90 text-white text-xs font-black">
                            সাশ্রয় {currency}{bd.savedAmount}
                          </span>
                        )}
                      </div>

                      {/* Whole Combo 1-Click Actions */}
                      <div className="flex flex-wrap gap-2.5 pt-2">
                        <button
                          type="button"
                          disabled={bd.hasOutOfStock}
                          onClick={() => handleDirectOrderCombo(offer)}
                          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs sm:text-sm flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-40"
                        >
                          <Zap className="w-4 h-4" />
                          <span>
                            {bd.hasOutOfStock ? 'স্টক শেষ' : 'পুরো কম্বো ডাইরেক্ট অর্ডার করুন'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={bd.hasOutOfStock}
                          onClick={() => handleAddCombo(offer)}
                          className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          {justAdded ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-300" />
                              <span>কার্টে যোগ হয়েছে!</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-4 h-4 text-amber-300" />
                              <span>পুরো কম্বো কার্টে নিন</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Included Items Breakdown (Both Store Products + Standalone Custom Items!) */}
                  <div className="p-4 sm:p-6 bg-slate-50/70">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm sm:text-base font-black text-gray-900 flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-700" />
                        <span>এই কম্বো প্যাকে যা যা থাকছে ({bd.itemCount} টি আইটেম)</span>
                      </h3>
                    </div>

                    {bd.items.length === 0 ? (
                      <p className="text-xs text-gray-500 py-4 text-center">
                        এই কম্বোতে এখনো কোনো পণ্য যুক্ত করা হয়নি।
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {bd.items.map((item) => {
                          const prod = item.product;
                          return (
                            <div
                              key={item.key}
                              className="bg-white rounded-2xl border border-emerald-100 shadow-xs overflow-hidden flex flex-col"
                            >
                              <div
                                onClick={() => prod && onViewDetails(prod)}
                                className={`relative aspect-4/3 bg-slate-100 overflow-hidden ${
                                  prod ? 'cursor-pointer' : ''
                                }`}
                              >
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                  decoding="async"
                                />
                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-900/90 text-white text-[10px] font-black">
                                  পরিমাণ: ×{item.quantity}
                                </span>
                                {item.isCustom && (
                                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[10px] font-black">
                                    কম্বো স্পেশাল
                                  </span>
                                )}
                                {item.outOfStock && (
                                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                    <span className="bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                                      স্টক শেষ
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                                <div
                                  onClick={() => prod && onViewDetails(prod)}
                                  className={prod ? 'cursor-pointer space-y-1' : 'space-y-1'}
                                >
                                  <h4 className="font-bold text-gray-900 text-sm line-clamp-2">
                                    {item.name}
                                  </h4>
                                  <p className="text-[11px] text-gray-500">
                                    {item.unitLabel ? `${item.unitLabel} · ` : ''}কম্বোতে থাকছে ×{item.quantity}
                                  </p>
                                  <div className="flex items-baseline gap-2 pt-0.5">
                                    <span className="text-base font-black text-emerald-800 tabular-nums">
                                      {currency}{item.unitPrice}
                                    </span>
                                    {item.regularUnitPrice > item.unitPrice && (
                                      <span className="text-xs text-gray-400 line-through tabular-nums">
                                        {currency}{item.regularUnitPrice}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {prod && (
                                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                                    <button
                                      type="button"
                                      disabled={item.outOfStock}
                                      onClick={() =>
                                        addToCart(prod, 1, prod.sizes?.[0], prod.colors?.[0])
                                      }
                                      className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold text-xs rounded-xl flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                                    >
                                      <ShoppingCart className="w-3.5 h-3.5" />
                                      <span>আলাদা কার্টে</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={item.outOfStock}
                                      onClick={() => {
                                        onClose();
                                        onDirectOrder(prod, 1, prod.sizes?.[0], prod.colors?.[0]);
                                      }}
                                      className="py-2 px-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                                    >
                                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                                      <span>আলাদা অর্ডার</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
