import React from 'react';
import {
  Download,
  Smartphone,
  Share2,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useStore } from '../../context/StoreContext';

interface PWAInstallButtonProps {
  variant?: 'nav' | 'hero' | 'floating' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'nav',
  className = '',
}) => {
  const {
    isInstalled,
    isInstallable,
    isIOS,
    isAndroid,
    isInAppBrowser,
    chromeIntentUrl,
    isInIframe,
    showGuideModal,
    setShowGuideModal,
    install,
  } = usePWAInstall();
  const { settings } = useStore();

  const brandName = (settings.brandName || 'SUNDARBAN BD').trim();
  const brandTagline = (settings.tagline || 'বাংলাদেশের অনলাইন মার্কেটপ্লেস').trim();
  const appIconSrc =
    settings.logoUrl && settings.logoUrl.trim() !== '' && settings.logoUrl !== '/logo.png'
      ? settings.logoUrl
      : '/pwa-192x192.png?v=20261227';
  const standaloneInstallUrl =
    typeof window !== 'undefined' && !window.location.hostname.includes('ais-dev-')
      ? `${window.location.origin}/?install=1`
      : 'https://sundarban-bd.onrender.com/?install=1';

  // If already installed and running as standalone app, hide install buttons
  if (isInstalled) {
    return null;
  }

  const renderModal = () => {
    if (!showGuideModal) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
        <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden text-gray-800">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white p-5 relative">
            <button
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
                <img
                  src={appIconSrc}
                  alt={brandName}
                  className="w-full h-full object-contain rounded-xl"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/pwa-192x192.png?v=20261227';
                  }}
                />
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>অফিসিয়াল লাইভ অ্যাপ</span>
                </div>
                <h3 className="text-lg font-black leading-tight text-white truncate">{brandName}</h3>
                <p className="text-xs text-emerald-200 truncate">{brandTagline}</p>
              </div>
            </div>
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Phone Home Screen Preview */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-950 flex items-center gap-3.5">
              <div className="flex flex-col items-center shrink-0 bg-white border border-gray-200 rounded-2xl p-2 shadow-2xs w-20">
                <img
                  src={appIconSrc}
                  alt={brandName}
                  className="w-11 h-11 rounded-xl object-contain"
                />
                <span className="text-[9px] font-black text-gray-900 mt-1 text-center leading-tight line-clamp-1">
                  {brandName}
                </span>
              </div>
              <div>
                <p className="font-bold flex items-center gap-1 text-emerald-900">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>ফোনে আসল নাম ও লোগোসহ সেভ হবে</span>
                </p>
                <p className="text-emerald-800 mt-0.5 leading-relaxed text-[11px]">
                  ডাউনলোড করার পর আপনার ফোনের স্ক্রিনে <strong>{brandName}</strong> নাম ও লোগো থাকবে এবং সব পণ্যের <strong>লাইভ আপডেট</strong> সবসময় চালু থাকবে।
                </p>
              </div>
            </div>

            {/* If direct native 1-tap install prompt is available */}
            {isInstallable && (
              <div className="text-center py-1">
                <button
                  onClick={() => install()}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-black text-sm rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Download className="w-5 h-5 text-amber-300" />
                  <span>১-ক্লিকে সরাসরি {brandName} অ্যাপ ইনস্টল করুন</span>
                </button>
                <p className="text-[11px] text-emerald-700 font-semibold mt-1.5">
                  ইনস্টল করার পরেও সব পণ্য, দাম ও অর্ডারের লাইভ আপডেট সবসময় চালু থাকবে!
                </p>
              </div>
            )}

            {/* When opened inside Facebook / Messenger / WhatsApp / Instagram in-app browser */}
            {!isInstallable && isInAppBrowser && (
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-center space-y-2.5">
                <p className="text-xs font-black text-amber-950">
                  Facebook/মেসেঞ্জারের ভেতর থেকে আসল অ্যাপ ইনস্টল হয় না—শুধু শর্টকাট হয়!
                </p>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  {isAndroid
                    ? 'নিচের বাটনে চাপ দিয়ে সরাসরি Google Chrome-এ খুলুন, তাহলে একদম আসল ফুল-স্ক্রিন অ্যাপ হিসেবে ফোনে ইনস্টল হবে:'
                    : 'উপরে বা নিচের মেনু থেকে "Open in Safari" দিয়ে খুলুন, তারপর "Add to Home Screen" দিন।'}
                </p>
                {isAndroid && chromeIntentUrl && (
                  <a
                    href={chromeIntentUrl}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>১-ক্লিকে Chrome-এ খুলে আসল অ্যাপ ইনস্টল করুন ↗</span>
                  </a>
                )}
              </div>
            )}

            {/* When viewed inside an iframe (like preview), Chrome requires opening the standalone URL to allow 1-tap app install */}
            {!isInstallable && isInIframe && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-center space-y-2">
                <p className="text-xs font-bold text-amber-950">
                  এখান থেকে সরাসরি অ্যাপ ডাউনলোড করতে নিচের বাটনে চাপ দিয়ে মূল ব্রাউজারে খুলুন:
                </p>
                <a
                  href={standaloneInstallUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>মূল ব্রাউজারে খুলে অ্যাপ ডাউনলোড করুন ↗</span>
                </a>
              </div>
            )}

            {/* Easy step-by-step guide */}
            <div className="space-y-3 pt-1">
              <h4 className="font-extrabold text-xs text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-700" />
                <span>
                  {isIOS
                    ? 'আইফোন / আইপ্যাডে ইনস্টল করার নিয়ম (iOS Safari)'
                    : 'অ্যান্ড্রয়েড ফোনে অ্যাপ নামানোর সহজ নিয়ম'}
                </span>
              </h4>

              {isIOS ? (
                // iOS Safari Steps
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ১
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">Safari ব্রাউজারের শেয়ার বাটনে চাপুন</p>
                      <p className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                        নিচের দিকে <Share2 className="w-3.5 h-3.5 text-blue-600 inline" /> (Share) আইকনটি রয়েছে।
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ২
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">'Add to Home Screen' চাপুন</p>
                      <p className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                        একটু নিচে স্ক্রল করে <PlusSquare className="w-3.5 h-3.5 text-gray-700 inline" /> 'Add to Home Screen' অপশনে চাপ দিন।
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ৩
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">উপরে 'Add' বাটনে ক্লিক করুন</p>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        সাথে সাথে আপনার ফোনের হোম স্ক্রিনে সুন্দর SUNDARBAN BD অ্যাপ যোগ হয়ে যাবে!
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                // Android Chrome Steps
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ১
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">ব্রাউজারের ৩টি ডটে (⋮) চাপুন</p>
                      <p className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                        Chrome ব্রাউজারের উপরে ডান কোণায় <MoreVertical className="w-3.5 h-3.5 text-gray-700 inline" /> তিনটি ডট বাটনে ক্লিক করুন।
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ২
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">'Install app' বা 'Add to Home screen' চাপুন</p>
                      <p className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                        মেন্যু থেকে <Download className="w-3.5 h-3.5 text-emerald-700 inline" /> 'অ্যাপ ইনস্টল করুন' অথবা 'হোম স্ক্রিনে যোগ করুন' নির্বাচন করুন।
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                      ৩
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">'Install' বা 'যোগ করুন' বাটনে ক্লিক করুন</p>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        কয়েক সেকেন্ডের মধ্যেই আসল মোবাইল অ্যাপের মতো আপনার ফোনের স্ক্রিনে আইকন বসে যাবে।
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-5 py-3.5 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[11px] text-gray-500">SUNDARBAN BD • নিরাপদ PWA</span>
            <button
              onClick={() => setShowGuideModal(false)}
              className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Nav button (Header)
  if (variant === 'nav') {
    return (
      <>
        <button
          onClick={install}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-bold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-2xs transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${className}`}
          title="ফোনে অ্যাপটি ডাউনলোড / ইনস্টল করুন"
        >
          <Download className="w-3.5 h-3.5 text-emerald-950 shrink-0" />
          <span className="sm:hidden">অ্যাপ</span>
          <span className="hidden sm:inline">অ্যাপ ডাউনলোড</span>
        </button>
        {renderModal()}
      </>
    );
  }

  // Hero button (Banner)
  if (variant === 'hero') {
    return (
      <>
        <button
          onClick={install}
          className={`px-3.5 py-2 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${className}`}
          title="ফোনে অ্যাপটি নামিয়ে নিন"
        >
          <Download className="w-4 h-4 text-emerald-950 shrink-0" />
          <span>অ্যাপ ডাউনলোড</span>
        </button>
        {renderModal()}
      </>
    );
  }

  // Card / Banner format for Footer or Homepage Section
  if (variant === 'card') {
    return (
      <>
        <div
          className={`bg-gradient-to-r from-emerald-900 to-teal-900 border border-emerald-700/60 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl ${className}`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-white rounded-2xl p-1 shadow-md flex items-center justify-center shrink-0">
              <img
                src={appIconSrc}
                alt={brandName}
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div>
              <h4 className="font-black text-sm sm:text-base text-amber-300">
                {brandName} অ্যাপ আপনার ফোনে ডাউনলোড করুন!
              </h4>
              <p className="text-xs text-emerald-200 mt-0.5">
                {brandName} নাম ও লোগোসহ ফোনে সেভ হবে এবং সব লাইভ আপডেট সবসময় চালু থাকবে।
              </p>
            </div>
          </div>
          <button
            onClick={install}
            className="w-full sm:w-auto shrink-0 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-gray-950" />
            <span>এখনই অ্যাপ নামান</span>
          </button>
        </div>
        {renderModal()}
      </>
    );
  }

  // Floating variant (Bottom right for mobile users)
  return (
    <>
      <button
        onClick={install}
        className={`fixed bottom-20 right-4 z-40 bg-emerald-800 text-white hover:bg-emerald-700 px-3.5 py-2.5 rounded-full shadow-xl border-2 border-emerald-400 flex items-center gap-2 cursor-pointer transition-transform active:scale-95 ${className}`}
        title="অ্যাপ ডাউনলোড করুন"
      >
        <Download className="w-4 h-4 text-amber-300" />
        <span className="text-xs font-black">অ্যাপ ডাউনলোড 📲</span>
      </button>
      {renderModal()}
    </>
  );
};
