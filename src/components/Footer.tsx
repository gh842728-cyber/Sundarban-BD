import React from 'react';
import { Phone, Facebook, Truck, ShieldCheck, Mail, MapPin } from 'lucide-react';
import { BrandLogo } from './common/BrandLogo';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './common/PWAInstallButton';
import { ShortcutDownloadButton } from './common/ShortcutDownloadButton';
import { QrShareCard } from './common/QrShareCard';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

interface FooterProps {
  onOpenNotice: () => void;
  onOpenTracking: () => void;
  onOpenChat: () => void;
  onOpenAdmin: () => void;
  onOpenSeller: () => void;
  onOpenLegal: (title: string, content: string) => void;
  onOpenShare?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenNotice,
  onOpenTracking,
  onOpenChat,
  onOpenAdmin,
  onOpenSeller,
  onOpenLegal,
  onOpenShare,
}) => {
  const { settings } = useStore();
  const { t } = useLanguage();
  const hotlinePrimary = cleanBdPhoneNumber(settings.officialPhone || '01932-813616');
  const hotlineSecondary = cleanBdPhoneNumber(settings.secondaryPhone || '01913178633');
  const hotlinePrimaryHref = `tel:${hotlinePrimary.replace(/[^0-9+]/g, '')}`;
  const hotlineSecondaryHref = `tel:${hotlineSecondary.replace(/[^0-9+]/g, '')}`;
  const brandLabel = settings.brandName || 'SUNDARBAN BD';

  const handleOpenAbout = () => {
    onOpenLegal(
      'আমাদের সম্পর্কে (About SUNDARBAN BD)',
      `SUNDARBAN BD হলো বাংলাদেশের একটি নির্ভরযোগ্য অনলাইন মার্কেটপ্লেস। খুলনা জেলার পাইকগাছা উপজেলার স্থানীয় বাসিন্দাদের কাছে দেশি মুরগি, তাজা মাছ, শাকসবজি, চাল-ডাল ও নিত্যপ্রয়োজনীয় বাজার পৌঁছে দেওয়ার লক্ষ্য নিয়ে আমাদের এই প্রাতিষ্ঠানিক প্ল্যাটফর্ম পরিচালিত হচ্ছে।\n\nআমাদের মূল উদ্দেশ্য গ্রাহকদের ঝামেলামুক্ত কেনাকাটা, যাচাইকৃত খাঁটি পণ্য এবং দ্রুততম সময়ে হোম ডেলিভারি সেবা নিশ্চিত করা। ভবিষ্যতে সম্পূর্ণ খুলনা জেলা ও সারা বাংলাদেশে এই সেবা বিস্তৃত করার পরিকল্পনা রয়েছে।`
    );
  };

  const handleOpenPrivacy = () => {
    onOpenLegal(
      'গোপনীয়তা নীতি (Privacy Policy)',
      `SUNDARBAN BD গ্রাহকদের ব্যক্তিগত তথ্যের সর্বোচ্চ সুরক্ষা দিতে অঙ্গীকারবদ্ধ।\n\n১. তথ্য সংগ্রহ: অর্ডার সম্পাদন ও হোম ডেলিভারির জন্য শুধুমাত্র আপনার নাম, মোবাইল নম্বর এবং ঠিকানা সংরক্ষণ করা হয়।\n২. তথ্যের ব্যবহার: আপনার মোবাইল নম্বর কেবলমাত্র অর্ডারের আপডেট, ডেলিভারি যাচাই এবং জরুরি যোগাযোগের উদ্দেশ্যে ব্যবহৃত হয়।\n৩. তথ্য শেয়ারিং: কোনো অবস্থাতেই তৃতীয় কোনো পক্ষের কাছে গ্রাহকের তথ্য বিক্রি বা হস্তান্তর করা হয় না।\n৪. ডেটাবেজ নিরাপত্তা: আমাদের সার্ভার সুরক্ষিত এনক্রিপশন ও নিয়ম মেনে পরিচালিত হয়।`
    );
  };

  const handleOpenTerms = () => {
    onOpenLegal(
      'শর্তাবলী (Terms & Conditions)',
      `১. ডেলিভারি এলাকা: বর্তমানে আমাদের হোম ডেলিভারি সেবা শুধুমাত্র পাইকগাছা উপজেলার মধ্যে সীমাবদ্ধ।\n২. অর্ডার যাচাই: গ্রাহকের অর্ডার জমা হওয়ার পর SUNDARBAN BD টিম ফোন বা মেসেজের মাধ্যমে যাচাই করে কনফার্ম করবেন।\n৩. মূল্য ও স্টক: ওয়েবসাইটে প্রদর্শিত মূল্য ও লাইভ স্টক অনুযায়ী পণ্য সরবরাহ করা হবে। বিশেষ পরিস্থিতিতে পণ্য স্টকে না থাকলে গ্রাহককে অবহিত করে বিকল্প ব্যবস্থা করা হবে।\n৪. পেমেন্ট: ক্যাশ অন ডেলিভারি (পণ্য পেয়ে টাকা দেওয়া) ছাড়াও বিকাশ বা নগদে অনুমোদিত নম্বরে মূল্য পরিশোধ করা যাবে।`
    );
  };

  const handleOpenReturn = () => {
    onOpenLegal(
      'রিটার্ন ও রিফান্ড পলিসি (Return & Refund Policy)',
      `১. পণ্য যাচাই: ডেলিভারিম্যানের কাছ থেকে পণ্য গ্রহণের সময় অনুগ্রহ করে পণ্যের মান ও পরিমাণ পরীক্ষা করে নিন।\n২. তাৎক্ষণিক রিটার্ন: শাকসবজি, মাছ বা মুরগির মতো পচনশীল পণ্য নষ্ট বা ত্রুটিপূর্ণ মনে হলে ডেলিভারিম্যানের কাছে তাৎক্ষণিকভাবে ফেরত দিতে পারবেন।\n৩. রিফান্ড: অগ্রিম পেমেন্ট করা থাকলে ত্রুটিপূর্ণ পণ্যের সমপরিমাণ অর্থ ২৪ থেকে ৪৮ ঘণ্টার মধ্যে বিকাশ বা নগদে রিফান্ড প্রদান করা হবে।`
    );
  };

  return (
    <footer className="bg-gradient-to-b from-gray-950 via-slate-950 to-black text-gray-400 text-xs border-t border-gray-800 mt-12">
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
        {/* Prominent App Download Card in Footer */}
        <PWAInstallButton variant="card" />

        {/* Official QR Code Scanner & Sharing Card */}
        <QrShareCard onOpenShare={onOpenShare} />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="space-y-3.5 md:col-span-1">
            <BrandLogo size="md" showText={true} textColor="text-white" customLogoUrl={settings.logoUrl} />
            <p className="text-gray-400 text-xs leading-relaxed">
              {settings.tagline ||
                'পাইকগাছা ও বাংলাদেশের বিশ্বস্ত অনলাইন মার্কেটপ্লেস। দেশি মুরগি, তাজা মাছ ও নিত্যবাজার সরাসরি আপনার দোরগোড়ায়।'}
            </p>
            <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>১০০% প্রাতিষ্ঠানিক ও নির্ভরযোগ্য সেবা</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-white tracking-wide">{t('কুইক মেন্যু', 'Quick Links')}</h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {t('হোমপেজ', 'Home')}
                </button>
              </li>
              <li>
                <button onClick={onOpenTracking} className="hover:text-amber-400 transition-colors cursor-pointer">
                  {t('লাইভ অর্ডার ট্র্যাকিং', 'Live Order Tracking')}
                </button>
              </li>
              <li>
                <button onClick={onOpenChat} className="hover:text-amber-400 transition-colors cursor-pointer">
                  {t('সরাসরি লাইভ চ্যাট', 'Live Chat')}
                </button>
              </li>
              <li>
                <button onClick={onOpenNotice} className="hover:text-amber-400 transition-colors cursor-pointer">
                  {t('স্বাগতম বার্তা', 'Welcome Notice')}
                </button>
              </li>
              <li>
                <button onClick={onOpenSeller} className="hover:text-amber-400 transition-colors cursor-pointer">
                  {t('সেলার কর্নার (দোকানদার)', 'Seller Corner')}
                </button>
              </li>
              <li>
                <ShortcutDownloadButton variant="footer" />
              </li>
            </ul>
          </div>

          {/* Legal Policies */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-white tracking-wide">{t('নীতিমালা ও শর্তাবলী', 'Policies')}</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={handleOpenAbout} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  {t('আমাদের সম্পর্কে', 'About Us')}
                </button>
              </li>
              <li>
                <button onClick={handleOpenPrivacy} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  {t('গোপনীয়তা নীতি (Privacy)', 'Privacy Policy')}
                </button>
              </li>
              <li>
                <button onClick={handleOpenTerms} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  {t('ব্যবহারের শর্তাবলী (Terms)', 'Terms & Conditions')}
                </button>
              </li>
              <li>
                <button onClick={handleOpenReturn} className="hover:text-emerald-400 transition-colors cursor-pointer">
                  {t('রিটার্ন ও রিফান্ড নীতি', 'Return & Refund')}
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Delivery Zone */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-white tracking-wide">{t('যোগাযোগ ও এলাকা', 'Contact & Area')}</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2 text-gray-300">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  {settings.shopDetails?.address ||
                    'ডেলিভারি এলাকা: পাইকগাছা উপজেলা, খুলনা (গদাইপুর ৳২০ • পৌরসভা/কপিলমুনি ৳৫০ • অন্যান্য ইউনিয়ন আলোচনা সাপেক্ষে)'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                <a
                  href={hotlinePrimaryHref}
                  className="hover:text-emerald-400 hover:underline transition-colors tabular-nums"
                >
                  হটলাইন ১: {hotlinePrimary}
                </a>
              </div>
              {hotlineSecondary && hotlineSecondary !== hotlinePrimary && (
                <div className="flex items-center gap-2 text-gray-300">
                  <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                  <a
                    href={hotlineSecondaryHref}
                    className="hover:text-emerald-400 hover:underline transition-colors tabular-nums"
                  >
                    হটলাইন ২: {hotlineSecondary}
                  </a>
                </div>
              )}
              {settings.shopDetails?.email && (
                <div className="flex items-center gap-2 text-gray-300">
                  <Mail className="w-4 h-4 text-emerald-500 shrink-0" />
                  <a
                    href={`mailto:${settings.shopDetails.email}`}
                    className="hover:text-emerald-400 hover:underline transition-colors truncate"
                  >
                    {settings.shopDetails.email}
                  </a>
                </div>
              )}
              {settings.whatsappNumber && (
                <div className="flex items-center gap-2 text-gray-300">
                  <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                  <a
                    href={buildWhatsAppChatUrl(settings.whatsappNumber)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-emerald-400 hover:underline transition-colors tabular-nums"
                  >
                    WhatsApp: {cleanBdPhoneNumber(settings.whatsappNumber)}
                  </a>
                </div>
              )}
              {settings.facebookPageUrl && (
                <div className="flex items-center gap-2">
                  <Facebook className="w-4 h-4 text-blue-400 shrink-0" />
                  <a
                    href={settings.facebookPageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-300 hover:text-blue-100 hover:underline truncate"
                  >
                    {settings.facebookPageName || 'অফিসিয়াল ফেসবুক পেইজ'}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom microbar */}
        <div className="pt-8 border-t border-gray-900 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-gray-500">
          <p>
            © {new Date().getFullYear()} {brandLabel}. সর্বস্বত্ব সংরক্ষিত। পরিচালিত:{' '}
            <span className="text-gray-400">{brandLabel} টিম</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="text-emerald-500 font-semibold">পাইকগাছা উপজেলা শাখা</span>
            <span>•</span>
            <span className="text-amber-400 font-semibold">সেন্ট্রাল ডেটাবেজ লাইভ</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
