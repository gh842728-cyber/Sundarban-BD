import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingCart,
  Zap,
  Share2,
  Phone,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShieldCheck,
  CreditCard,
  Plus,
  Minus,
  Sparkles,
  Tag,
  Check,
  Heart,
} from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppChatUrl } from '../utils/phoneUtils';
import { getActiveBrandShareUrl } from '../utils/shareUrl';
import { CustomerReviews } from './reviews/CustomerReviews';

interface ProductDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onDirectOrder: (product: Product, quantity?: number, selectedSize?: string, selectedColor?: string) => void;
  onShare: (product: Product) => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  isOpen,
  onClose,
  product,
  onDirectOrder,
  onShare,
}) => {
  const { addToCart, settings, toggleWishlist, isInWishlist } = useStore();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  // Reset state on open or product change
  useEffect(() => {
    if (product) {
      setSelectedImageIndex(0);
      setQuantity(1);
      setSelectedSize(product.sizes && product.sizes.length > 0 ? product.sizes[0] : '');
      setSelectedColor(product.colors && product.colors.length > 0 ? product.colors[0] : '');
      setCopiedLink(false);
      setAddedToast(false);
    }
  }, [product, isOpen]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const images =
    product.images && product.images.length > 0 && product.images[0].trim() !== ''
      ? product.images
      : ['/images/white-biscuits.png'];

  const isOutOfStock = product.stockQuantity <= 0;
  const hasDiscount = product.regularPrice > product.salePrice;
  const discountPercent =
    product.discountPercent ||
    (hasDiscount
      ? Math.round(((product.regularPrice - product.salePrice) / product.regularPrice) * 100)
      : 0);

  // Check if product has a wholesale offer (e.g. 10 kg discount for biscuits)
  const isBiscuitsWholesale =
    product.nameBn.includes('বিস্কুট') ||
    (product.description && product.description.includes('১০ কেজি'));

  // Calculate actual unit price based on quantity (Wholesale discount)
  const isBulkRateApplied = isBiscuitsWholesale && quantity >= 10;
  const effectiveUnitPrice = isBulkRateApplied ? 200 : product.salePrice;
  const totalPrice = effectiveUnitPrice * quantity;
  const totalRegularPrice = product.regularPrice * quantity;
  const totalSavings = totalRegularPrice > totalPrice ? totalRegularPrice - totalPrice : 0;

  const handleIncrement = () => {
    if (product.stockQuantity && quantity >= product.stockQuantity) return;
    setQuantity((prev) => prev + 1);
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedSize || undefined, selectedColor || undefined);
    setAddedToast(true);
    setTimeout(() => {
      setAddedToast(false);
    }, 2500);
  };

  const handleOrderNow = () => {
    onClose();
    onDirectOrder(product, quantity, selectedSize || undefined, selectedColor || undefined);
  };

  const handleWhatsApp = () => {
    if (!settings.whatsappNumber) return;
    const msg = `আসসালামু আলাইকুম SUNDARBAN BD,\nআমি "${product.nameBn}" (${quantity} ${product.unit}) অর্ডার করতে চাই। মূল্য: ৳${totalPrice}। বিস্তারিত তথ্য দিন প্লিজ।`;
    window.open(buildWhatsAppChatUrl(settings.whatsappNumber, msg), '_blank');
  };

  const handleCopyLink = () => {
    try {
      const baseUrl = getActiveBrandShareUrl(settings.customDomainUrl);
      const url = `${baseUrl}/?product=${encodeURIComponent(product.id)}`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      onShare(product);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300 relative border border-gray-100"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-gray-100 bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg text-xs font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              পণ্যের সম্পূর্ণ বিবরণ
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-medium truncate max-w-[150px] sm:max-w-xs">
              {product.category}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-label="পছন্দের তালিকায় রাখুন"
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                isInWishlist(product.id)
                  ? 'text-rose-600 bg-rose-50 hover:bg-rose-100'
                  : 'text-gray-500 hover:text-rose-600 hover:bg-rose-50'
              }`}
              title={isInWishlist(product.id) ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
            >
              <Heart className={`w-5 h-5 ${isInWishlist(product.id) ? 'fill-rose-600' : ''}`} />
            </button>
            <button
              onClick={() => onShare(product)}
              className="p-2 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-full transition-colors cursor-pointer"
              title="শেয়ার করুন"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Left Column: Image Gallery */}
            <div className="space-y-3">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-200/80 shadow-inner group">
                <img
                  src={images[selectedImageIndex] || images[0]}
                  alt={product.nameBn}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80';
                  }}
                />

                {/* Discount Badge */}
                {hasDiscount && discountPercent > 0 && (
                  <span className="absolute top-3 left-3 bg-rose-600 text-white font-black text-xs px-3 py-1 rounded-full shadow-md">
                    -{discountPercent}% ছাড়
                  </span>
                )}

                {isOutOfStock && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-2xs flex items-center justify-center">
                    <span className="bg-rose-600 text-white font-bold text-sm px-4 py-1.5 rounded-full uppercase tracking-wider">
                      স্টক শেষ (Out of Stock)
                    </span>
                  </div>
                )}
              </div>

              {/* Thumbnails if multiple images */}
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        selectedImageIndex === idx
                          ? 'border-emerald-600 scale-105 shadow-sm'
                          : 'border-gray-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Trust Badges */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-[11px] font-bold text-emerald-950">
                    পাইকগাছায় দ্রুত ডেলিভারি
                  </span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  <CreditCard className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="text-[11px] font-bold text-amber-950">
                    ক্যাশ অন ডেলিভারি (COD)
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Title, Pricing, Wholesale Banner, Quantity & Action */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                    {product.category}
                  </span>
                  {product.shopName && (
                    <span className="text-amber-800 font-medium">দোকান: {product.shopName}</span>
                  )}
                </div>

                <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-snug">
                  {product.nameBn}
                </h1>
                {product.nameEn && product.nameEn !== product.nameBn && (
                  <p className="text-xs text-gray-500 font-medium mt-0.5">{product.nameEn}</p>
                )}
              </div>

              {/* Price card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-emerald-50/50 to-amber-50/50 border border-emerald-200/80">
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      {product.customPriceLabel ? (
                        <span className="text-xl sm:text-2xl font-black text-emerald-950 bg-amber-100 px-2.5 py-1 rounded-xl border border-amber-300">
                          {product.customPriceLabel}
                        </span>
                      ) : (
                        <span className="text-2xl sm:text-3xl font-black text-emerald-800">
                          {settings.currencySymbol}
                          {effectiveUnitPrice}
                        </span>
                      )}
                      {hasDiscount && !product.customPriceLabel && (
                        <span className="text-sm text-gray-400 line-through">
                          {settings.currencySymbol}
                          {product.regularPrice}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-gray-600">
                        / প্রতি {product.unit}
                      </span>
                    </div>

                    {hasDiscount && (
                      <p className="text-xs font-bold text-rose-600 mt-0.5">
                        সাশ্রয়: {settings.currencySymbol}
                        {product.regularPrice - effectiveUnitPrice} ({discountPercent}% ছাড়)
                      </p>
                    )}
                  </div>

                  {/* Stock Status */}
                  <div className="text-right">
                    {product.stockQuantity > 0 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-full font-bold text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        স্টক আছে ({product.stockQuantity} {product.unit})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 bg-rose-100/80 px-2.5 py-1 rounded-full font-bold text-xs">
                        <AlertCircle className="w-3.5 h-3.5" />
                        স্টক নেই
                      </span>
                    )}
                  </div>
                </div>

                {/* Wholesale Offer Banner (for biscuits or products with special 10kg deal) */}
                {isBiscuitsWholesale && (
                  <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-start gap-2 text-xs">
                    <Tag className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-amber-900">
                        🌟 বিশেষ অফার: ১০ কেজি বা তার বেশি নিলে প্রতি কেজি মাত্র ২০০ টাকা!
                      </p>
                      {quantity >= 10 ? (
                        <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                          ✓ পাইকারি অফার সক্রিয়! (কেজি প্রতি ৫০ টাকা বাড়তি ছাড় পাচ্ছেন)
                        </p>
                      ) : (
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          ১০ কেজি নির্বাচন করলে স্বয়ংক্রিয়ভাবে ২০০ টাকা কেজি রেট হিসাব হবে।
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Size & Color Selectors */}
              {((product.sizes && product.sizes.length > 0) || (product.colors && product.colors.length > 0)) && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-gray-200/80 space-y-3">
                  {product.sizes && product.sizes.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-gray-700 block">সাইজ নির্বাচন করুন:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {product.sizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(sz)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              selectedSize === sz
                                ? 'bg-emerald-800 text-white border-emerald-800 shadow-2xs'
                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {product.colors && product.colors.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-gray-700 block">কালার নির্বাচন করুন:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {product.colors.map((cl) => (
                          <button
                            key={cl}
                            type="button"
                            onClick={() => setSelectedColor(cl)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              selectedColor === cl
                                ? 'bg-emerald-800 text-white border-emerald-800 shadow-2xs'
                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                            }`}
                          >
                            {cl}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity selector & Live subtotal */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-gray-50 border border-gray-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-700">পরিমাণ নির্বাচন করুন:</span>
                  <span className="text-xs text-gray-500 font-medium">একক: {product.unit}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center bg-white border border-gray-300 rounded-xl overflow-hidden shadow-2xs">
                    <button
                      onClick={handleDecrement}
                      disabled={quantity <= 1 || isOutOfStock}
                      className="p-2.5 hover:bg-gray-100 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      title="পরিমাণ কমান"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={product.stockQuantity || 100}
                      value={quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 1;
                        setQuantity(Math.max(1, Math.min(val, product.stockQuantity || 999)));
                      }}
                      className="w-14 text-center font-black text-gray-900 text-sm focus:outline-hidden"
                    />
                    <button
                      onClick={handleIncrement}
                      disabled={(product.stockQuantity && quantity >= product.stockQuantity) || isOutOfStock}
                      className="p-2.5 hover:bg-gray-100 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      title="পরিমাণ বাড়ান"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Bulk Quick Buttons */}
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {[1, 2, 5, 10].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setQuantity(qty)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          quantity === qty
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {qty} {product.unit}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Calculated Total */}
                <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-600">
                    মোট মূল্য ({quantity} {product.unit}):
                  </span>
                  <div className="text-right">
                    <span className="text-base font-black text-emerald-800">
                      {settings.currencySymbol}
                      {totalPrice}
                    </span>
                    {totalSavings > 0 && (
                      <span className="text-[11px] text-rose-600 font-bold block">
                        মোট সাশ্রয়: {settings.currencySymbol}
                        {totalSavings}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    className={`py-3 px-3 text-xs sm:text-sm font-black rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isOutOfStock
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-300 active:scale-95'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4 text-emerald-700" />
                    <span>{addedToast ? '✓ কার্টে যোগ হয়েছে' : 'কার্টে যোগ করুন'}</span>
                  </button>

                  <button
                    onClick={handleOrderNow}
                    disabled={isOutOfStock}
                    className={`py-3 px-3 text-xs sm:text-sm font-black rounded-xl flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                      isOutOfStock
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white active:scale-95'
                    }`}
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span>সরাসরি অর্ডার করুন</span>
                  </button>
                </div>

                {/* WhatsApp & Copy Link helper buttons */}
                <div className="grid grid-cols-2 gap-2">
                  {settings.whatsappNumber && (
                    <button
                      type="button"
                      onClick={handleWhatsApp}
                      className="py-2.5 px-3 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-700" />
                      <span>WhatsApp-এ কথা বলুন</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>লিংক কপি হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-gray-600" />
                        <span>পণ্য লিংক কপি</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Description Section */}
          <div className="pt-4 border-t border-gray-100 space-y-3">
            <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
              পণ্যের সম্পূর্ণ বিবরণ ও বৈশিষ্ট্য
            </h3>

            <div className="bg-amber-50/50 rounded-2xl p-4 sm:p-5 border border-amber-200/60 text-xs sm:text-sm text-gray-800 leading-relaxed space-y-2 whitespace-pre-line font-medium">
              {product.description ? (
                product.description
              ) : (
                <p>
                  SUNDARBAN BD-এর প্রিমিয়াম কোয়ালিটি পণ্য। পাইকগাছা উপজেলার সকল ইউনিয়নে দ্রুততম সময়ে
                  হোম ডেলিভারি পৌঁছে দেওয়া হয়।
                </p>
              )}
            </div>

            {/* Quality & Delivery Assurance */}
            <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-100 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs">
                <h4 className="font-bold text-emerald-950">SUNDARBAN BD শতভাগ মান নিশ্চয়তা</h4>
                <p className="text-emerald-900/80 leading-normal">
                  আমাদের প্রতিটি পণ্য প্রেরণের পূর্বে কোয়ালিটি পরীক্ষা করা হয়। ডেলিভারির সময় পণ্য দেখে
                  যাচাই করে গ্রহণের পূর্ণ সুযোগ রয়েছে। কোনো সমস্যা হলে তাৎক্ষণিক যোগাযোগ করুন।
                </p>
              </div>
            </div>

            {/* Customer Reviews Section */}
            <CustomerReviews product={product} />
          </div>
        </div>
      </div>
    </div>
  );
};
