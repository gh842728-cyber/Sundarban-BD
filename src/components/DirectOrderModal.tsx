import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CheckCircle,
  AlertCircle,
  ShoppingBag,
  Truck,
  CreditCard,
  ShieldCheck,
  Copy,
  Check,
  Tag,
  Sparkles,
} from 'lucide-react';
import { Product, Order, OrderItem } from '../types';
import { useStore } from '../context/StoreContext';
import { normalizeBanglaDigits } from '../utils/phoneUtils';
import { getFreeDeliveryStatus } from '../utils/comboUtils';

interface DirectOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  directProduct?: Product | null;
  initialQuantity?: number;
  initialSize?: string;
  initialColor?: string;
  onSuccess: (order: Order) => void;
}

import {
  PAIKGACHA_DELIVERY_UNIONS,
  getUnionDeliveryInfo,
  OFFICIAL_PHONE_PRIMARY,
  OFFICIAL_PHONE_SECONDARY,
} from '../utils/deliveryConstants';

export const DirectOrderModal: React.FC<DirectOrderModalProps> = ({
  isOpen,
  onClose,
  directProduct,
  initialQuantity,
  initialSize,
  initialColor,
  onSuccess,
}) => {
  const { cart, submitOrder, settings, luckyCoupon, myLuckyClaim, activeCustomerProfile, isCustomerLoggedIn, openLoginModal } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [district, setDistrict] = useState('খুলনা');
  const [upazila, setUpazila] = useState('পাইকগাছা');
  const [union, setUnion] = useState(PAIKGACHA_DELIVERY_UNIONS[0].name);
  const [village, setVillage] = useState('');
  const [houseRoadAddress, setHouseRoadAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'bKash' | 'Nagad'>('Cash on Delivery');
  const [transactionId, setTransactionId] = useState('');
  const [paymentSenderNumber, setPaymentSenderNumber] = useState('');
  const [copiedPayNum, setCopiedPayNum] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrder: number;
    isLucky?: boolean;
    claimToken?: string;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [directQuantity, setDirectQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(
    `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );

  // Reset or set initial fields
  useEffect(() => {
    if (directProduct) {
      setDirectQuantity(initialQuantity && initialQuantity > 0 ? initialQuantity : 1);
      setSelectedSize(initialSize || directProduct.sizes?.[0] || '');
      setSelectedColor(initialColor || directProduct.colors?.[0] || '');
    } else {
      setSelectedSize('');
      setSelectedColor('');
    }
  }, [directProduct, initialQuantity, initialSize, initialColor]);

  useEffect(() => {
    if (isOpen) {
      idempotencyKeyRef.current = `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      submitLockRef.current = false;
      if (!customerName.trim() && activeCustomerProfile?.displayName) {
        setCustomerName(activeCustomerProfile.displayName);
      }
      if (!mobileNumber.trim() && activeCustomerProfile?.phone) {
        setMobileNumber(activeCustomerProfile.phone);
      }
    } else {
      setErrorMessage('');
      setCouponMsg(null);
    }
  }, [isOpen, activeCustomerProfile]);

  if (!isOpen) return null;

  // Determine items in this checkout: either single direct product or cart
  // Preserve URLs and compact thumbnails (<=45KB) so Admin always sees the product thumbnail
  const sanitizeOrderImage = (img?: string) =>
    img && typeof img === 'string' && img.length <= 45000 ? img : '';

  const itemsToOrder: OrderItem[] = directProduct
    ? [
        {
          productId: directProduct.id,
          productNameBn: directProduct.nameBn,
          productNameEn: directProduct.nameEn,
          quantity: directQuantity,
          unit: directProduct.unit,
          price:
            (directProduct.nameBn.includes('বিস্কুট') ||
              (directProduct.description && directProduct.description.includes('১০ কেজি'))) &&
            directQuantity >= 10
              ? 200
              : directProduct.salePrice,
          image: sanitizeOrderImage(directProduct.images?.[0]),
          ...(selectedSize ? { selectedSize } : {}),
          ...(selectedColor ? { selectedColor } : {}),
        },
      ]
    : cart.map((ci) => ({
        productId: ci.product.id,
        productNameBn: ci.product.nameBn,
        productNameEn: ci.product.nameEn,
        quantity: ci.quantity,
        unit: ci.product.unit,
        price: ci.product.salePrice,
        image: sanitizeOrderImage(ci.product.images?.[0]),
        ...(ci.selectedSize ? { selectedSize: ci.selectedSize } : {}),
        ...(ci.selectedColor ? { selectedColor: ci.selectedColor } : {}),
      }));

  const itemTotal = itemsToOrder.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Exact Union Delivery Info per user chart + Combo/Global Free Delivery
  const currentUnion = getUnionDeliveryInfo(union);
  const hasFreeDeliveryItem = directProduct
    ? Boolean(directProduct.freeDelivery)
    : cart.some((ci) => Boolean(ci.product.freeDelivery));
  const freeStatus = getFreeDeliveryStatus(itemTotal, hasFreeDeliveryItem, settings);
  const isFreeDelivery = freeStatus.isFree;

  const comboSummaryNote = directProduct?.comboSummary
    ? `[কম্বো বিবরণ: ${directProduct.comboSummary}]`
    : cart
        .filter((ci) => ci.product.isComboBundle && ci.product.comboSummary)
        .map((ci) => `[${ci.product.nameBn} ×${ci.quantity}: ${ci.product.comboSummary}]`)
        .join(' ');

  let deliveryCharge = 0;
  let deliveryChargeType: 'fixed' | 'negotiable' = 'fixed';
  let deliveryDisplayLabel = '';

  if (isFreeDelivery) {
    deliveryCharge = 0;
    deliveryChargeType = 'fixed';
    deliveryDisplayLabel = 'ফ্রি (৳০)';
  } else if (settings.deliveryZone === 'bangladesh') {
    deliveryCharge = settings.deliveryCharges?.bangladesh || 120;
    deliveryChargeType = 'fixed';
    deliveryDisplayLabel = `৳${deliveryCharge}`;
  } else if (settings.deliveryZone === 'khulna') {
    deliveryCharge = settings.deliveryCharges?.khulna || 70;
    deliveryChargeType = 'fixed';
    deliveryDisplayLabel = `৳${deliveryCharge}`;
  } else {
    // Paikgacha exact user rate:
    // ৭নং গদাইপুর: ২০ টাকা, ২নং কপিলমুনি: ৪০ টাকা, পৌরসভা: ৪০ টাকা
    // বাকি সব: আলোচনা সাপেক্ষে
    if (currentUnion.type === 'negotiable') {
      deliveryCharge = 0;
      deliveryChargeType = 'negotiable';
      deliveryDisplayLabel = 'আলোচনা সাপেক্ষে';
    } else {
      deliveryCharge = currentUnion.fee;
      deliveryChargeType = 'fixed';
      deliveryDisplayLabel = `৳${deliveryCharge}`;
    }
  }

  const hasValidLuckyClaim = Boolean(
    myLuckyClaim &&
      luckyCoupon &&
      myLuckyClaim.id === luckyCoupon.id &&
      luckyCoupon.active &&
      !luckyCoupon.isRedeemed
  );

  // Calculate active discount dynamically based on itemTotal
  let discountAmount = 0;
  let effectiveAppliedCoupon = appliedCoupon;
  if (appliedCoupon) {
    if (itemTotal < (appliedCoupon.minOrder || 0)) {
      effectiveAppliedCoupon = null;
      discountAmount = 0;
    } else if (appliedCoupon.discountType === 'percentage') {
      discountAmount = Math.round((itemTotal * appliedCoupon.discountValue) / 100);
    } else {
      discountAmount = Math.min(itemTotal, appliedCoupon.discountValue);
    }
  }

  const grandTotal = Math.max(0, itemTotal - discountAmount + deliveryCharge);

  const handleApplyCouponCode = (codeToTry?: string) => {
    const cleanCode = (codeToTry !== undefined ? codeToTry : couponInput).trim().toUpperCase();
    setCouponMsg(null);
    if (!cleanCode) {
      setCouponMsg({ type: 'error', text: 'কুপন কোড লিখুন।' });
      return;
    }

    // 1. Check user's won Lucky Scratch Coupon first
    if (hasValidLuckyClaim && myLuckyClaim && cleanCode === myLuckyClaim.code.toUpperCase()) {
      if (itemTotal < (myLuckyClaim.minOrder || 0)) {
        setCouponMsg({
          type: 'error',
          text: `এই ভাগ্য কুপনটি ব্যবহার করতে কমপক্ষে ৳${myLuckyClaim.minOrder} টাকার পণ্য থাকতে হবে।`,
        });
        return;
      }
      setAppliedCoupon({
        code: cleanCode,
        discountType: myLuckyClaim.discountType,
        discountValue: myLuckyClaim.discountValue,
        minOrder: myLuckyClaim.minOrder || 0,
        isLucky: true,
        claimToken: myLuckyClaim.claimToken,
      });
      setCouponInput(cleanCode);
      setCouponMsg({
        type: 'success',
        text: `🎉 আপনার জেতা ভাগ্য কুপন "${cleanCode}" সফলভাবে প্রয়োগ হয়েছে!`,
      });
      return;
    }

    // 2. Check regular admin coupons
    const match = (settings.coupons || []).find(
      (c) => c.active && c.code.trim().toUpperCase() === cleanCode
    );
    if (!match) {
      setCouponMsg({ type: 'error', text: 'কুপন কোডটি সঠিক নয় অথবা মেয়াদোত্তীর্ণ।' });
      return;
    }
    if (itemTotal < (match.minOrder || 0)) {
      setCouponMsg({
        type: 'error',
        text: `এই কুপনটি পেতে কমপক্ষে ৳${match.minOrder} টাকার অর্ডার করতে হবে।`,
      });
      return;
    }

    setAppliedCoupon({
      code: cleanCode,
      discountType: match.discountType,
      discountValue: match.discountValue,
      minOrder: match.minOrder || 0,
    });
    setCouponInput(cleanCode);
    setCouponMsg({
      type: 'success',
      text: `✓ কুপন "${cleanCode}" প্রয়োগ হয়েছে! (${
        match.discountType === 'percentage' ? `${match.discountValue}%` : `৳${match.discountValue}`
      } ছাড়)`,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!customerName.trim()) {
      setErrorMessage('আপনার নাম লিখুন');
      return;
    }

    const normalizedPhone = normalizeBanglaDigits(mobileNumber.trim());
    const cleanPhone = normalizedPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 11) {
      setErrorMessage('সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন (যেমন: 01932-813616 বা ০১৯৩২-৮১৩৬১৬)');
      return;
    }

    const resolvedVillage = village.trim() || houseRoadAddress.trim();
    const resolvedAddress = houseRoadAddress.trim() || village.trim();

    if (!resolvedVillage && !resolvedAddress) {
      setErrorMessage('অনুগ্রহ করে আপনার গ্রাম বা এলাকার ঠিকানা লিখুন');
      return;
    }

    if (itemsToOrder.length === 0) {
      setErrorMessage('অর্ডারের জন্য কোনো পণ্য নির্বাচন করা হয়নি');
      return;
    }

    if ((paymentMethod === 'bKash' || paymentMethod === 'Nagad') && transactionId.trim().length < 4) {
      setErrorMessage(
        `${paymentMethod === 'bKash' ? 'বিকাশ' : 'নগদ'} পেমেন্টের সঠিক Transaction ID (TrxID) লিখুন।`
      );
      return;
    }

    // Check delivery zone restriction
    if (settings.deliveryZone === 'paikgacha' && upazila !== 'পাইকগাছা') {
      setErrorMessage(
        'দুঃখিত! বর্তমানে আমাদের ডেলিভারি সেবা শুধুমাত্র পাইকগাছা উপজেলার জন্য প্রযোজ্য।'
      );
      return;
    }

    if (submitLockRef.current || isSubmitting) return;

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      const finalNotes = [
        isFreeDelivery
          ? freeStatus.reason === 'combo'
            ? '[🚚 ফ্রি ডেলিভারি কম্বো প্যাক]'
            : `[🚚 ফ্রি ডেলিভারি (৳${freeStatus.threshold}+ অর্ডার)]`
          : currentUnion.type === 'negotiable'
          ? '[ডেলিভারি চার্জ: আলোচনা সাপেক্ষে]'
          : '',
        comboSummaryNote,
        notes.trim(),
      ]
        .filter(Boolean)
        .join(' ');
      const newOrder = await submitOrder({
        customerName: customerName.trim(),
        mobileNumber: cleanPhone.startsWith('0') ? cleanPhone : '0' + cleanPhone,
        district,
        upazila,
        union,
        village: resolvedVillage,
        houseRoadAddress: resolvedAddress,
        items: itemsToOrder,
        itemTotal,
        deliveryCharge,
        deliveryChargeType,
        discountAmount,
        couponCode: effectiveAppliedCoupon ? effectiveAppliedCoupon.code : '',
        luckyClaimToken: effectiveAppliedCoupon?.isLucky ? effectiveAppliedCoupon.claimToken : undefined,
        grandTotal,
        notes: finalNotes,
        paymentMethod,
        paymentStatus: 'Pending',
        transactionId: paymentMethod === 'Cash on Delivery' ? '' : transactionId.trim().toUpperCase(),
        paymentSenderNumber:
          paymentMethod === 'Cash on Delivery' ? '' : normalizeBanglaDigits(paymentSenderNumber.trim()),
        idempotencyKey: idempotencyKeyRef.current,
      });

      idempotencyKeyRef.current = `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg(null);
      setTransactionId('');
      setPaymentSenderNumber('');
      onSuccess(newOrder);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'অর্ডার জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-emerald-100 my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-800 rounded-xl">
              <ShoppingBag className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wide">
                অর্ডার নিশ্চিতকরণ ফর্ম
              </h2>
              <p className="text-xs text-emerald-200">
                SUNDARBAN BD — ডেলিভারি সেবা: পাইকগাছা উপজেলা
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-emerald-300 hover:text-white hover:bg-emerald-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl flex items-center gap-2 text-rose-800 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Product Summary in this Order */}
          <div className="bg-gray-50 p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-gray-700">
              <span>অর্ডারকৃত পণ্যসমূহ ({itemsToOrder.length} টি)</span>
              <span>মূল্য</span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-gray-200/60 pr-1">
              {itemsToOrder.map((item, idx) => {
                const thumbSrc =
                  item.image ||
                  (directProduct?.id === item.productId
                    ? directProduct.images?.[0]
                    : cart.find((c) => c.product.id === item.productId)?.product.images?.[0]);
                return (
                  <div key={idx} className="pt-2 first:pt-0 flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {thumbSrc && (
                        <img
                          src={thumbSrc}
                          alt={item.productNameBn}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0 bg-white"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-gray-900 truncate">{item.productNameBn}</span>
                          <span className="text-gray-500 text-xs">
                            ({item.quantity} {item.unit} × {settings.currencySymbol}
                            {item.price})
                          </span>
                        </div>
                        {(item.selectedSize || item.selectedColor) && (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {item.selectedSize && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900">
                                সাইজ: {item.selectedSize}
                              </span>
                            )}
                            {item.selectedColor && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                কালার: {item.selectedColor}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-bold text-emerald-800 shrink-0 tabular-nums">
                      {settings.currencySymbol}
                      {item.price * item.quantity}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Variant pickers when ordering directly */}
            {directProduct && ((directProduct.sizes && directProduct.sizes.length > 0) || (directProduct.colors && directProduct.colors.length > 0)) && (
              <div className="pt-2 border-t border-gray-200 space-y-2 text-xs">
                {directProduct.sizes && directProduct.sizes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-600 font-semibold mr-1">সাইজ:</span>
                    {directProduct.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`px-2.5 py-1 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                          selectedSize === s
                            ? 'bg-emerald-800 text-white border-emerald-800'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-emerald-500'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                {directProduct.colors && directProduct.colors.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-600 font-semibold mr-1">কালার:</span>
                    {directProduct.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`px-2.5 py-1 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                          selectedColor === c
                            ? 'bg-emerald-800 text-white border-emerald-800'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-emerald-500'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Direct quantity adjustment if single item */}
            {directProduct && (
              <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-xs">
                <span className="text-gray-600 font-medium">পরিমাণ পরিবর্তন করুন:</span>
                <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-lg border border-gray-300">
                  <button
                    type="button"
                    onClick={() => setDirectQuantity(Math.max(1, directQuantity - 1))}
                    className="w-6 h-6 flex items-center justify-center font-bold text-gray-700 hover:bg-gray-100 rounded"
                  >
                    -
                  </button>
                  <span className="font-extrabold text-sm text-emerald-900 px-1">
                    {directQuantity} {directProduct.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDirectQuantity(
                        Math.min(directProduct.stockQuantity || 99, directQuantity + 1)
                      )
                    }
                    className="w-6 h-6 flex items-center justify-center font-bold text-gray-700 hover:bg-gray-100 rounded"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Customer Contact Information */}
          <div className="space-y-3">
            <h3 className="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">
                ১
              </span>
              ক্রেতার যোগাযোগের তথ্য
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  ক্রেতার সম্পূর্ণ নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  মোবাইল নম্বর (১১ ডিজিট) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Delivery Address (Paikgacha Upazila) */}
          <div className="space-y-3">
            <h3 className="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">
                ২
              </span>
              ডেলিভারি ঠিকানা (পাইকগাছা এলাকা)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">জেলা</label>
                <input
                  type="text"
                  value={district}
                  readOnly
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-gray-100 border border-gray-300 rounded-xl text-gray-700 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">উপজেলা</label>
                <input
                  type="text"
                  value={upazila}
                  readOnly
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-gray-100 border border-gray-300 rounded-xl text-gray-700 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  ইউনিয়ন / পৌরসভা <span className="text-rose-500">*</span>
                </label>
                <select
                  value={union}
                  onChange={(e) => setUnion(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white font-bold text-gray-900"
                >
                  {PAIKGACHA_DELIVERY_UNIONS.map((u) => (
                    <option key={u.name} value={u.name}>
                      {u.name} — {u.feeTextBn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Official Delivery Charge Rates based on user's exact specifications */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-800">
                  এলাকাভিত্তিক ডেলিভারি চার্জ তালিকা:
                </label>
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                  currentUnion.type === 'negotiable'
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}>
                  নির্বাচিত এলাকা: {deliveryDisplayLabel}
                </span>
              </div>

              {/* Quick union select pills */}
              <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 rounded-xl border border-gray-200 max-h-40 overflow-y-auto">
                {PAIKGACHA_DELIVERY_UNIONS.map((u) => (
                  <button
                    key={u.name}
                    type="button"
                    onClick={() => setUnion(u.name)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                      union === u.name
                        ? 'bg-emerald-800 text-white font-extrabold shadow-xs ring-2 ring-emerald-500'
                        : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 font-medium'
                    }`}
                  >
                    <span>{u.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-black ${
                        union === u.name
                          ? 'bg-emerald-950 text-amber-300'
                          : u.type === 'negotiable'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {u.feeTextBn}
                    </span>
                  </button>
                ))}
              </div>

              {/* Special instruction notice when Negotiable (আলোচনা সাপেক্ষে) */}
              {currentUnion.type === 'negotiable' && (
                <div className="p-3 bg-amber-50 border-2 border-amber-300 rounded-xl text-amber-950 text-xs space-y-1 animate-fadeIn">
                  <div className="flex items-center gap-1.5 font-black text-amber-900">
                    <Truck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>ডেলিভারি চার্জ আলোচনা সাপেক্ষে নির্ধারিত হবে</span>
                  </div>
                  <p className="text-[11px] text-amber-900 leading-relaxed font-medium">
                    দূরত্ব, যাতায়াত খরচ ও এলাকার অবস্থান অনুযায়ী অ্যাডমিন ডেলিভারি চার্জ নির্ধারণ করবেন। অর্ডার জমা দেওয়ার পর আমাদের প্রতিনিধি আপনার সঙ্গে কথা বলে কনফার্ম করবেন।
                  </p>
                  <p className="text-[11px] font-bold text-emerald-900 pt-0.5 flex flex-wrap gap-2">
                    <span>📞 যোগাযোগ: {OFFICIAL_PHONE_PRIMARY}</span>
                    <span>•</span>
                    <span>{OFFICIAL_PHONE_SECONDARY}</span>
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  গ্রাম বা পাড়ার নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="যেমন: গদাইপুর উত্তরপাড়া, সরল ইত্যাদি"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  বাড়ি ও রাস্তার বিবরণ <span className="text-gray-400 font-normal">(ঐচ্ছিক)</span>
                </label>
                <input
                  type="text"
                  value={houseRoadAddress}
                  onChange={(e) => setHouseRoadAddress(e.target.value)}
                  placeholder="যেমন: ব্রিজের পাশে, লাল বাড়ি, মোড়ের কাছে"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                বিশেষ কোনো নির্দেশনা (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="যেমন: বিকাল ৪টার পরে পৌঁছে দিলে ভালো হয়"
                className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 4: Payment Method */}
          <div className="space-y-2.5">
            <h3 className="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs">
                ৩
              </span>
              পেমেন্ট পদ্ধতি নির্বাচন
            </h3>

            <div className="grid grid-cols-3 gap-2.5">
              <label
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  paymentMethod === 'Cash on Delivery'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'Cash on Delivery'}
                  onChange={() => setPaymentMethod('Cash on Delivery')}
                  className="sr-only"
                />
                <CreditCard className="w-4 h-4 mb-1 text-emerald-700" />
                <span className="text-xs">ক্যাশ অন ডেলিভারি</span>
                <span className="text-[10px] text-gray-500">পণ্য পেয়ে টাকা</span>
              </label>

              <label
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  paymentMethod === 'bKash'
                    ? 'border-pink-600 bg-pink-50 text-pink-900 ring-2 ring-pink-500 font-bold'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'bKash'}
                  onChange={() => setPaymentMethod('bKash')}
                  className="sr-only"
                />
                <span className="font-black text-pink-600 text-xs mb-1">bKash</span>
                <span className="text-xs">বিকাশ পেমেন্ট</span>
                <span className="text-[10px] text-gray-500">{settings.paymentMethods.bkashNumber}</span>
              </label>

              <label
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  paymentMethod === 'Nagad'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 ring-2 ring-amber-500 font-bold'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'Nagad'}
                  onChange={() => setPaymentMethod('Nagad')}
                  className="sr-only"
                />
                <span className="font-black text-amber-600 text-xs mb-1">নগদ</span>
                <span className="text-xs">নগদ পেমেন্ট</span>
                <span className="text-[10px] text-gray-500">{settings.paymentMethods.nagadNumber}</span>
              </label>
            </div>
            {(paymentMethod === 'bKash' || paymentMethod === 'Nagad') && (
              <div
                className={`p-3.5 rounded-2xl border-2 space-y-3 animate-fadeIn ${
                  paymentMethod === 'bKash'
                    ? 'bg-pink-50/70 border-pink-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs space-y-0.5">
                    <span className="font-black text-gray-900 block">
                      {paymentMethod === 'bKash' ? 'বিকাশ (Send Money / Cash In)' : 'নগদ (Send Money / Cash In)'} নম্বর:
                    </span>
                    <span className="font-mono font-black text-sm text-emerald-900">
                      {paymentMethod === 'bKash'
                        ? settings.paymentMethods.bkashNumber
                        : settings.paymentMethods.nagadNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const num =
                        paymentMethod === 'bKash'
                          ? settings.paymentMethods.bkashNumber
                          : settings.paymentMethods.nagadNumber;
                      navigator.clipboard.writeText(num);
                      setCopiedPayNum(true);
                      setTimeout(() => setCopiedPayNum(false), 2000);
                    }}
                    className="px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-[11px] font-bold text-gray-800 flex items-center gap-1 shadow-2xs hover:bg-gray-50 cursor-pointer"
                  >
                    {copiedPayNum ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>নম্বর কপি</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-gray-700 font-medium">
                  উপরের নম্বরে মোট <strong className="text-emerald-900">৳{grandTotal}</strong> পাঠিয়ে নিচে প্রেরক নম্বর ও Transaction ID (TrxID) লিখুন। অ্যাডমিন যাচাই করে Paid নিশ্চিত করবেন।
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      প্রেরক মোবাইল নম্বর
                    </label>
                    <input
                      type="tel"
                      value={paymentSenderNumber}
                      onChange={(e) => setPaymentSenderNumber(e.target.value)}
                      placeholder="যে নম্বর থেকে পাঠিয়েছেন"
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Transaction ID (TrxID) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      placeholder="যেমন: BKA89X72PQ"
                      className="w-full px-3 py-2 text-xs font-mono uppercase border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Coupon & Single-Winner Lucky Coupon Apply Box */}
          <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-600" />
                <span>কুপন / প্রোমো কোড</span>
              </span>
              {effectiveAppliedCoupon && (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponMsg(null);
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  কুপন বাতিল করুন (×)
                </button>
              )}
            </div>

            {hasValidLuckyClaim && myLuckyClaim && effectiveAppliedCoupon?.code !== myLuckyClaim.code && (
              <div className="p-2.5 bg-gradient-to-r from-amber-100 to-emerald-100 border border-amber-300 rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-950">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    🎉 আপনার জেতা ভাগ্য কুপন ({myLuckyClaim.code}) প্রস্তুত!
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyCouponCode(myLuckyClaim.code)}
                  className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-[11px] font-black shrink-0 cursor-pointer"
                >
                  প্রয়োগ করুন
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="কুপন কোড লিখুন (যেমন: SUNDARBAN10)"
                className="flex-1 px-3 py-2 text-xs font-mono uppercase bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleApplyCouponCode()}
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shrink-0 cursor-pointer"
              >
                প্রয়োগ করুন
              </button>
            </div>

            {couponMsg && (
              <p
                className={`text-[11px] font-bold ${
                  couponMsg.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {couponMsg.text}
              </p>
            )}
          </div>

          {/* Section 5: Order Summary & Price Breakdown */}
          <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between text-gray-700">
              <span>পণ্যের মোট মূল্য:</span>
              <span className="font-semibold text-gray-900">
                {settings.currencySymbol}
                {itemTotal}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>কুপন ছাড় ({effectiveAppliedCoupon?.code}):</span>
                <span>
                  -{settings.currencySymbol}
                  {discountAmount}
                </span>
              </div>
            )}
            <div className="flex justify-between text-gray-700">
              <span>ডেলিভারি চার্জ ({union}):</span>
              <span
                className={`font-bold ${
                  isFreeDelivery
                    ? 'text-emerald-700'
                    : currentUnion.type === 'negotiable'
                    ? 'text-amber-800'
                    : 'text-gray-900'
                }`}
              >
                {deliveryDisplayLabel}
              </span>
            </div>
            {isFreeDelivery && (
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-2.5 py-1.5">
                <Truck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span>
                  {freeStatus.reason === 'combo'
                    ? 'ফ্রি ডেলিভারি কম্বো প্যাকে ডেলিভারি চার্জ সম্পূর্ণ মওকুফ!'
                    : `৳${freeStatus.threshold}+ অর্ডারে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি!`}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center text-base sm:text-lg font-black text-emerald-950 pt-2 border-t border-emerald-200">
              <span>সর্বমোট প্রদেয় মূল্য:</span>
              <span className="text-right">
                {settings.currencySymbol}{grandTotal}
                {currentUnion.type === 'negotiable' && !isFreeDelivery ? (
                  <span className="block text-xs font-bold text-amber-800 mt-0.5">
                    + ডেলিভারি চার্জ (আলোচনা সাপেক্ষে)
                  </span>
                ) : null}
              </span>
            </div>
          </div>

          {/* Admin Verification note */}
          <div className="flex items-center gap-2 text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              ফর্ম সাবমিট করলে অর্ডারটি Pending অবস্থায় জমা হবে এবং অ্যাডমিন যাচাই করে কনফার্ম করবেন।
            </span>
          </div>

          {/* Inline Error Alert directly above Submit Button so mobile buyers always see it */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-rose-800 text-xs sm:text-sm font-semibold">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
              {/লগইন|Google|নম্বর/i.test(errorMessage) && !isCustomerLoggedIn && (
                <button
                  type="button"
                  onClick={() => openLoginModal(() => setErrorMessage(''))}
                  className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-black shrink-0 cursor-pointer"
                >
                  লগইন করুন (নম্বর / Google)
                </button>
              )}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>অর্ডার জমা হচ্ছে...</span>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 text-amber-300" />
                  <span>অর্ডার জমা দিন (Submit Order)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
