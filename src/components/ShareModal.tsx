import React, { useState } from 'react';
import { X, Copy, Check, Share2, Facebook, MessageCircle, Send, QrCode, Download } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './common/BrandLogo';
import { getActiveBrandShareUrl } from '../utils/shareUrl';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, product }) => {
  const { settings } = useStore();
  const [copied, setCopied] = useState(false);
  const [promoCopied, setPromoCopied] = useState(false);
  const [showQr, setShowQr] = useState(true);

  if (!isOpen) return null;

  const BASE_PUBLIC_URL = getActiveBrandShareUrl(settings.customDomainUrl);
  const STANDALONE_PUBLIC_URL = product
    ? `${BASE_PUBLIC_URL}/?product=${encodeURIComponent(product.id)}`
    : BASE_PUBLIC_URL;

  const shareTitle = product
    ? `${product.nameBn} – ${settings.brandName || 'SUNDARBAN BD'}`
    : `${settings.brandName || 'SUNDARBAN BD'} — ${settings.tagline || 'বাংলাদেশের অনলাইন মার্কেটপ্লেস'}`;
  const shareText = product
    ? `${product.nameBn} মাত্র ৳${product.salePrice}/${product.unit}। পাইকগাছায় দ্রুত হোম ডেলিভারি পেতে এখনই অর্ডার করুন:\n${STANDALONE_PUBLIC_URL}`
    : `সুন্দরবন বিডি (SUNDARBAN BD) — পাইকগাছার বিশ্বস্ত অনলাইন মার্কেটপ্লেস! ঘরে বসে তাজা বাজার অর্ডার করতে ভিজিট করুন:\n${STANDALONE_PUBLIC_URL}`;

  const fbPromoPostText = product
    ? `🛒 ঘরে বসেই অর্ডার করুন "${product.nameBn}"!\n💰 বিশেষ মূল্য: মাত্র ৳${product.salePrice} / ${product.unit}\n🚚 পাইকগাছা দ্রুত হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি (COD)\n📞 হটলাইন: ${settings.officialPhone || '01932-813616'} / ${settings.secondaryPhone || '01913178633'}\n👇 অর্ডার করতে সরাসরি লিংকে ক্লিক করুন:\n${STANDALONE_PUBLIC_URL}`
    : `🌿 সুন্দরবন বিডি (SUNDARBAN BD) — পাইকগাছার সেরা অনলাইন শপিং মার্কেটপ্লেস!\n\n✅ দেশি ও ব্রয়লার মুরগি, তাজা মাছ, খাঁটি মধু, গ্রোসারি, ফাস্টফুড ও বেকারি আইটেম\n🚚 ডেলিভারি চার্জ: গদাইপুর মাত্র ২০ টাকা, পৌরসভা ও কপিলমুনি ৫০ টাকা!\n💵 পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারি অথবা বিকাশ/নগদে পেমেন্ট।\n\n📞 সরাসরি অর্ডার/হোয়াটসঅ্যাপ: ${settings.officialPhone || '01932-813616'}, ${settings.secondaryPhone || '01913178633'}\n🌐 আমাদের ওয়েবসাইট ভিজিট করুন:\n${STANDALONE_PUBLIC_URL}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(STANDALONE_PUBLIC_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyPromo = () => {
    navigator.clipboard.writeText(fbPromoPostText);
    setPromoCopied(true);
    setTimeout(() => setPromoCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: STANDALONE_PUBLIC_URL,
        });
      } catch (e) {
        console.warn('Native share cancelled or failed:', e);
      }
    } else {
      handleCopy();
    }
  };

  const shareToWhatsapp = () => {
    const text = encodeURIComponent(shareText);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const shareToFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(STANDALONE_PUBLIC_URL)}`,
      '_blank',
      'width=600,height=400'
    );
  };

  const shareToMessenger = () => {
    window.open(
      `fb-messenger://share/?link=${encodeURIComponent(STANDALONE_PUBLIC_URL)}`,
      '_blank'
    );
  };

  const shareToTelegram = () => {
    const text = encodeURIComponent(shareText);
    const url = encodeURIComponent(STANDALONE_PUBLIC_URL);
    window.open(`https://t.me/share/url?url=${url}&text=${text}`, '_blank');
  };

  const OFFICIAL_QR_IMAGE = '/assets/aistudio/Sundarban_BD__9c000be8.png';
  const qrCodeUrl = product
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
        STANDALONE_PUBLIC_URL
      )}`
    : OFFICIAL_QR_IMAGE;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-100 my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
            <div>
              <h3 className="font-extrabold text-sm sm:text-base">
                {product ? 'পণ্যটি শেয়ার ও প্রচার করুন' : 'মার্কেটপ্লেস শেয়ার ও প্রচার করুন'}
              </h3>
              <p className="text-[11px] text-emerald-200">সুন্দরবন বিডি (SUNDARBAN BD)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {product && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl border border-gray-200">
              <img
                src={
                  product.images?.[0] ||
                  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&q=80'
                }
                alt={product.nameBn}
                className="w-14 h-14 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-gray-900 text-xs sm:text-sm truncate">
                  {product.nameBn}
                </h4>
                <p className="text-xs text-emerald-800 font-extrabold">
                  {settings.currencySymbol}
                  {product.salePrice} / {product.unit}
                </p>
              </div>
            </div>
          )}

          {/* Share Channels */}
          <div className="grid grid-cols-4 gap-2.5 pt-1">
            <button
              onClick={shareToWhatsapp}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <MessageCircle className="w-5 h-5 fill-white" />
              </div>
              <span className="text-[11px] font-bold">WhatsApp</span>
            </button>

            <button
              onClick={shareToFacebook}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-800 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Facebook className="w-5 h-5 fill-white" />
              </div>
              <span className="text-[11px] font-bold">Facebook</span>
            </button>

            <button
              onClick={shareToTelegram}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-800 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                <Send className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold">Telegram</span>
            </button>

            <button
              onClick={() => setShowQr(!showQr)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-purple-50 hover:bg-purple-100 text-purple-800 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <QrCode className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold">QR কোড</span>
            </button>
          </div>

          {/* QR Code display */}
          {showQr && (
            <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex flex-col items-center text-center space-y-2.5">
              <div className="bg-white p-2 rounded-2xl border-2 border-emerald-600/30 shadow-xs w-44 h-44 flex items-center justify-center overflow-hidden">
                <img
                  src={qrCodeUrl}
                  alt="SUNDARBAN BD QR Code"
                  className="w-full h-full object-contain object-top"
                />
              </div>
              <p className="text-[11px] text-emerald-950 font-semibold leading-relaxed">
                দোকান বা পোস্টারে প্রিন্ট করে রাখুন — ক্রেতা স্ক্যান করলেই সরাসরি ওয়েবসাইট খুলবে
              </p>
              <a
                href={qrCodeUrl}
                download={product ? `Sundarban-BD-${product.id}-QR.png` : 'Sundarban-BD-QR.png'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-2xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>QR কোড ডাউনলোড করুন</span>
              </a>
            </div>
          )}

          {/* Ready-to-Post Facebook Group & WhatsApp Promo Copy */}
          <div className="bg-amber-50/90 p-3.5 rounded-2xl border border-amber-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-amber-950">
                📣 ফেসবুক গ্রুপ ও WhatsApp প্রচার পোস্ট (রেডি টেক্সট)
              </span>
              <button
                type="button"
                onClick={handleCopyPromo}
                className="px-3 py-1 bg-amber-400 hover:bg-amber-500 text-gray-950 text-[11px] font-black rounded-lg flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
              >
                {promoCopied ? <Check className="w-3.5 h-3.5 text-emerald-800" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{promoCopied ? 'কপি হয়েছে ✓' : 'পোস্ট কপি করুন'}</span>
              </button>
            </div>
            <p className="text-[11px] text-gray-700 whitespace-pre-line bg-white/80 p-2.5 rounded-xl border border-amber-200/70 max-h-28 overflow-y-auto leading-relaxed">
              {fbPromoPostText}
            </p>
          </div>

          {/* Link Copy Box */}
          <div className="flex items-center gap-2 p-2.5 bg-gray-100 rounded-2xl border border-gray-200">
            <input
              type="text"
              readOnly
              value={STANDALONE_PUBLIC_URL}
              className="flex-1 bg-transparent px-2 text-xs font-mono font-bold text-gray-800 outline-none truncate select-all"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-amber-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'কপি হয়েছে!' : 'লিংক কপি'}</span>
            </button>
          </div>

          {/* Direct Open in New Tab Button */}
          <a
            href={STANDALONE_PUBLIC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs"
          >
            <span>🌐 নতুন ট্যাবে ওয়েবসাইটটি সরাসরি খুলুন ↗</span>
          </a>

          {/* Native Share button for Mobile */}
          <button
            onClick={handleNativeShare}
            className="w-full py-2.5 bg-gray-900 hover:bg-black text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Share2 className="w-4 h-4 text-amber-300" />
            <span>ফোনের শেয়ার অপশনে পাঠান</span>
          </button>
        </div>
      </div>
    </div>
  );
};
