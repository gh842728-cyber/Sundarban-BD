import React from 'react';
import { ShoppingCart, Zap, Share2, Star, Heart } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { useActiveStoreTheme } from '../utils/storeTheme';

interface ProductCardProps {
  product: Product;
  onDirectOrder: (product: Product) => void;
  onShare: (product: Product) => void;
  onViewDetails: (product: Product) => void;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  onDirectOrder,
  onShare,
  onViewDetails,
  priority = false,
}) => {
  const { addToCart, settings, getProductRating, toggleWishlist, isInWishlist } = useStore();
  const { lang, t, formatPrice } = useLanguage();
  const storeTheme = useActiveStoreTheme();
  const ratingInfo = getProductRating(product.id);
  const wishlisted = isInWishlist(product.id);
  const primaryName =
    lang === 'en' && product.nameEn?.trim() ? product.nameEn : product.nameBn;

  const isOutOfStock = product.stockQuantity <= 0;
  const hasDiscount = product.regularPrice > product.salePrice;
  const discountPercent =
    product.discountPercent ||
    (hasDiscount
      ? Math.round(((product.regularPrice - product.salePrice) / product.regularPrice) * 100)
      : 0);

  const mainImage =
    product.images && product.images.length > 0 && product.images[0].trim() !== ''
      ? product.images[0]
      : 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';

  return (
    <div className="product-card-perf group bg-white rounded-lg border border-gray-200/75 hover:border-gray-300 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_18px_rgba(0,0,0,0.1)] transition-all duration-200 flex flex-col overflow-hidden relative">
      {/* Daraz-style Discount Badge */}
      {hasDiscount && discountPercent > 0 && (
        <span className="absolute top-1.5 left-1.5 z-10 bg-rose-600 text-white font-black text-[10px] px-1.5 py-0.5 rounded-sm shadow-xs tabular-nums">
          -{discountPercent}%
        </span>
      )}

      {/* Compact Wishlist & Share top-right */}
      <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`p-1.5 rounded-full shadow-xs transition-transform active:scale-90 cursor-pointer ${
            wishlisted
              ? 'bg-rose-600 text-white'
              : 'bg-white/90 text-gray-600 hover:text-rose-600 border border-gray-200/60'
          }`}
          title={wishlisted ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-white' : ''}`} />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onShare(product);
          }}
          className="p-1.5 bg-white/90 text-gray-600 hover:text-gray-900 border border-gray-200/60 rounded-full shadow-xs transition-transform active:scale-90 cursor-pointer hidden sm:flex"
          title="পণ্য শেয়ার করুন"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Daraz-style Square Product Image */}
      <div
        onClick={() => onViewDetails(product)}
        className="relative aspect-square overflow-hidden bg-gray-100 cursor-pointer"
      >
        <img
          src={mainImage}
          alt={primaryName}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <span className="bg-rose-600 text-white font-bold text-[11px] px-2.5 py-1 rounded-sm uppercase tracking-wide shadow-sm">
              {t('স্টক শেষ', 'Sold Out')}
            </span>
          </div>
        )}
      </div>

      {/* Compact Daraz-style Product Info */}
      <div className="p-2 sm:p-2.5 flex-1 flex flex-col justify-between gap-1.5">
        <div onClick={() => onViewDetails(product)} className="space-y-1 cursor-pointer">
          {/* 2-line clean title */}
          <h3 className="font-medium text-gray-900 text-xs sm:text-[13px] leading-[1.35] line-clamp-2 min-h-[2.7em] group-hover:text-emerald-800 transition-colors">
            {primaryName}
          </h3>

          {/* Price block (bold Daraz orange/theme accent) */}
          <div className="pt-0.5">
            {product.customPriceLabel ? (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-gray-950 bg-amber-100 px-1.5 py-0.5 rounded-sm border border-amber-300">
                  {product.customPriceLabel}
                </span>
                {product.salePrice > 0 && (
                  <span className={`text-xs font-extrabold tabular-nums ${storeTheme.config.priceText}`}>
                    {formatPrice(product.salePrice, settings.currencySymbol)}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`text-base sm:text-lg font-extrabold leading-none tabular-nums ${storeTheme.config.priceText}`}
                  >
                    {formatPrice(product.salePrice, settings.currencySymbol)}
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium truncate">
                    /{product.unit}
                  </span>
                </div>
                {hasDiscount && (
                  <div className="flex items-center gap-1.5 text-[11px] leading-none">
                    <span className="text-gray-400 line-through tabular-nums">
                      {formatPrice(product.regularPrice, settings.currencySymbol)}
                    </span>
                    <span className="text-gray-700 font-semibold tabular-nums">
                      -{discountPercent}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Compact Stars & Stock */}
          <div className="flex items-center justify-between gap-1 text-[10px] pt-0.5">
            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold tabular-nums">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-gray-700">{ratingInfo.average}</span>
              <span className="text-gray-400 font-normal">({ratingInfo.count})</span>
            </span>
            <span
              className={`font-semibold truncate ${
                product.stockQuantity > 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {product.stockQuantity > 0
                ? t(`স্টক ${product.stockQuantity}`, `Qty ${product.stockQuantity}`)
                : t('স্টক নেই', 'Out')}
            </span>
          </div>
        </div>

        {/* Slim Daraz-style Action Row */}
        <div className="grid grid-cols-5 gap-1 pt-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product, 1, product.sizes?.[0], product.colors?.[0]);
            }}
            disabled={isOutOfStock}
            className={`col-span-2 py-1.5 px-1 text-[11px] font-bold rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'
            }`}
            title={t('কার্টে যোগ করুন', 'Add to Cart')}
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xs:inline sm:inline">{t('কার্ট', 'Add')}</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDirectOrder(product);
            }}
            disabled={isOutOfStock}
            className={`col-span-3 py-1.5 px-1.5 text-[11px] font-bold rounded-md flex items-center justify-center gap-1 shadow-2xs transition-all cursor-pointer whitespace-nowrap ${
              isOutOfStock
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : `${storeTheme.config.accentBg} active:scale-95`
            }`}
            title={t('সরাসরি অর্ডার করুন', 'Order Now')}
          >
            <Zap className="w-3 h-3 text-amber-300 shrink-0" />
            <span>{t('অর্ডার', 'Buy')}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
