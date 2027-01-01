import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, ShoppingBag } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from './BrandLogo';

export const CustomerLoginModal: React.FC = () => {
  const {
    loginModalOpen,
    closeLoginModal,
    signInCustomerWithGoogle,
    settings,
  } = useStore();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loginModalOpen) return null;

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      await signInCustomerWithGoogle();
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('লগইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে পপ-আপ চালু করুন বা Chrome দিয়ে খুলুন।');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'এই ডোমেইনটি এখনো Firebase-এ অনুমোদিত হয়নি। অ্যাডমিন Firebase Console → Authentication → Settings → Authorized domains-এ এই ডোমেইনটি যোগ করুন।'
        );
      } else {
        setErrorMsg('Google দিয়ে লগইন করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeLoginModal}
      role="dialog"
      aria-modal="true"
      aria-label="কাস্টমার লগইন"
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-200 space-y-5 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeLoginModal}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
          aria-label="বন্ধ করুন"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-2.5 pt-2">
          <BrandLogo size="md" customLogoUrl={settings.logoUrl} />
          <h3 className="text-lg font-black text-gray-900">
            অর্ডার করতে লগইন করুন
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            ওয়েবসাইটের সব পণ্য ও দাম লগইন ছাড়াই দেখতে পারবেন। নিরাপদভাবে অর্ডার নিশ্চিত করতে আপনার Google অ্যাকাউন্ট দিয়ে ১ ক্লিকে লগইন করুন।
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-emerald-900">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>আপনার নাম ও ইমেইল শুধু অর্ডার যাচাইয়ের জন্য নিরাপদভাবে ব্যবহৃত হবে।</span>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.99]"
          >
            <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>{isLoading ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন করুন'}</span>
          </button>

          <button
            type="button"
            onClick={closeLoginModal}
            className="w-full py-2.5 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>এখন শুধু পণ্য দেখবো</span>
          </button>
        </div>
      </div>
    </div>
  );
};
