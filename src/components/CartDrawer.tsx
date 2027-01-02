import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

import {
  PAIKGACHA_DELIVERY_UNIONS,
  getUnionDeliveryInfo,
} from '../utils/deliveryConstants';
import { getFreeDeliveryStatus } from '../utils/comboUtils';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onProceedToCheckout,
}) => {
  const { cart, updateCartQuantity, removeFromCart, cartTotal, settings } = useStore();

  const [selectedUnionName, setSelectedUnionName] = useState(PAIKGACHA_DELIVERY_UNIONS[0].name);

  if (!isOpen) return null;

  const currentUnion = getUnionDeliveryInfo(selectedUnionName);
  const hasFreeDeliveryItem = cart.some((item) => Boolean(item.product.freeDelivery));
  const freeStatus = getFreeDeliveryStatus(cartTotal, hasFreeDeliveryItem, settings);
  const isFreeDelivery = freeStatus.isFree;

  const deliveryCharge = isFreeDelivery
    ? 0
    : currentUnion.type === 'negotiable'
    ? 0
    : currentUnion.fee;

  const isNegotiable = !isFreeDelivery && currentUnion.type === 'negotiable';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-emerald-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              <h2 className="text-base sm:text-lg font-bold">আপনার শপিং ব্যাগ</h2>
              <span className="text-xs bg-emerald-800 text-emerald-200 px-2 py-0.5 rounded-full font-bold">
                {cart.length} টি আইটেম
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-emerald-800 text-emerald-200 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Delivery Bar */}
          {(freeStatus.isFree || freeStatus.enabled) && (
            <div className="bg-emerald-50 px-4 py-2.5 border-b border-emerald-100 text-xs">
              {freeStatus.isFree ? (
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {freeStatus.reason === 'combo'
                      ? 'ফ্রি ডেলিভারি কম্বো প্যাক! এই অর্ডারে ডেলিভারি সম্পূর্ণ ফ্রি 🎉'
                      : 'অভিনন্দন! আপনার জন্য ডেলিভারি সম্পূর্ণ ফ্রি! 🎉'}
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-emerald-900 font-medium">
                    <span>
                      ফ্রি ডেলিভারির জন্য আর {settings.currencySymbol}{freeStatus.amountNeeded} যোগ করুন
                    </span>
                    <span className="font-bold">{freeStatus.progressPercent}%</span>
                  </div>
                  <div className="w-full bg-emerald-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${freeStatus.progressPercent}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 divide-y divide-gray-100">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500 space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-gray-800 text-base">আপনার কার্ট খালি</h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  পছন্দের পণ্যের নিচে "Add to Cart" চাপুন অথবা সরাসরি অর্ডার করতে "অর্ডার করুন" চাপুন।
                </p>
                <button
                  onClick={onClose}
                  className="mt-2 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  পণ্য ব্রাউজ করুন
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={`${item.product.id}-${item.selectedSize || ''}-${item.selectedColor || ''}`}
                  className="pt-3.5 first:pt-0 flex gap-3 items-center"
                >
                  <img
                    src={
                      item.product.images?.[0] ||
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&q=80'
                    }
                    alt={item.product.nameBn}
                    className="w-16 h-16 rounded-xl object-cover border border-gray-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-sm truncate">{item.product.nameBn}</h4>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                      <span>
                        {settings.currencySymbol}
                        {item.product.salePrice} / {item.product.unit}
                      </span>
                      {item.product.isComboBundle && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-black">
                          কম্বো প্যাক
                        </span>
                      )}
                      {item.product.freeDelivery && (
                        <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 text-[10px] font-black">
                          🚚 ফ্রি ডেলিভারি
                        </span>
                      )}
                      {item.selectedSize && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          সাইজ: {item.selectedSize}
                        </span>
                      )}
                      {item.selectedColor && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          কালার: {item.selectedColor}
                        </span>
                      )}
                    </div>
                    {item.product.comboSummary && (
                      <p className="text-[10px] text-emerald-800 mt-0.5 line-clamp-2">
                        ভেতরে: {item.product.comboSummary}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      {/* Quantity Controller */}
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                        <button
                          onClick={() =>
                            updateCartQuantity(item.product.id, item.quantity - 1, item.selectedSize, item.selectedColor)
                          }
                          className="p-1 hover:bg-gray-200 text-gray-600 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-gray-800">{item.quantity}</span>
                        <button
                          onClick={() =>
                            updateCartQuantity(item.product.id, item.quantity + 1, item.selectedSize, item.selectedColor)
                          }
                          className="p-1 hover:bg-gray-200 text-gray-600 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Total for item & Delete */}
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-800 text-sm">
                          {settings.currencySymbol}
                          {item.product.salePrice * item.quantity}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.product.id, item.selectedSize, item.selectedColor)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded transition-colors"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer with Totals & Checkout Button */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50/80 space-y-3">
              {/* Delivery Union Selector */}
              <div className="bg-white p-2.5 rounded-xl border border-gray-200 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-gray-700">
                  <span>ডেলিভারি এলাকা (পাইকগাছা):</span>
                  <span className={`font-black ${isNegotiable ? 'text-amber-800' : 'text-emerald-800'}`}>
                    {isFreeDelivery ? 'ফ্রি (৳০)' : currentUnion.feeTextBn}
                  </span>
                </div>

                <select
                  value={selectedUnionName}
                  onChange={(e) => setSelectedUnionName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-gray-50 font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  {PAIKGACHA_DELIVERY_UNIONS.map((u) => (
                    <option key={u.name} value={u.name}>
                      {u.name} ({u.feeTextBn})
                    </option>
                  ))}
                </select>

                {isNegotiable && (
                  <p className="text-[10px] text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200 leading-tight">
                    💡 এই এলাকার ডেলিভারি চার্জ দূরত্ব ও যাতায়াত খরচ অনুযায়ী অ্যাডমিন নির্ধারণ করবেন।
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>পণ্যের মোট মূল্য:</span>
                  <span className="font-semibold text-gray-900">
                    {settings.currencySymbol}
                    {cartTotal}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>ডেলিভারি চার্জ ({currentUnion.shortName}):</span>
                  <span className={`font-semibold ${isFreeDelivery ? 'text-emerald-700 font-bold' : isNegotiable ? 'text-amber-800 font-bold' : 'text-gray-900'}`}>
                    {isFreeDelivery ? 'ফ্রি (৳০)' : currentUnion.feeTextBn}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm sm:text-base font-black text-gray-900 pt-2 border-t border-gray-200">
                  <span>সর্বমোট মূল্য:</span>
                  <span className="text-right text-emerald-800">
                    {settings.currencySymbol}{cartTotal}
                    {isNegotiable ? (
                      <span className="block text-[11px] font-bold text-amber-800">
                        + ডেলিভারি চার্জ (আলোচনা সাপেক্ষে)
                      </span>
                    ) : deliveryCharge > 0 ? (
                      <span className="text-xs font-bold text-emerald-900 ml-1">
                        + ৳{deliveryCharge} = ৳{cartTotal + deliveryCharge}
                      </span>
                    ) : ''}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-bold text-sm sm:text-base rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <span>অর্ডার সম্পন্ন করতে এগিয়ে যান</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
