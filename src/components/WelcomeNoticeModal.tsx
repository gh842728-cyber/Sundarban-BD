import React from 'react';
import { X, CheckCircle, MapPin, ShieldCheck, Heart } from 'lucide-react';
import { BrandLogo } from './common/BrandLogo';
import { useStore } from '../context/StoreContext';

interface WelcomeNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WelcomeNoticeModal: React.FC<WelcomeNoticeModalProps> = ({ isOpen, onClose }) => {
  const { settings } = useStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-emerald-100 transform transition-all animate-scaleUp">
        {/* Top Header with Brand Pattern */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-5 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-700/50 transition-colors"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex justify-center mb-2">
            <BrandLogo size="lg" customLogoUrl={settings.logoUrl} />
          </div>

          <h2 className="text-xl font-black tracking-wide text-white">SUNDARBAN BD</h2>
          <p className="text-xs text-amber-300 font-medium tracking-wider">
            বাংলাদেশের অনলাইন মার্কেটপ্লেস
          </p>
        </div>

        {/* Modal Body with the exact requested text */}
        <div className="p-6 space-y-4 text-gray-800 leading-relaxed text-sm sm:text-base">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg border-b border-gray-100 pb-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500 animate-pulse" />
            <span>আসসালামু আলাইকুম!</span>
          </div>

          <p className="text-gray-700">
            আপনাকে <strong className="text-emerald-900">SUNDARBAN BD</strong>-তে আন্তরিক স্বাগতম।
          </p>

          <div className="bg-amber-50 border-l-4 border-amber-500 p-3.5 rounded-r-xl space-y-2">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-amber-950 font-medium text-xs sm:text-sm">
                আমাদের ডেলিভারি সেবা বর্তমানে <strong>শুধুমাত্র পাইকগাছা উপজেলার</strong> মধ্যে সীমাবদ্ধ।
                দুঃখিত, পাইকগাছা উপজেলার বাইরে আপাতত কোনো অর্ডার গ্রহণ করা হচ্ছে না।
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 bg-emerald-50/80 p-3 rounded-xl">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-emerald-950 text-xs sm:text-sm">
              আপনার অর্ডারটি জমা দেওয়ার পর আমাদের <strong>Admin</strong> যাচাই করে নিশ্চিত করবেন। এরপর খুব দ্রুত
              আমাদের প্রতিনিধি আপনার সঙ্গে যোগাযোগ করবেন।
            </p>
          </div>

          <p className="text-xs sm:text-sm text-gray-600 italic">
            আপনাকে অসংখ্য ধন্যবাদ।
            <br />
            <span className="font-semibold text-emerald-800">
              SUNDARBAN BD — আপনার এলাকার অনলাইন শপিং ঠিকানা।
            </span>
          </p>

          {/* Dismiss button */}
          <div className="pt-2">
            <button
              onClick={onClose}
              className="w-full py-3 px-5 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-bold text-sm sm:text-base rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <CheckCircle className="w-5 h-5 text-amber-300" />
              বুঝেছি (শপিং শুরু করুন)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
