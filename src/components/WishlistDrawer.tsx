import React from 'react';
import { X, Heart, ShoppingCart, Zap, Trash2, AlertCircle } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onDirectOrder: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  onDirectOrder,
  onViewDetails,
}) => {
  const { wishlistProducts, toggleWishlist, clearWishlist, addToCart, settings } = useStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-rose-700 to-rose-800 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-amber-300 fill-amber-300" />
              <h2 className="text-base sm:text-lg font-black">পছন্দের তালিকা (Wishlist)</h2>
              <span className="text-xs bg-rose-950/60 text-rose-100 px-2 py-0.5 rounded-full font-bold">
                {wishlistProducts.length} টি
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-rose-900 text-rose-100 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 divide-y divide-gray-100">
            {wishlistProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500 space-y-3">
                <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                  <Heart className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-gray-800 text-base">পছন্দের তালিকা খালি</h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  যেকোনো পণ্যের ওপর ❤️ লাভ আইকনে ট্যাপ করলে সেটি এখানে সংরক্ষিত থাকবে এবং পরে এক ক্লিকেই অর্ডার করতে পারবেন।
                </p>
                <button
                  onClick={onClose}
                  className="mt-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  পণ্য দেখুন
                </button>
              </div>
            ) : (
              wishlistProducts.map((product) => {
                const isOutOfStock = product.stockQuantity <= 0;
                return (
                  <div key={product.id} className="pt-3.5 first:pt-0 flex gap-3 items-start">
                    <img
                      onClick={() => {
                        onClose();
                        onViewDetails(product);
                      }}
                      src={
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&q=80'
                      }
                      alt={product.nameBn}
                      className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4
                          onClick={() => {
                            onClose();
                            onViewDetails(product);
                          }}
                          className="font-bold text-gray-900 text-sm truncate cursor-pointer hover:text-emerald-700"
                        >
                          {product.nameBn}
                        </h4>
                        <button
                          onClick={() => toggleWishlist(product.id)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                          title="তালিকা থেকে সরান"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-emerald-800">
                          {product.customPriceLabel
                            ? product.customPriceLabel
                            : `${settings.currencySymbol}${product.salePrice} / ${product.unit}`}
                        </span>
                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1 text-rose-600 font-bold text-[10px] bg-rose-50 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" /> স্টক শেষ
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-700 font-semibold">
                            স্টকে আছে ({product.stockQuantity})
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          onClick={() => addToCart(product, 1)}
                          disabled={isOutOfStock}
                          className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          <span>কার্টে নিন</span>
                        </button>
                        <button
                          onClick={() => {
                            onClose();
                            onDirectOrder(product);
                          }}
                          disabled={isOutOfStock}
                          className="py-1.5 px-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Zap className="w-3 h-3 text-amber-300" />
                          <span>অর্ডার করুন</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {wishlistProducts.length > 0 && (
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-2">
              <button
                onClick={clearWishlist}
                className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors cursor-pointer"
              >
                সবগুলো মুছুন
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                কেনাকাটা চালিয়ে যান
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
