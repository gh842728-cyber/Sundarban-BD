import React, { useState } from 'react';
import { X, Store, CheckCircle, Clock, ShieldCheck, AlertCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from '../common/BrandLogo';

interface SellerPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SellerPortalModal: React.FC<SellerPortalModalProps> = ({ isOpen, onClose }) => {
  const { registerSeller, settings } = useStore();
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('পাইকগাছা, খুলনা');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!shopName.trim() || !phone.trim()) {
      setError('দোকানের নাম এবং মোবাইল নম্বর আবশ্যক');
      return;
    }

    try {
      setIsSubmitting(true);
      await registerSeller({
        shopName: shopName.trim(),
        ownerName: ownerName.trim() || shopName.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'রেজিস্ট্রেশন জমা দিতে সমস্যা হয়েছে');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-amber-200 my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-950 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-900 rounded-xl">
              <Store className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">সেলার কর্নার (দোকানদার রেজিস্ট্রেশন)</h2>
              <p className="text-xs text-amber-200">SUNDARBAN BD মাল্টি-ভেন্ডর মার্কেটপ্লেস</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-amber-200 hover:text-white hover:bg-amber-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-gray-900">
                আবেদন সফলভাবে জমা হয়েছে!
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                আপনার দোকানের আবেদনটি SUNDARBAN BD অ্যাডমিন প্যানেলে যাচাইকরণের জন্য পাঠানো হয়েছে। অ্যাডমিন
                অনুমোদন প্রদান করলে আপনার দোকান ও পণ্য ওয়েবসাইটে যুক্ত করা হবে।
              </p>
              <button
                onClick={onClose}
                className="mt-3 px-6 py-2.5 bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl"
              >
                ঠিক আছে
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 flex items-start gap-2 text-amber-950 text-xs">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  পাইকগাছা ও আশেপাশের বিশ্বস্ত পোল্ট্রি খামার, মাছের আড়ত বা দোকানদাররা SUNDARBAN BD-তে যুক্ত
                  হতে পারবেন। অ্যাডমিন ভেরিফিকেশন সাপেক্ষে অনুমতি দেওয়া হবে।
                </span>
              </div>

              {error && (
                <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  দোকান / ফার্মের নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="যেমন: পাইকগাছা খাঁটি পোল্ট্রি ফার্ম"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  মালিক / পরিচালকের নাম
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  যোগাযোগের মোবাইল নম্বর <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  দোকানের ঠিকানা (পাইকগাছা)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="যেমন: কপিলমুনি বাজার, পাইকগাছা"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-amber-700 hover:bg-amber-800 text-white font-black rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'জমা হচ্ছে...' : 'রেজিস্ট্রেশন আবেদন জমা দিন'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
