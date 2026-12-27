import React from 'react';
import { Facebook, ExternalLink, MessageCircle, Share2, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './common/BrandLogo';
import { getActiveBrandShareUrl } from '../utils/shareUrl';

export const FacebookPageCard: React.FC = () => {
  const { settings } = useStore();

  const fbUrl = settings.facebookPageUrl || 'https://facebook.com';
  const fbName = settings.facebookPageName || 'SUNDARBAN BD Official';

  const handleShareFacebook = () => {
    const targetUrl = getActiveBrandShareUrl(settings.customDomainUrl);
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      targetUrl
    )}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  return (
    <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-7 shadow-xl my-6 mx-3 sm:mx-6 border border-blue-700/40 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left Side: Facebook Badge & Description */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
          <div className="relative">
            <BrandLogo size="lg" customLogoUrl={settings.logoUrl} />
            <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white p-1.5 rounded-full ring-2 ring-blue-900 shadow-md">
              <Facebook className="w-4 h-4 fill-white" />
            </div>
          </div>

          <div className="space-y-1.5 max-w-lg">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>ভেরিফাইড অফিসিয়াল ফেসবুক পেজ</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">{fbName}</h3>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
              নতুন অফার, তাজা মুরগি ও মাছের লাইভ আপডেট পেতে আমাদের অফিসিয়াল ফেসবুক পেজে যুক্ত থাকুন
              এবং সরাসরি মেসেঞ্জারে প্রশ্ন পাঠান।
            </p>
          </div>
        </div>

        {/* Right Side: Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          <a
            href={fbUrl}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Facebook className="w-4 h-4 fill-white" />
            <span>পেজে যান</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <a
            href={fbUrl.includes('facebook.com') ? fbUrl : `https://facebook.com`}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-blue-300" />
            <span>মেসেজ পাঠান</span>
          </a>

          <button
            onClick={handleShareFacebook}
            className="p-2.5 bg-white/10 hover:bg-white/20 text-blue-200 hover:text-white rounded-xl transition-colors cursor-pointer"
            title="ফেসবুকে শেয়ার করুন"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
