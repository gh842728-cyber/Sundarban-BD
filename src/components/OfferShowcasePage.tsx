import React, { useMemo } from 'react';
import { X, Tag, ShoppingCart, Zap, Sparkles, ArrowLeft, Package } from 'lucide-react';
import { Offer, Product } from '../types';
import { useStore } from '../context/StoreContext';

interface OfferShowcasePageProps {
  isOpen: boolean;
  initialOfferId?: string | null;
  onClose: () => void;
  onDirectOrder: (product: Product, quantity?: number, selectedSize?: string, selectedColor?: string) => void;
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

  // Only show currently ACTIVE offers (OFF offers are strictly hidden from customers)
  const activeOffers = useMemo(() => {
    const list = (offers || [])
      .filter((o) => o.active)
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));

    if (initialOfferId) {
      const idx = list.findIndex((o) => o.id === initialOfferId);
      if (idx > 0) {
        const picked = list[idx];
        return [picked, ...list.filter((o) => o.id !== initialOfferId)];
      }
    }
    return list;
  }, [offers, initialOfferId]);

  const visibleProductsMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      if (p.status !== 'draft' && !p.isHidden) {
        map.set(p.id, p);
      }
    }
    return map;
  }, [products]);

  if (!isOpen) return null;

  const getOfferProducts = (offer: Offer): Product[] => {
    if (!Array.isArray(offer.productIds)) return [];
    return offer.productIds
      .map((pid) => visibleProductsMap.get(pid))
      .filter((p): p is Product => Boolean(p));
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
              <span>বিশেষ অফার পেজ — SUNDARBAN BD</span>
            </h1>
            <p className="text-[11px] sm:text-xs text-emerald-200">
              চলমান সব অফার ও ছাড়কৃত পণ্য এখান থেকেই সরাসরি অর্ডার করুন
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
        <div className="max-w-6xl mx-auto space-y-6">
          {activeOffers.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-200 shadow-xs space-y-3 max-w-lg mx-auto my-8">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Tag className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-black text-gray-900">
                এই মুহূর্তে কোনো বিশেষ অফার চালু নেই
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                খুব শীঘ্রই নতুন আকর্ষণীয় অফার যুক্ত করা হবে। আমাদের নিয়মিত পণ্যসমূহ দেখতে হোমপেজে ফিরে যান।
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
              const linkedProds = getOfferProducts(offer);
              return (
                <section
                  key={offer.id}
                  className={`bg-white rounded-3xl overflow-hidden border shadow-sm ${
                    initialOfferId === offer.id ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-emerald-100'
                  }`}
                >
                  {/* Offer Banner Hero Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-12 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white">
                    {offer.imageUrl && (
                      <div className="md:col-span-5 aspect-video md:aspect-auto bg-black/20 overflow-hidden">
                        <img
                          src={offer.imageUrl}
                          alt={offer.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div className={`${offer.imageUrl ? 'md:col-span-7' : 'md:col-span-12'} p-5 sm:p-7 flex flex-col justify-center space-y-3`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-amber-400 text-emerald-950 font-black text-xs">
                          {offer.badgeText || 'বিশেষ অফার'}
                        </span>
                        {offer.discountPercent && offer.discountPercent > 0 ? (
                          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-black text-xs">
                            -{offer.discountPercent}% ছাড়
                          </span>
                        ) : null}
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

                      {(offer.offerPrice || offer.regularPrice) && (
                        <div className="flex items-baseline gap-2.5 pt-1">
                          {offer.offerPrice !== undefined && (
                            <span className="text-2xl font-black text-amber-300 tabular-nums">
                              {settings.currencySymbol}{offer.offerPrice}
                            </span>
                          )}
                          {offer.regularPrice !== undefined && offer.regularPrice > (offer.offerPrice || 0) && (
                            <span className="text-sm text-emerald-300/70 line-through tabular-nums">
                              {settings.currencySymbol}{offer.regularPrice}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Linked Products Grid */}
                  <div className="p-4 sm:p-6 bg-slate-50/70">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm sm:text-base font-black text-gray-900 flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-700" />
                        <span>অফারের পণ্যসমূহ ({linkedProds.length} টি)</span>
                      </h3>
                    </div>

                    {linkedProds.length === 0 ? (
                      <p className="text-xs text-gray-500 py-4 text-center">
                        এই অফারে এখনো কোনো পণ্য যুক্ত করা হয়নি।
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {linkedProds.map((prod) => {
                          const outOfStock = prod.stockQuantity <= 0;
                          const img = prod.images?.[0] || '/images/white-biscuits.png';
                          return (
                            <div
                              key={prod.id}
                              className="bg-white rounded-2xl border border-emerald-100 shadow-xs overflow-hidden flex flex-col"
                            >
                              <div
                                onClick={() => onViewDetails(prod)}
                                className="relative aspect-4/3 bg-slate-100 cursor-pointer overflow-hidden"
                              >
                                <img
                                  src={img}
                                  alt={prod.nameBn}
                                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                  decoding="async"
                                />
                                {outOfStock && (
                                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                    <span className="bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                                      স্টক শেষ
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                                <div onClick={() => onViewDetails(prod)} className="cursor-pointer space-y-1">
                                  <h4 className="font-bold text-gray-900 text-sm line-clamp-2 hover:text-emerald-700">
                                    {prod.nameBn}
                                  </h4>
                                  {prod.description && (
                                    <p className="text-[11px] text-gray-600 line-clamp-2">{prod.description}</p>
                                  )}
                                  <div className="flex items-baseline gap-2 pt-1">
                                    <span className="text-lg font-black text-emerald-800 tabular-nums">
                                      {settings.currencySymbol}{prod.salePrice}
                                    </span>
                                    {prod.regularPrice > prod.salePrice && (
                                      <span className="text-xs text-gray-400 line-through tabular-nums">
                                        {settings.currencySymbol}{prod.regularPrice}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-gray-500">/ {prod.unit}</span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                                  <button
                                    type="button"
                                    disabled={outOfStock}
                                    onClick={() => addToCart(prod, 1, prod.sizes?.[0], prod.colors?.[0])}
                                    className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 font-bold text-xs rounded-xl flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                                  >
                                    <ShoppingCart className="w-3.5 h-3.5" />
                                    <span>কার্টে যোগ</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={outOfStock}
                                    onClick={() => {
                                      onClose();
                                      onDirectOrder(prod, 1, prod.sizes?.[0], prod.colors?.[0]);
                                    }}
                                    className="py-2 px-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                                    <span>অর্ডার করুন</span>
                                  </button>
                                </div>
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
