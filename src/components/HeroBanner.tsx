import React from 'react';
import {
  Truck,
  ShoppingBag,
  Phone,
  ArrowRight,
  Share2,
  Tag,
  Clock,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { useActiveStoreTheme } from '../utils/storeTheme';
import { BrandLogo } from './common/BrandLogo';
import { PWAInstallButton } from './common/PWAInstallButton';
import { ShortcutDownloadButton } from './common/ShortcutDownloadButton';
import { buildWhatsAppChatUrl } from '../utils/phoneUtils';

interface HeroBannerProps {
  onOpenAdmin: () => void;
  onOpenChat: () => void;
  onOpenShare?: () => void;
  onOpenOfferPage?: () => void;
  embedded?: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onOpenAdmin,
  onOpenChat,
  onOpenShare,
  onOpenOfferPage,
  embedded = false,
}) => {
  const { settings, offers, isAdmin } = useStore();
  const { t } = useLanguage();
  const storeTheme = useActiveStoreTheme();
  const activeOffersCount = (offers || []).filter((o) => o.active).length;

  const deliveryZoneText =
    settings.deliveryZone === 'paikgacha'
      ? t('পাইকগাছা উপজেলা', 'Paikgacha Upazila')
      : settings.deliveryZone === 'khulna'
      ? t('খুলনা জেলা', 'Khulna District')
      : t('সারা বাংলাদেশ', 'All Bangladesh');

  return (
    <section
      className={`relative bg-gradient-to-br ${storeTheme.config.gradient} text-white overflow-hidden border border-white/15 ${
        embedded ? 'rounded-xl shadow-sm h-full flex flex-col justify-center' : 'rounded-2xl shadow-lg my-4 mx-3 sm:mx-6'
      }`}
    >
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-300/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />

      <div className={`relative ${embedded ? 'px-4 py-5 sm:px-7 sm:py-6' : 'px-4 py-6 sm:px-8 sm:py-9'} flex flex-col md:flex-row items-center justify-between gap-5 md:gap-8`}>
        {/* Left Column: Full Brand Identity, Features, Schedule & Actions */}
        <div className="flex-1 space-y-4 text-center md:text-left min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-amber-300/30 text-amber-300 text-[11px] sm:text-xs font-bold">
            <span>{settings.tagline || 'বাংলাদেশের অনলাইন মার্কেটপ্লেস'}</span>
            <span>•</span>
            <span>পাইকগাছা, খুলনা</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight text-balance">
            SUNDARBAN <span className="text-amber-300">= BD</span>
            <span className="block sm:inline sm:ml-2.5 text-lg sm:text-2xl md:text-3xl font-bold text-white/90">
              (সুন্দরবন বিডি)
            </span>
          </h1>

          <p className="text-xs sm:text-sm md:text-base text-white/90 max-w-2xl leading-relaxed mx-auto md:mx-0">
            {t(
              'দেশি মুরগি, তাজা মাছ, খাঁটি মধু, শাকসবজি, চাল-ডাল ও বেকারি পণ্য সরাসরি ঘরের দরজায়।',
              'Fresh chicken, fish, pure honey, vegetables, groceries & bakery delivered to your door.'
            )}{' '}
            <span className="text-amber-300 font-bold">
              {t('সক্রিয় এলাকা:', 'Active Zone:')} {deliveryZoneText}
            </span>
          </p>

          {/* 3 Highlight Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] sm:text-xs">
            <div className="flex items-center justify-center md:justify-start gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
              <Truck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-semibold text-white">
                {t('গদাইপুর ৳২০ • পৌরসভা/কপিলমুনি ৳৫০', 'Godaipur Tk 20 • Pourashava/Kapilmuni Tk 50')}
              </span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
              <CreditCard className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-semibold text-white">
                {t('ক্যাশ অন ডেলিভারি (COD)', 'Cash on Delivery (COD)')}
              </span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-semibold text-white">
                {t('অ্যাডমিন যাচাইকৃত খাঁটি মান', 'Quality Verified by Admin')}
              </span>
            </div>
          </div>

          {/* 2-Column Schedule Box (Fastfood & Bakery/General) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left text-[11px] sm:text-xs">
            <div className="flex items-center gap-2.5 bg-amber-400/15 border border-amber-300/35 rounded-xl px-3 py-2">
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <div>
                <p className="font-bold text-amber-200">{t('ফাস্টফুড অর্ডার সময়সূচি', 'Fast Food Hours')}</p>
                <p className="text-white/90">{t('প্রতিদিন সকাল ৯:৩০টা – সন্ধ্যা ৬:৩০টা', 'Daily 9:30 AM – 6:30 PM')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 bg-white/10 border border-white/25 rounded-xl px-3 py-2">
              <Clock className="w-4 h-4 text-amber-200 shrink-0" />
              <div>
                <p className="font-bold text-white">{t('বেকারি ও অন্যান্য বাজার', 'Bakery & Groceries')}</p>
                <p className="text-white/85">{t('২৪ ঘণ্টা অর্ডার চালু ও দ্রুত ডেলিভারি', '24/7 Ordering & Fast Delivery')}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
            {isAdmin ? (
              <button
                onClick={onOpenAdmin}
                className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs sm:text-sm rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>{t('পণ্য যোগ করুন', 'Add Product')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <a
                href="#products-section"
                className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs sm:text-sm rounded-xl shadow-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t('পণ্য দেখুন', 'Shop Now')}</span>
              </a>
            )}

            {onOpenOfferPage && activeOffersCount > 0 && (
              <button
                type="button"
                onClick={onOpenOfferPage}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Tag className="w-4 h-4 text-amber-200" />
                <span>{t(`বিশেষ অফার (${activeOffersCount})`, `Offers (${activeOffersCount})`)}</span>
              </button>
            )}

            <ShortcutDownloadButton variant="hero" />

            <PWAInstallButton variant="hero" />

            {settings.whatsappNumber && (
              <a
                href={buildWhatsAppChatUrl(
                  settings.whatsappNumber,
                  'আসসালামু আলাইকুম! SUNDARBAN BD থেকে পণ্য অর্ডার করতে চাই।'
                )}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-amber-300" />
                <span>WhatsApp অর্ডার</span>
              </a>
            )}

            {onOpenShare && (
              <button
                onClick={onOpenShare}
                className="px-3.5 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-amber-300" />
                <span>শেয়ার করুন</span>
              </button>
            )}

            <button
              onClick={onOpenChat}
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white/95 font-semibold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              সরাসরি চ্যাট
            </button>
          </div>
        </div>

        {/* Right Column: Official Brand Logo Picture (Always Visible on Mobile & Desktop!) */}
        <div className="shrink-0 flex flex-col items-center justify-center">
          <div className="p-2.5 sm:p-3 rounded-full bg-white/10 border-2 border-amber-400/50 shadow-2xl">
            <div className="sm:hidden">
              <BrandLogo size={100} customLogoUrl={settings.logoUrl} />
            </div>
            <div className="hidden sm:block">
              <BrandLogo size={140} customLogoUrl={settings.logoUrl} />
            </div>
          </div>
          <span className="mt-2 text-[11px] font-bold text-amber-300 tracking-wide">
            {settings.brandName || 'SUNDARBAN BD'}
          </span>
        </div>
      </div>
    </section>
  );
};
