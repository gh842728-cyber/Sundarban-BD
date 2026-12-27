import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Gift,
  Sparkles,
  Trophy,
  Copy,
  Check,
  AlertCircle,
  ShoppingBag,
  Sparkle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface LuckyScratchCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToCheckout?: () => void;
}

export const LuckyScratchCouponModal: React.FC<LuckyScratchCouponModalProps> = ({
  isOpen,
  onClose,
  onApplyToCheckout,
}) => {
  const { luckyCoupon, myLuckyClaim, claimLuckyCoupon, settings, cartCount } = useStore();

  const [claimerName, setClaimerName] = useState('');
  const [claimerPhone, setClaimerPhone] = useState('');
  const [isUnlockedToScratch, setIsUnlockedToScratch] = useState(false);
  const [scratchPercent, setScratchPercent] = useState(0);
  const [isClaiming, setIsClaiming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [justWonCode, setJustWonCode] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasTriggeredClaimRef = useRef(false);

  const isMyWinActive = Boolean(
    luckyCoupon && myLuckyClaim && myLuckyClaim.id === luckyCoupon.id
  );
  const effectiveWinnerCode =
    justWonCode || (isMyWinActive ? myLuckyClaim?.code : null);

  // Paint scratch foil overlay whenever canvas opens in scratchable state
  const initScratchSurface = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#065f46');
    grad.addColorStop(0.5, '#047857');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal shimmer stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let i = -h; i < w + h; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 12, 0);
      ctx.lineTo(i - 40, h);
      ctx.lineTo(i - 52, h);
      ctx.closePath();
      ctx.fill();
    }

    // Center prompt
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🪙 এখানে আঙুল বা মাউস দিয়ে ঘষুন!', w / 2, h / 2 - 12);

    ctx.fillStyle = '#ffffff';
    ctx.font = '12px sans-serif';
    ctx.fillText('সবার আগে যিনি ঘষবেন — একমাত্র তিনিই পাবেন ১টি কুপন', w / 2, h / 2 + 16);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg('');
      setJustWonCode(null);
      setScratchPercent(0);
      hasTriggeredClaimRef.current = false;
      isDrawingRef.current = false;
      return;
    }
    if (isUnlockedToScratch && !isMyWinActive && !luckyCoupon?.isClaimed) {
      hasTriggeredClaimRef.current = false;
      setScratchPercent(0);
      const t = setTimeout(initScratchSurface, 50);
      return () => clearTimeout(t);
    }
  }, [isOpen, isUnlockedToScratch, isMyWinActive, luckyCoupon?.isClaimed, initScratchSurface]);

  if (!isOpen) return null;

  const triggerClaim = async () => {
    if (hasTriggeredClaimRef.current || isClaiming) return;
    hasTriggeredClaimRef.current = true;
    setErrorMsg('');
    setIsClaiming(true);
    try {
      const res = await claimLuckyCoupon(claimerName.trim(), claimerPhone.trim());
      if (res.won && res.code) {
        setJustWonCode(res.code);
      } else {
        setErrorMsg(res.error || 'দুঃখিত! কুপনটি অন্য কেউ নিয়ে নিয়েছেন।');
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      hasTriggeredClaimRef.current = false;
    } finally {
      setIsClaiming(false);
    }
  };

  const calculateScratchedRatio = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const imgData = ctx.getImageData(0, 0, w, h).data;
    let transparentPixels = 0;
    const step = 16; // sample every 4th pixel for crisp speed on mobile
    let totalSampled = 0;
    for (let i = 3; i < imgData.length; i += step) {
      totalSampled++;
      if (imgData[i] < 64) {
        transparentPixels++;
      }
    }
    return totalSampled > 0 ? Math.round((transparentPixels / totalSampled) * 100) : 0;
  };

  const scratchAtPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || hasTriggeredClaimRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    const pct = calculateScratchedRatio(ctx, canvas.width, canvas.height);
    setScratchPercent(pct);

    if (pct >= 30 && !hasTriggeredClaimRef.current) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      triggerClaim();
    }
  };

  const handleStartScratch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (claimerName.trim().length < 2) {
      setErrorMsg('ঘষার আগে আপনার নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    setIsUnlockedToScratch(true);
  };

  const handleCopyCode = () => {
    if (!effectiveWinnerCode) return;
    navigator.clipboard.writeText(effectiveWinnerCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const prizeText = luckyCoupon
    ? luckyCoupon.discountType === 'percentage'
      ? `${luckyCoupon.discountValue}% বিশেষ ছাড়`
      : `${settings.currencySymbol}${luckyCoupon.discountValue} ফ্ল্যাট ছাড়`
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border-2 border-amber-300 my-6"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-amber-700 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-400 text-emerald-950 rounded-2xl shadow-md">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black flex items-center gap-1.5">
                <span>ভাগ্যের ঘষা কুপন</span>
                <span className="text-[10px] bg-amber-300 text-emerald-950 px-2 py-0.5 rounded-full font-black">
                  LIVE
                </span>
              </h2>
              <p className="text-[11px] text-amber-100">
                আলাদা ১টি স্পেশাল কুপন — জিতবেন শুধু ১ জন!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-amber-100 hover:text-white hover:bg-black/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {!luckyCoupon || !luckyCoupon.active ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                <Gift className="w-7 h-7" />
              </div>
              <h3 className="text-base font-black text-gray-800">
                এই মুহূর্তে কোনো ভাগ্য কুপন চালু নেই
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                অ্যাডমিন নতুন ভাগ্যের ঘষা কুপন ছাড়লে সাথে সাথে এখানে লাইভ আপডেট চলে আসবে।
              </p>
            </div>
          ) : effectiveWinnerCode ? (
            /* State A: Current visitor WON! */
            <div className="bg-gradient-to-br from-emerald-50 via-amber-50 to-emerald-100 border-2 border-emerald-500 rounded-2xl p-5 text-center space-y-3.5 animate-fadeIn">
              <div className="w-14 h-14 bg-amber-400 text-emerald-950 rounded-full flex items-center justify-center mx-auto shadow-lg">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                  🎉 অভিনন্দন! আপনিই এই রাউন্ডের একমাত্র বিজয়ী!
                </span>
                <h3 className="text-xl font-black text-emerald-950 mt-2">{prizeText}</h3>
                {luckyCoupon.minOrder > 0 && (
                  <p className="text-xs text-gray-600 mt-0.5">
                    সর্বনিম্ন অর্ডার: {settings.currencySymbol}
                    {luckyCoupon.minOrder}
                  </p>
                )}
              </div>

              <div className="bg-white border-2 border-dashed border-emerald-600 rounded-2xl p-3 flex items-center justify-between gap-2">
                <div className="text-left">
                  <span className="text-[10px] text-gray-500 font-semibold block">
                    আপনার গোপন কুপন কোড:
                  </span>
                  <span className="text-xl font-black tracking-widest text-emerald-900 font-mono">
                    {effectiveWinnerCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-3 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>

              {luckyCoupon.isRedeemed ? (
                <div className="p-2.5 bg-gray-100 rounded-xl text-xs font-bold text-gray-600">
                  ✓ এই কুপনটি ইতিমধ্যে অর্ডার {luckyCoupon.redeemedOrderId || ''}-এ ব্যবহার হয়ে গেছে।
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-emerald-900 font-medium">
                    চেকআউট করার সময় এই কোডটি অটোমেটিক দেখানো হবে অথবা কপি করে বসাতে পারবেন।
                  </p>
                  {onApplyToCheckout && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onApplyToCheckout();
                      }}
                      className="w-full py-3 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4 text-amber-300" />
                      <span>
                        {cartCount > 0
                          ? 'এখনই চেকআউট করে কুপন ব্যবহার করুন'
                          : 'পণ্য বাছাই করতে দোকানে ফিরুন'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : luckyCoupon.isClaimed ? (
            /* State B: Claimed live by another customer */
            <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-5 text-center space-y-3">
              <div className="w-14 h-14 bg-amber-200 text-amber-900 rounded-full flex items-center justify-center mx-auto">
                <Trophy className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <span className="inline-block text-[11px] font-black bg-rose-600 text-white px-2.5 py-0.5 rounded-full">
                  এই রাউন্ড শেষ — ১ জন জিতে নিয়েছেন!
                </span>
                <h3 className="text-base font-black text-gray-900 pt-1">
                  🎉 বিজয়ী: {luckyCoupon.claimedByName || 'সম্মানিত ক্রেতা'}
                </h3>
                <p className="text-xs text-gray-700 font-medium">
                  পুরস্কার ছিল: <strong className="text-emerald-800">{prizeText}</strong>
                </p>
                {luckyCoupon.claimedAt && (
                  <p className="text-[11px] text-gray-500">
                    সময়: {new Date(luckyCoupon.claimedAt).toLocaleString('bn-BD')}
                  </p>
                )}
              </div>
              <p className="text-[11px] bg-white p-3 rounded-xl border border-amber-200 text-gray-600">
                নতুন ভাগ্য কুপন অ্যাডমিন চালু করলে সাথে সাথে এখানে লাইভ দেখতে পাবেন এবং আবার ঘষার সুযোগ পাবেন!
              </p>
            </div>
          ) : (
            /* State C: Active & Unclaimed — Scratch to Win! */
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-amber-50 to-emerald-50 border border-amber-200 rounded-2xl p-4 text-center space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3 text-amber-600" /> মাত্র ১টি কুপন বাকি আছে!
                </span>
                <h3 className="text-lg font-black text-emerald-950">{luckyCoupon.title}</h3>
                <p className="text-xs text-gray-600">{luckyCoupon.subtitle}</p>
                <div className="pt-1 flex items-center justify-center gap-2 text-xs font-black text-amber-800">
                  <span>পুরস্কার: {prizeText}</span>
                  {luckyCoupon.minOrder > 0 && (
                    <>
                      <span>•</span>
                      <span>ন্যূনতম অর্ডার ৳{luckyCoupon.minOrder}</span>
                    </>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {!isUnlockedToScratch ? (
                <form onSubmit={handleStartScratch} className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-200">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      আপনার নাম <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={claimerName}
                      onChange={(e) => setClaimerName(e.target.value)}
                      placeholder="যেমন: মোঃ হাসান"
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      মোবাইল নম্বর (ঐচ্ছিক)
                    </label>
                    <input
                      type="tel"
                      value={claimerPhone}
                      onChange={(e) => setClaimerPhone(e.target.value)}
                      placeholder="017xxxxxxxx"
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-gray-950 font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkle className="w-4 h-4" />
                    <span>ঘষা কার্ড খুলুন ও ভাগ্য পরীক্ষা করুন</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative rounded-2xl overflow-hidden border-2 border-amber-400 shadow-lg select-none bg-gradient-to-br from-amber-50 to-emerald-50 h-40 flex items-center justify-center">
                    {/* Revealed prize backdrop behind foil */}
                    <div className="text-center p-4 space-y-1">
                      <p className="text-xs font-bold text-emerald-700">🎉 কুপন জিতেছেন!</p>
                      <p className="text-2xl font-black text-emerald-950">{prizeText}</p>
                      <p className="text-[11px] text-gray-600">
                        {isClaiming ? 'যাচাই করা হচ্ছে...' : 'আরও একটু ঘষুন...'}
                      </p>
                    </div>

                    {/* Interactive HTML5 Scratch Canvas */}
                    <canvas
                      ref={canvasRef}
                      width={420}
                      height={160}
                      style={{ touchAction: 'none' }}
                      onMouseDown={(e) => {
                        isDrawingRef.current = true;
                        scratchAtPoint(e.clientX, e.clientY);
                      }}
                      onMouseMove={(e) => {
                        if (isDrawingRef.current) scratchAtPoint(e.clientX, e.clientY);
                      }}
                      onMouseUp={() => {
                        isDrawingRef.current = false;
                      }}
                      onMouseLeave={() => {
                        isDrawingRef.current = false;
                      }}
                      onTouchStart={(e) => {
                        isDrawingRef.current = true;
                        const t = e.touches[0];
                        if (t) scratchAtPoint(t.clientX, t.clientY);
                      }}
                      onTouchMove={(e) => {
                        if (!isDrawingRef.current) return;
                        const t = e.touches[0];
                        if (t) scratchAtPoint(t.clientX, t.clientY);
                      }}
                      onTouchEnd={() => {
                        isDrawingRef.current = false;
                      }}
                      className="absolute inset-0 w-full h-full cursor-crosshair"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>ঘষা সম্পন্ন: {scratchPercent}%</span>
                    <button
                      type="button"
                      disabled={isClaiming}
                      onClick={triggerClaim}
                      className="text-emerald-700 hover:underline font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isClaiming ? 'সংগ্রহ হচ্ছে...' : 'সম্পূর্ণ ঘষে খুলে ফেলুন ➔'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
