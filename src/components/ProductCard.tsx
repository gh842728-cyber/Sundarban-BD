import React from 'react';
import { ShoppingCart, Zap, Share2, CheckCircle2, AlertCircle, Star, Heart } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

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
  const ratingInfo = getProductRating(product.id);
  const wishlisted = isInWishlist(product.id);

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
    <div className="product-card-perf group bg-white rounded-2xl border border-emerald-100/90 shadow-xs hover:shadow-lg transition-shadow duration-200 flex flex-col overflow-hidden relative">
      {/* Discount Badge */}
      {hasDiscount && discountPercent > 0 && (
        <span className="absolute top-2.5 left-2.5 z-10 bg-rose-600 text-white font-extrabold text-[11px] px-2.5 py-0.5 rounded-full shadow-xs">
          -{discountPercent}% ছাড়
        </span>
      )}

      {/* Wishlist & Share Buttons top right */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`p-1.5 rounded-full shadow-sm transition-transform active:scale-90 cursor-pointer ${
            wishlisted
              ? 'bg-rose-600 text-white'
              : 'bg-white/95 text-gray-600 hover:text-rose-600 hover:bg-white border border-gray-200/70'
          }`}
          title={wishlisted ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-white' : ''}`} />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onShare(product);
          }}
          className="p-1.5 bg-white/95 text-gray-600 hover:text-emerald-700 hover:bg-white border border-gray-200/70 rounded-full shadow-sm transition-transform active:scale-90 cursor-pointer"
          title="পণ্য শেয়ার করুন"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Image container - Clickable to open full details */}
      <div
        onClick={() => onViewDetails(product)}
        className="relative aspect-4/3 overflow-hidden bg-slate-100 cursor-pointer"
      >
        <img
          src={mainImage}
          alt={product.nameBn || product.nameEn}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {/* Subtle bottom tag */}
        <div className="absolute inset-x-0 bottom-0 py-1.5 px-2 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity">
          <span className="text-[11px] font-bold text-white bg-black/50 px-2.5 py-0.5 rounded-full">
            ভিতরে ঢুকে বিবরণ দেখুন ➔
          </span>
        </div>

        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
            <span className="bg-rose-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
              স্টক শেষ (Out of Stock)
            </span>
          </div>
        )}
      </div>

      {/* Product Content Details - Clickable to open details */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
        <div
          onClick={() => onViewDetails(product)}
          className="space-y-1.5 cursor-pointer"
        >
          {/* Category & Shop badge */}
          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span className="bg-emerald-50 text-emerald-800 font-semibold px-2 py-0.5 rounded-md">
              {product.category}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded-md border border-amber-200/60">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>{ratingInfo.average}</span>
                <span className="text-gray-400 font-normal">({ratingInfo.count})</span>
              </span>
            </div>
          </div>

          {/* Product Names */}
          <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-snug line-clamp-2 hover:text-emerald-700 transition-colors">
            {product.nameBn}
          </h3>
          {product.nameEn && product.nameEn !== product.nameBn && (
            <p className="text-xs text-gray-500 font-medium truncate">{product.nameEn}</p>
          )}

          {product.description && (
            <p className="text-[11px] text-emerald-950/80 line-clamp-2 leading-snug bg-amber-50/80 p-1.5 rounded-lg border border-amber-200/70 font-medium hover:bg-amber-100/80 transition-colors">
              {product.description}
            </p>
          )}

          {/* Unit & Stock note */}
          <div className="flex items-center gap-2 text-xs pt-0.5">
            <span className="text-gray-600 font-medium">একক: {product.unit}</span>
            <span className="text-gray-300">•</span>
            {product.stockQuantity > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium text-[11px]">
                <CheckCircle2 className="w-3 h-3" />
                স্টকে আছে ({product.stockQuantity} {product.unit})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-600 font-medium text-[11px]">
                <AlertCircle className="w-3 h-3" />
                স্টক নেই
              </span>
            )}
          </div>

          {((product.sizes && product.sizes.length > 0) || (product.colors && product.colors.length > 0)) && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] font-semibold">
              {product.sizes && product.sizes.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                  সাইজ: {product.sizes.slice(0, 3).join(', ')}{product.sizes.length > 3 ? '...' : ''}
                </span>
              )}
              {product.colors && product.colors.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                  কালার: {product.colors.slice(0, 3).join(', ')}{product.colors.length > 3 ? '...' : ''}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pricing & Order Actions */}
        <div className="pt-3 border-t border-gray-100 mt-3 space-y-2.5">
          {/* Price display */}
          <div
            onClick={() => onViewDetails(product)}
            className="flex items-baseline justify-between cursor-pointer"
          >
            {product.customPriceLabel ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm sm:text-base font-black text-emerald-950 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300 shadow-2xs">
                  {product.customPriceLabel}
                </span>
                {product.salePrice > 0 && (
                  <span className="text-xs text-emerald-700 font-bold">
                    ({settings.currencySymbol}{product.salePrice})
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg sm:text-xl font-black text-emerald-800">
                  {settings.currencySymbol}
                  {product.salePrice}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-gray-400 line-through">
                    {settings.currencySymbol}
                    {product.regularPrice}
                  </span>
                )}
              </div>
            )}
            <span className="text-[11px] text-gray-500 font-medium">প্রতি {product.unit}</span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product, 1, product.sizes?.[0], product.colors?.[0]);
              }}
              disabled={isOutOfStock}
              className={`py-2 px-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isOutOfStock
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
              }`}
              title="কার্টে যোগ করুন"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-emerald-700" />
              কার্ট
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onDirectOrder(product);
              }}
              disabled={isOutOfStock}
              className={`py-2 px-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                isOutOfStock
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white active:scale-95'
              }`}
              title="সরাসরি অর্ডার করুন"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              অর্ডার করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
