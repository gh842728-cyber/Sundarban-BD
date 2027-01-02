import React, { useState } from 'react';
import {
  Search,
  ShoppingCart,
  MessageCircle,
  Truck,
  Shield,
  Store,
  Info,
  Phone,
  Facebook,
  Menu,
  X,
  Share2,
  Mic,
  MicOff,
  Heart,
  Gift,
  Tag,
  LogIn,
  LogOut,
  User,
  Package,
  Globe,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { useActiveStoreTheme } from '../utils/storeTheme';
import { BrandLogo } from './common/BrandLogo';
import { PWAInstallButton } from './common/PWAInstallButton';
import { ShortcutDownloadButton } from './common/ShortcutDownloadButton';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

interface HeaderProps {
  onOpenCart: () => void;
  onOpenTracking: () => void;
  onOpenChat: () => void;
  onOpenAdmin: () => void;
  onOpenSeller: () => void;
  onOpenNotice: () => void;
  onOpenShare: () => void;
  onOpenWishlist?: () => void;
  onOpenLuckyCoupon?: () => void;
  onOpenOfferPage?: () => void;
  onOpenMyOrders?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCart,
  onOpenTracking,
  onOpenChat,
  onOpenAdmin,
  onOpenSeller,
  onOpenNotice,
  onOpenShare,
  onOpenWishlist,
  onOpenLuckyCoupon,
  onOpenOfferPage,
  onOpenMyOrders,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const storeTheme = useActiveStoreTheme();
  const {
    settings,
    cartCount,
    wishlistIds,
    luckyCoupon,
    offers,
    unreadNotificationCount,
    searchQuery,
    setSearchQuery,
    isAdmin,
    orders,
    connectionStatus,
    customerUser,
    activeCustomerProfile,
    openLoginModal,
    signOutCustomer,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hotlinePrimary = cleanBdPhoneNumber(settings.officialPhone || '01932-813616');
  const hotlineSecondary = cleanBdPhoneNumber(settings.secondaryPhone || '01913178633');
  const whatsappDisplay = cleanBdPhoneNumber(settings.whatsappNumber || settings.officialPhone || '01932-813616');
  const whatsappHref = buildWhatsAppChatUrl(settings.whatsappNumber || settings.officialPhone || '01932-813616');
  const hotlineSecondaryHref = `tel:${hotlineSecondary.replace(/[^0-9+]/g, '')}`;
  const [isListening, setIsListening] = useState(false);

  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const activeOffersCount = (offers || []).filter((o) => o.active).length;

  const handleLogoClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Voice Search (Web Speech API)
  const handleVoiceSearch = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'bn-BD';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setSearchQuery(transcript);
        }
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const deliveryZoneText =
    settings.deliveryZone === 'paikgacha'
      ? 'পাইকগাছা উপজেলা'
      : settings.deliveryZone === 'khulna'
      ? 'খুলনা জেলা'
      : 'সারা বাংলাদেশ';

  return (
    <header className={`sticky top-0 z-40 shadow-md ${storeTheme.config.headerBg} transition-colors duration-300`}>
      {/* Admin Active Control Strip */}
      {isAdmin && (
        <div className="bg-amber-400 text-gray-950 px-3 sm:px-6 py-1 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              ওনার অ্যাডমিন সক্রিয়
              {pendingOrdersCount > 0 ? ` · ${pendingOrdersCount} নতুন অর্ডার` : ''}
              {unreadNotificationCount > 0 ? ` · ${unreadNotificationCount} নোটিফিকেশন` : ''}
            </span>
          </div>
          <button
            onClick={onOpenAdmin}
            className="bg-gray-950 text-white px-2.5 py-0.5 rounded-md text-[11px] font-bold hover:bg-gray-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            ড্যাশবোর্ড
          </button>
        </div>
      )}

      {/* Top Contact, Live Sync & Language Bar (Never clips on small phones / iPhones!) */}
      <div className={`${storeTheme.config.headerTopBg} text-white/90 text-[10px] sm:text-[11px] py-1 px-2.5 sm:px-6 transition-colors duration-300`}>
        <div className="w-full mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-y-1 sm:gap-x-3">
          {/* Row 1 (Mobile): Live + Delivery Zone + Pinned EN/বাং Switch */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                  connectionStatus === 'live'
                    ? 'bg-white/15 text-white border border-white/20'
                    : connectionStatus === 'offline'
                    ? 'bg-rose-600 text-white'
                    : 'bg-amber-500 text-gray-950'
                }`}
                title="রিয়েল-টাইম লাইভ আপডেট স্ট্যাটাস"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connectionStatus === 'live'
                      ? 'bg-emerald-300'
                      : connectionStatus === 'offline'
                      ? 'bg-rose-100'
                      : 'bg-amber-100'
                  }`}
                />
                <span>
                  {connectionStatus === 'live'
                    ? t('লাইভ', 'Live')
                    : connectionStatus === 'offline'
                    ? t('অফলাইন', 'Offline')
                    : t('সিঙ্ক', 'Sync')}
                </span>
              </span>
              <span className="font-medium text-amber-200 truncate">
                {t('ডেলিভারি:', 'Delivery:')} {deliveryZoneText}
              </span>
              <span className="hidden md:inline text-white/30">/</span>
              <button
                onClick={onOpenNotice}
                className="hidden md:inline-flex items-center gap-1 text-white/85 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Info className="w-3 h-3 text-amber-300" />
                <span>{t('স্বাগতম বার্তা', 'Notice')}</span>
              </button>
            </div>

            {/* Pinned Mobile Right Corner: Language Switch + Tiny Account/Login Pill */}
            <div className="sm:hidden flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 border border-white/25 text-white font-black text-[10px] tracking-wide cursor-pointer whitespace-nowrap shrink-0"
                title="ভাষা পরিবর্তন করুন (বাংলা / English)"
              >
                <Globe className="w-2.5 h-2.5 text-amber-200 shrink-0" />
                <span>{lang === 'bn' ? 'বাং|EN' : 'EN|বাং'}</span>
              </button>
              {activeCustomerProfile ? (
                <button
                  type="button"
                  onClick={() => (onOpenMyOrders ? onOpenMyOrders() : setMobileMenuOpen(true))}
                  className="inline-flex items-center gap-1 px-1 py-0.5 rounded-full bg-white/20 hover:bg-white/30 border border-amber-300/60 text-white cursor-pointer shrink-0"
                  title={activeCustomerProfile.displayName || t('আমার অ্যাকাউন্ট', 'My Account')}
                  aria-label={t('আমার অ্যাকাউন্ট', 'My Account')}
                >
                  {activeCustomerProfile.photoURL ? (
                    <img
                      src={activeCustomerProfile.photoURL}
                      alt={activeCustomerProfile.displayName || 'User'}
                      className="w-4 h-4 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User className="w-3.5 h-3.5 text-amber-200" />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-[10px] cursor-pointer whitespace-nowrap shrink-0"
                  title={t('অ্যাকাউন্ট / লগইন', 'Account / Login')}
                  aria-label={t('লগইন', 'Login')}
                >
                  <LogIn className="w-2.5 h-2.5 text-amber-200 shrink-0" />
                  <span>{t('লগইন', 'Login')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2 (Mobile) / Right Side (Desktop): Contact + APK Picker + Desktop EN/বাং */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-2 sm:gap-x-3 gap-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-0.5 min-w-0">
              {settings.facebookPageUrl && (
                <a
                  href={settings.facebookPageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-white hover:text-amber-200 font-bold transition-colors whitespace-nowrap"
                  title={settings.facebookPageName || 'অফিসিয়াল ফেসবুক পেজ'}
                >
                  <Facebook className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-300 fill-sky-300 shrink-0" />
                  <span>{t('ফেসবুক', 'FB')}</span>
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-white/90 hover:text-amber-200 font-semibold transition-colors whitespace-nowrap tabular-nums"
                title={`হোয়াটসঅ্যাপ ও কল: ${whatsappDisplay}`}
              >
                <MessageCircle className="w-3 h-3 text-emerald-300 shrink-0 sm:hidden" />
                <span className="hidden sm:inline font-normal">WA:</span>
                <span className="text-white">{whatsappDisplay}</span>
              </a>
              <a
                href={hotlineSecondaryHref || `tel:${hotlinePrimary.replace(/[^0-9+]/g, '')}`}
                className="inline-flex items-center gap-1 text-amber-200 hover:text-white font-semibold transition-colors whitespace-nowrap tabular-nums"
                title={`হটলাইন কল করুন: ${hotlineSecondary}`}
              >
                <Phone className="w-3 h-3 shrink-0" />
                <span>{hotlineSecondary}</span>
              </a>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <ShortcutDownloadButton variant="topbar" className="md:hidden" />
              <button
                type="button"
                onClick={toggleLang}
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 border border-white/25 text-white font-black text-[10px] tracking-wide cursor-pointer whitespace-nowrap"
                title="ভাষা পরিবর্তন করুন (বাংলা / English)"
              >
                <Globe className="w-3 h-3 text-amber-200 shrink-0" />
                <span>{lang === 'bn' ? 'বাংলা | EN' : 'EN | বাং'}</span>
              </button>

              {/* Subtle Corner Account / Login Control (Desktop/Tablet) */}
              {activeCustomerProfile ? (
                <div className="hidden sm:inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full bg-white/15 border border-white/25 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenMyOrders?.()}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-white hover:text-amber-200 cursor-pointer whitespace-nowrap"
                    title={t('আমার অর্ডারসমূহ', 'My Orders')}
                  >
                    {activeCustomerProfile.photoURL ? (
                      <img
                        src={activeCustomerProfile.photoURL}
                        alt={activeCustomerProfile.displayName || 'User'}
                        className="w-4 h-4 rounded-full object-cover border border-amber-300"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <User className="w-3 h-3 text-amber-200" />
                    )}
                    <span className="max-w-20 truncate">
                      {activeCustomerProfile.displayName?.split(' ')[0] || t('অ্যাকাউন্ট', 'Account')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => signOutCustomer()}
                    className="p-0.5 text-rose-200 hover:text-white cursor-pointer"
                    title={t('লগআউট করুন', 'Logout')}
                    aria-label={t('লগআউট', 'Logout')}
                  >
                    <LogOut className="w-2.5 h-2.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 border border-white/25 text-white/95 font-bold text-[10px] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  title={t('নাম ও নম্বর অথবা Google দিয়ে লগইন', 'Sign in with Phone or Google')}
                >
                  <LogIn className="w-2.5 h-2.5 text-amber-200" />
                  <span>{t('লগইন', 'Login')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Daraz-Style Navigation Row (Bold Search + Clean Icons) */}
      <div className="w-full mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-5">
          {/* Brand Logo & Wordmark */}
          <div
            className="flex items-center cursor-pointer select-none min-w-0 shrink-0"
            onClick={handleLogoClick}
            title="SUNDARBAN BD"
          >
            <BrandLogo size="sm" showText={true} textColor="text-white" customLogoUrl={settings.logoUrl} />
          </div>

          {/* Desktop Prominent Daraz-Style Search Bar */}
          <div className="hidden md:flex flex-1 max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex w-full rounded-lg overflow-hidden bg-white shadow-sm"
            >
              <div className="relative flex-1 min-w-0">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'মুরগি, মাছ, শাকসবজি, চাল-ডাল, বই খুঁজুন...',
                    'Search in SUNDARBAN BD...'
                  )}
                  className="w-full pl-3.5 pr-16 py-2.5 text-xs sm:text-sm text-gray-900 bg-white focus:outline-none placeholder:text-gray-400"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    className={`p-1 rounded-md transition-colors cursor-pointer ${
                      isListening
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100'
                    }`}
                    title={isListening ? 'কথা বলুন...' : 'ভয়েস সার্চ'}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                      title="মুছুন"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <button
                type="submit"
                className={`px-4 sm:px-5 ${storeTheme.config.searchBtnBg} font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0`}
                aria-label="খুঁজুন"
              >
                <Search className="w-4 h-4" />
                <span className="hidden lg:inline">{t('খুঁজুন', 'Search')}</span>
              </button>
            </form>
          </div>

          {/* Right High-Contrast Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:inline-flex items-center gap-1.5">
              <ShortcutDownloadButton variant="nav" />
              <div className="hidden xl:inline-flex">
                <PWAInstallButton variant="nav" />
              </div>
            </div>

            <button
              onClick={onOpenTracking}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/15 rounded-lg border border-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={t('অর্ডার ট্র্যাক করুন', 'Track Order')}
            >
              <Truck className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden lg:inline">{t('ট্র্যাক', 'Track')}</span>
            </button>

            <button
              onClick={onOpenChat}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/15 rounded-lg border border-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="সরাসরি লাইভ চ্যাট"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden xl:inline">{t('চ্যাট', 'Chat')}</span>
            </button>

            <button
              onClick={onOpenShare}
              className="inline-flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 text-xs font-bold text-gray-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              title="শেয়ার করুন ও QR স্ক্যানার"
              aria-label="শেয়ার করুন"
            >
              <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden lg:inline">{t('শেয়ার', 'Share')}</span>
            </button>

            {onOpenWishlist && (
              <button
                onClick={onOpenWishlist}
                className="relative p-2 text-white hover:bg-white/15 rounded-lg border border-white/20 transition-colors active:scale-95 cursor-pointer shrink-0"
                title="পছন্দের তালিকা"
              >
                <Heart className={`w-4 h-4 ${wishlistIds.length > 0 ? 'fill-rose-400 text-rose-400' : ''}`} />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold text-[10px] min-w-4 h-4 rounded-full flex items-center justify-center px-1 tabular-nums shadow">
                    {wishlistIds.length}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={onOpenCart}
              className="relative px-2.5 py-1.5 sm:px-3 text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
              title={t('শপিং কার্ট', 'Cart')}
            >
              <ShoppingCart className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline font-bold text-xs">{t('কার্ট', 'Cart')}</span>
              {cartCount > 0 && (
                <span className="bg-amber-400 text-gray-950 font-black text-[10px] min-w-4 h-4 rounded-full flex items-center justify-center px-1 tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {isAdmin && (
              <button
                onClick={onOpenAdmin}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg bg-black/35 text-amber-300 hover:bg-black/50 cursor-pointer whitespace-nowrap shrink-0 border border-amber-300/30"
                title="অ্যাডমিন ড্যাশবোর্ড"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>অ্যাডমিন</span>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 md:hidden text-white hover:bg-white/15 rounded-lg cursor-pointer shrink-0"
              aria-label="মেন্যু"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Daraz-Style Prominent Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="mt-2 md:hidden flex w-full rounded-lg overflow-hidden bg-white shadow-sm"
        >
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('মুরগি, মাছ, শাকসবজি, বই খুঁজুন...', 'Search in SUNDARBAN BD...')}
              className="w-full pl-3 pr-14 py-2 text-xs text-gray-900 bg-white focus:outline-none placeholder:text-gray-400"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              <button
                type="button"
                onClick={handleVoiceSearch}
                className={`p-1 rounded ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-gray-400'}`}
                title="ভয়েস সার্চ"
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-gray-400"
                  title="মুছুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <button
            type="submit"
            className={`px-3.5 ${storeTheme.config.searchBtnBg} flex items-center justify-center shrink-0 cursor-pointer`}
            aria-label="খুঁজুন"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-3.5 py-3 space-y-2 shadow-lg animate-fadeIn">
          <div className="flex items-center justify-between pb-1.5 border-b border-gray-100 gap-2">
            <span className="text-xs font-semibold text-gray-500">কুইক মেন্যু</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleLang()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[11px] cursor-pointer"
              >
                <Globe className="w-3 h-3" />
                <span>{lang === 'bn' ? 'English করুন' : 'বাংলা করুন'}</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenNotice();
                }}
                className="text-xs text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" /> নোটিশ
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <ShortcutDownloadButton
              variant="menu"
              onAfterClick={() => setMobileMenuOpen(false)}
            />
            <PWAInstallButton variant="hero" className="w-full justify-center !py-2" />
          </div>

          {settings.facebookPageUrl && (
            <a
              href={settings.facebookPageUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-between py-2 px-3 text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-xl"
            >
              <div className="flex items-center gap-2">
                <Facebook className="w-4 h-4 text-blue-600 fill-blue-600" />
                <span>অফিসিয়াল ফেসবুক পেজ</span>
              </div>
              <span className="text-[11px] font-bold text-blue-700">ভিজিট</span>
            </a>
          )}

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTracking();
              }}
              className="flex items-center gap-2 py-2 px-3 font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5 text-emerald-600" />
              <span>অর্ডার ট্র্যাক</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenChat();
              }}
              className="flex items-center gap-2 py-2 px-3 font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>লাইভ চ্যাট</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenShare();
              }}
              className="flex items-center gap-2 py-2 px-3 font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-xl cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-600" />
              <span>শেয়ার করুন</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSeller();
              }}
              className="flex items-center gap-2 py-2 px-3 font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-amber-600" />
              <span>সেলার কর্নার</span>
            </button>
          </div>

          {onOpenOfferPage && activeOffersCount > 0 && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenOfferPage();
              }}
              className="w-full flex items-center justify-between py-2 px-3 text-xs font-bold text-rose-900 bg-rose-50 rounded-xl border border-rose-200 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-rose-600" />
                <span>বিশেষ অফারসমূহ</span>
              </div>
              <span>{activeOffersCount} টি চালু</span>
            </button>
          )}

          {onOpenLuckyCoupon && luckyCoupon && luckyCoupon.active && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLuckyCoupon();
              }}
              className="w-full flex items-center justify-between py-2 px-3 text-xs font-bold text-amber-950 bg-amber-100 rounded-xl cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Gift className="w-3.5 h-3.5 text-emerald-800" />
                <span>ভাগ্যের ঘষা কুপন</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-800">
                {!luckyCoupon.isClaimed ? 'খোলা আছে' : 'বিজয়ী নির্ধারিত'}
              </span>
            </button>
          )}

          {/* Customer Login / Profile + My Orders in Mobile Menu */}
          {activeCustomerProfile ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 py-2 px-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  {activeCustomerProfile.photoURL ? (
                    <img
                      src={activeCustomerProfile.photoURL}
                      alt={activeCustomerProfile.displayName || 'User'}
                      className="w-6 h-6 rounded-full object-cover border border-emerald-300 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="font-bold text-emerald-950 block truncate">
                      {activeCustomerProfile.displayName}
                    </span>
                    <span className="text-[10px] text-emerald-700 block truncate">
                      {activeCustomerProfile.phone || activeCustomerProfile.email || ''}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    signOutCustomer();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>{t('লগআউট', 'Logout')}</span>
                </button>
              </div>
              {onOpenMyOrders && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenMyOrders();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-xl cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  <span>{t('আমার অর্ডারসমূহ দেখুন', 'View My Orders')}</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openLoginModal();
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                {settings.requireCustomerLogin !== false
                  ? t('লগইন (নাম ও নম্বর / Google)', 'Sign in (Phone / Google)')
                  : t('অ্যাকাউন্ট / লগইন', 'Account / Login')}
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-gray-100 text-xs">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 py-2 px-2 font-semibold text-emerald-800 bg-emerald-50 rounded-xl"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums truncate">{whatsappDisplay}</span>
            </a>
            <a
              href={hotlineSecondaryHref}
              className="flex items-center justify-center gap-1.5 py-2 px-2 font-semibold text-amber-900 bg-amber-50 rounded-xl"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums truncate">{hotlineSecondary}</span>
            </a>
          </div>

          {isAdmin && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-amber-300" />
              <span>ওনার অ্যাডমিন ড্যাশবোর্ড</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
