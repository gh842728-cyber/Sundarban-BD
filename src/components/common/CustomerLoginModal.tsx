import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, ShoppingBag, Phone, User, LogIn } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from './BrandLogo';

const normalizeBdPhone = (raw: string): string => {
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  const ascii = raw.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
  let digits = ascii.replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    digits = digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = `0${digits}`;
  }
  return digits;
};

export const CustomerLoginModal: React.FC = () => {
  const {
    loginModalOpen,
    closeLoginModal,
    signInCustomerWithGoogle,
    signInCustomerWithPhone,
    settings,
  } = useStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loginModalOpen) return null;

  const isLoginRequired = settings.requireCustomerLogin !== false;
  const isBusy = isPhoneLoading || isGoogleLoading;

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanPhone = normalizeBdPhone(phone);

    if (cleanName.length < 2) {
      setErrorMsg('অনুগ্রহ করে আপনার সঠিক নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setErrorMsg('অনুগ্রহ করে সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }

    try {
      setIsPhoneLoading(true);
      setErrorMsg('');
      await signInCustomerWithPhone(cleanName, cleanPhone);
      setName('');
      setPhone('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'নাম ও নম্বর দিয়ে লগইন করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsPhoneLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsGoogleLoading(true);
      setErrorMsg('');
      await signInCustomerWithGoogle();
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('লগইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন বা নাম ও নম্বর দিয়ে লগইন করুন।');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('ব্রাউজার পপ-আপ ব্লক করেছে। সহজ উপায়: উপরের নাম ও মোবাইল নম্বর দিয়ে লগইন করুন।');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'Google লগইন এই ডোমেইনে এখনো অনুমোদিত নয়। অনুগ্রহ করে উপরের নাম ও মোবাইল নম্বর দিয়ে লগইন করুন।'
        );
      } else {
        setErrorMsg('Google দিয়ে লগইন করা যায়নি। অনুগ্রহ করে উপরের নাম ও মোবাইল নম্বর দিয়ে লগইন করুন।');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={closeLoginModal}
      role="dialog"
      aria-modal="true"
      aria-label="কাস্টমার লগইন"
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-gray-200 space-y-4 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeLoginModal}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
          aria-label="বন্ধ করুন"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-1.5 pt-1">
          <BrandLogo size="md" customLogoUrl={settings.logoUrl} />
          <h3 className="text-lg font-black text-gray-900">
            {isLoginRequired ? 'অর্ডার করতে লগইন করুন' : 'কাস্টমার লগইন'}
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            সব পণ্য ও দাম লগইন ছাড়াই দেখা যাবে।{' '}
            {isLoginRequired
              ? 'অর্ডার নিশ্চিত করতে আপনার নাম ও মোবাইল নম্বর অথবা Google দিয়ে লগইন করুন।'
              : 'নাম ও মোবাইল নম্বর অথবা Google দিয়ে ১ ক্লিকে লগইন করুন।'}
          </p>
        </div>

        {/* Option 1: Name + Mobile Number Login */}
        <form onSubmit={handlePhoneLogin} className="space-y-2.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
          <p className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-700" />
            <span>নাম ও মোবাইল নম্বর দিয়ে লগইন</span>
          </p>

          <div className="relative">
            <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার পুরো নাম"
              autoComplete="name"
              disabled={isBusy}
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="relative">
            <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর (যেমন: 017XXXXXXXX)"
              autoComplete="tel"
              disabled={isBusy}
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
          >
            <LogIn className="w-4 h-4 text-amber-300" />
            <span>{isPhoneLoading ? 'লগইন হচ্ছে...' : 'নাম ও নম্বর দিয়ে লগইন করুন'}</span>
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-2.5 text-[11px] font-bold text-gray-400">
          <span className="flex-1 h-px bg-gray-200" />
          <span>অথবা</span>
          <span className="flex-1 h-px bg-gray-200" />
        </div>

        {/* Option 2: Google Email Login */}
        <button
          type="button"
          disabled={isBusy}
          onClick={handleGoogleLogin}
          className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 border-2 border-gray-200 font-bold text-xs sm:text-sm shadow-xs transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.99]"
        >
          <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>{isGoogleLoading ? 'লগইন হচ্ছে...' : 'Google (Email) দিয়ে লগইন করুন'}</span>
        </button>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-start gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-start gap-2 text-[11px] text-emerald-900 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>আপনার নাম, নম্বর বা ইমেইল শুধু অর্ডার নিশ্চিত ও ট্র্যাক করার জন্য নিরাপদভাবে ব্যবহৃত হবে।</span>
        </div>

        <button
          type="button"
          onClick={closeLoginModal}
          className="w-full py-2 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>এখন শুধু পণ্য দেখবো</span>
        </button>
      </div>
    </div>
  );
};
