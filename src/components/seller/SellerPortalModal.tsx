import React, { useState } from 'react';
import {
  X,
  Store,
  CheckCircle,
  Clock,
  AlertCircle,
  MessageSquare,
  Send,
  Phone,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../../utils/phoneUtils';

interface SellerPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'register' | 'message';
}

export const SellerPortalModal: React.FC<SellerPortalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'register',
}) => {
  const { registerSeller, sendMessage, settings } = useStore();
  const [activeTab, setActiveTab] = useState<'register' | 'message'>(initialTab);

  // Registration state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('পাইকগাছা, খুলনা');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Direct Shopkeeper Message state
  const [msgShopName, setMsgShopName] = useState('');
  const [msgSenderName, setMsgSenderName] = useState('');
  const [msgPhone, setMsgPhone] = useState('');
  const [msgTopic, setMsgTopic] = useState('পণ্য বিক্রি / পাইকারি সরবরাহ');
  const [msgBody, setMsgBody] = useState('');
  const [msgSending, setMsgSending] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  const [msgError, setMsgError] = useState('');

  if (!isOpen) return null;

  const hotline = cleanBdPhoneNumber(settings.officialPhone || '01932-813616');
  const waHref = buildWhatsAppChatUrl(
    settings.whatsappNumber || settings.officialPhone || '01932-813616',
    `আসসালামু আলাইকুম! আমি একজন দোকানদার/সেলার।${msgShopName ? ` দোকান: ${msgShopName}` : ''}`
  );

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

  const handleSendShopkeeperMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgError('');

    if (!msgPhone.trim() || !msgBody.trim()) {
      setMsgError('মোবাইল নম্বর এবং আপনার বার্তাটি লিখুন');
      return;
    }

    try {
      setMsgSending(true);
      const displaySender = msgShopName.trim()
        ? `🏪 [দোকানদার] ${msgShopName.trim()}${msgSenderName.trim() ? ` (${msgSenderName.trim()})` : ''}`
        : `🏪 [দোকানদার] ${msgSenderName.trim() || 'নতুন দোকানদার'}`;

      const formattedText = `📌 বিষয়: ${msgTopic}\n💬 বার্তা: ${msgBody.trim()}`;
      await sendMessage(formattedText, displaySender, msgPhone.trim(), 'customer');
      setMsgSent(true);
      setMsgBody('');
    } catch (err: any) {
      setMsgError(err?.message || 'মেসেজ পাঠাতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    } finally {
      setMsgSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-amber-200 my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-950 text-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-amber-900 rounded-xl shrink-0">
                <Store className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black truncate">
                  সেলার কর্নার ও দোকানদার মেসেজ
                </h2>
                <p className="text-[11px] sm:text-xs text-amber-200 truncate">
                  SUNDARBAN BD মাল্টি-ভেন্ডর ও মালিকের সাথে যোগাযোগ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-amber-200 hover:text-white hover:bg-amber-900 transition-colors cursor-pointer shrink-0"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 2 Tabs: Message Owner / Register Shop */}
          <div className="grid grid-cols-2 gap-2 bg-black/25 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('message')}
              className={`py-2 px-2.5 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'message'
                  ? 'bg-amber-400 text-gray-950 shadow-2xs'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>মালিককে মেসেজ দিন</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`py-2 px-2.5 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-amber-400 text-gray-950 shadow-2xs'
                  : 'text-amber-100 hover:bg-white/10'
              }`}
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span>দোকান রেজিস্ট্রেশন</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[74vh] overflow-y-auto">
          {activeTab === 'message' ? (
            msgSent ? (
              <div className="text-center py-5 space-y-3">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-gray-900">
                  আপনার মেসেজ সফলভাবে পৌঁছে গেছে!
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  মালিক/অ্যাডমিন সরাসরি আপনার মেসেজ দেখতে পাবেন এবং খুব শীঘ্রই আপনার মোবাইল নম্বরে যোগাযোগ করবেন।
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMsgSent(false)}
                    className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    আরেকটি মেসেজ পাঠান
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    ঠিক আছে
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendShopkeeperMessage} className="space-y-3.5 text-xs sm:text-sm">
                <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 flex items-start gap-2 text-emerald-950 text-xs">
                  <MessageSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    ভবিষ্যতে বা এখনই যেকোনো দোকানদার/ব্যবসায়ী সরাসরি <strong>SUNDARBAN BD মালিক/মামার ইনবক্সে</strong> মেসেজ পাঠাতে পারবেন।
                  </span>
                </div>

                {msgError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{msgError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1 text-xs">
                      দোকান / প্রতিষ্ঠানের নাম
                    </label>
                    <input
                      type="text"
                      value={msgShopName}
                      onChange={(e) => setMsgShopName(e.target.value)}
                      placeholder="যেমন: ভাই ভাই স্টোর"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1 text-xs">
                      আপনার নাম
                    </label>
                    <input
                      type="text"
                      value={msgSenderName}
                      onChange={(e) => setMsgSenderName(e.target.value)}
                      placeholder="আপনার নাম লিখুন"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1 text-xs">
                      মোবাইল নম্বর <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={msgPhone}
                      onChange={(e) => setMsgPhone(e.target.value)}
                      placeholder="017xxxxxxxx"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1 text-xs">
                      মেসেজের বিষয়
                    </label>
                    <select
                      value={msgTopic}
                      onChange={(e) => setMsgTopic(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    >
                      <option>পণ্য বিক্রি / পাইকারি সরবরাহ</option>
                      <option>দোকান যুক্ত করতে চাই</option>
                      <option>অর্ডার ও ডেলিভারি সহযোগিতা</option>
                      <option>সাধারণ প্রশ্ন / পরামর্শ</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1 text-xs">
                    আপনার মেসেজ লিখুন <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    placeholder="যেমন: আমার দোকানে তাজা মাছ ও মুরগি আছে, ওয়েবসাইটে যুক্ত করতে চাই..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={msgSending}
                  className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>{msgSending ? 'মেসেজ যাচ্ছে...' : 'সরাসরি মালিক/মামার কাছে মেসেজ পাঠান'}</span>
                </button>

                {/* Direct Call & WhatsApp backup */}
                <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-gray-500 font-semibold">অথবা সরাসরি যোগাযোগ:</span>
                  <div className="flex items-center gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${hotline.replace(/[^0-9+]/g, '')}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>কল করুন</span>
                    </a>
                  </div>
                </div>
              </form>
            )
          ) : submitted ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-gray-900">আবেদন সফলভাবে জমা হয়েছে!</h3>
              <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                আপনার দোকানের আবেদনটি SUNDARBAN BD অ্যাডমিন প্যানেলে যাচাইকরণের জন্য পাঠানো হয়েছে। অ্যাডমিন
                অনুমোদন প্রদান করলে আপনার দোকান ও পণ্য ওয়েবসাইটে যুক্ত করা হবে।
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 px-6 py-2.5 bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer"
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
