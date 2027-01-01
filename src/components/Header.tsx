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
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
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
}) => {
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
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-2xs">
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

      {/* Top Contact, Live Sync & Official Facebook Page Bar (Always Visible at Very Top) */}
      <div className="bg-emerald-950 text-emerald-100 text-[11px] sm:text-xs py-1.5 px-3 sm:px-6">
        <div className="w-full mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                connectionStatus === 'live'
                  ? 'bg-emerald-800/80 text-emerald-200 border border-emerald-600/50'
                  : connectionStatus === 'offline'
                  ? 'bg-rose-700 text-white'
                  : 'bg-amber-600 text-white'
              }`}
              title="রিয়েল-টাইম লাইভ আপডেট স্ট্যাটাস"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connectionStatus === 'live'
                    ? 'bg-emerald-400'
                    : connectionStatus === 'offline'
                    ? 'bg-rose-200'
                    : 'bg-amber-200'
                }`}
              />
              <span>
                {connectionStatus === 'live'
                  ? 'লাইভ'
                  : connectionStatus === 'offline'
                  ? 'অফলাইন'
                  : 'সিঙ্ক হচ্ছে'}
              </span>
            </span>
            <span className="font-medium text-amber-300 truncate">
              ডেলিভারি: {deliveryZoneText}
            </span>
            <span className="hidden md:inline text-emerald-500/50">/</span>
            <button
              onClick={onOpenNotice}
              className="hidden md:inline-flex items-center gap-1 text-emerald-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Info className="w-3 h-3 text-amber-400" />
              <span>স্বাগতম বার্তা</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3.5 gap-y-1 shrink-0">
            {settings.facebookPageUrl && (
              <a
                href={settings.facebookPageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-blue-300 hover:text-white font-bold transition-colors whitespace-nowrap"
                title={settings.facebookPageName || 'অফিসিয়াল ফেসবুক পেজ'}
              >
                <Facebook className="w-3.5 h-3.5 text-blue-400 fill-blue-400 shrink-0" />
                <span>ফেসবুক পেজ</span>
              </a>
            )}
            <span className="text-emerald-500/40">/</span>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-200 hover:text-amber-300 font-semibold transition-colors whitespace-nowrap tabular-nums"
              title={`হোয়াটসঅ্যাপ ও কল: ${whatsappDisplay}`}
            >
              <MessageCircle className="w-3 h-3 text-emerald-400 shrink-0 sm:hidden" />
              <span className="hidden sm:inline font-normal">WhatsApp:</span>
              <span className="text-white">{whatsappDisplay}</span>
            </a>
            <span className="text-emerald-500/40">/</span>
            <a
              href={hotlineSecondaryHref || `tel:${hotlinePrimary.replace(/[^0-9+]/g, '')}`}
              className="inline-flex items-center gap-1 text-amber-300 hover:text-white font-semibold transition-colors whitespace-nowrap tabular-nums"
              title={`হটলাইন কল করুন: ${hotlineSecondary}`}
            >
              <Phone className="w-3 h-3 shrink-0" />
              <span>{hotlineSecondary}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="w-full mx-auto px-3 sm:px-6 py-2 sm:py-2.5">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo & Wordmark */}
          <div
            className="flex items-center cursor-pointer select-none min-w-0 shrink-0"
            onClick={handleLogoClick}
            title="SUNDARBAN BD"
          >
            <BrandLogo size="sm" showText={true} customLogoUrl={settings.logoUrl} />
          </div>

          {/* Desktop Unified Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="মুরগি, মাছ, শাকসবজি, চাল-ডাল খুঁজুন..."
                className="w-full pl-9 pr-16 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all"
              />
              <Search className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2" />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'text-gray-400 hover:text-emerald-700 hover:bg-emerald-50'
                  }`}
                  title={isListening ? 'কথা বলুন...' : 'ভয়েস সার্চ'}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                    title="মুছুন"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Compact Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden md:inline-flex items-center gap-1.5">
              <ShortcutDownloadButton variant="nav" />
              <PWAInstallButton variant="nav" />
            </div>

            <button
              onClick={onOpenShare}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-800 bg-amber-400/90 hover:bg-amber-400 rounded-xl transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              title="শেয়ার করুন"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">শেয়ার</span>
            </button>

            {onOpenOfferPage && activeOffersCount > 0 && (
              <button
                onClick={onOpenOfferPage}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="বিশেষ অফারসমূহ"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>অফার ({activeOffersCount})</span>
              </button>
            )}

            <button
              onClick={onOpenTracking}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:text-emerald-800 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="অর্ডার ট্র্যাক করুন"
            >
              <Truck className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden lg:inline">অর্ডার ট্র্যাক</span>
            </button>

            <button
              onClick={onOpenChat}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="সরাসরি লাইভ চ্যাট"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">চ্যাট</span>
            </button>

            <button
              onClick={onOpenSeller}
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-xl border border-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="সেলার কর্নার"
            >
              <Store className="w-3.5 h-3.5 text-amber-700" />
              <span>সেলার</span>
            </button>

            {onOpenWishlist && (
              <button
                onClick={onOpenWishlist}
                className="relative p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors active:scale-95 cursor-pointer shrink-0"
                title="পছন্দের তালিকা"
              >
                <Heart className={`w-4 h-4 ${wishlistIds.length > 0 ? 'fill-rose-600 text-rose-600' : ''}`} />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-bold text-[10px] min-w-4 h-4 rounded-full flex items-center justify-center px-1 tabular-nums">
                    {wishlistIds.length}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={onOpenCart}
              className="relative px-2.5 py-1.5 sm:px-3 text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl flex items-center gap-1.5 transition-colors active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
              title="শপিং কার্ট"
            >
              <ShoppingCart className="w-4 h-4 text-emerald-800" />
              <span className="hidden sm:inline font-bold text-xs">কার্ট</span>
              {cartCount > 0 && (
                <span className="bg-rose-600 text-white font-bold text-[10px] min-w-4 h-4 rounded-full flex items-center justify-center px-1 tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {customerUser ? (
              <div className="hidden sm:inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-xl bg-emerald-50 border border-emerald-200 shrink-0">
                {customerUser.photoURL ? (
                  <img
                    src={customerUser.photoURL}
                    alt={customerUser.displayName || 'User'}
                    className="w-5 h-5 rounded-full object-cover border border-emerald-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-4 h-4 text-emerald-700" />
                )}
                <span className="hidden lg:inline text-[11px] font-bold text-emerald-950 max-w-20 truncate">
                  {customerUser.displayName || customerUser.email?.split('@')[0] || 'ক্রেতা'}
                </span>
                <button
                  type="button"
                  onClick={() => signOutCustomer()}
                  className="p-0.5 text-rose-600 hover:text-rose-800 cursor-pointer"
                  title="লগআউট করুন"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal()}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl text-emerald-900 bg-white hover:bg-emerald-50 border border-emerald-300 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                title="Google দিয়ে লগইন করুন"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-700" />
                <span>লগইন</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={onOpenAdmin}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl bg-emerald-800 text-white hover:bg-emerald-900 cursor-pointer whitespace-nowrap shrink-0"
                title="অ্যাডমিন ড্যাশবোর্ড"
              >
                <Shield className="w-3.5 h-3.5 text-amber-300" />
                <span>অ্যাডমিন</span>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 md:hidden text-gray-700 hover:text-emerald-800 rounded-xl hover:bg-gray-100 cursor-pointer shrink-0"
              aria-label="মেন্যু"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="mt-2 md:hidden">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="মুরগি, মাছ, শাকসবজি খুঁজুন..."
              className="w-full pl-9 pr-14 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
            <Search className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2" />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button
                type="button"
                onClick={handleVoiceSearch}
                className={`p-1 rounded-lg ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'text-gray-400'}`}
                title="ভয়েস সার্চ"
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-gray-400"
                  title="মুছুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-3.5 py-3 space-y-2 shadow-lg animate-fadeIn">
          <div className="flex items-center justify-between pb-1.5 border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-500">কুইক মেন্যু</span>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenNotice();
              }}
              className="text-xs text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" /> স্বাগতম বার্তা
            </button>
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

          {/* Customer Login / Profile in Mobile Menu */}
          {customerUser ? (
            <div className="flex items-center justify-between gap-2 py-2 px-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {customerUser.photoURL ? (
                  <img
                    src={customerUser.photoURL}
                    alt={customerUser.displayName || 'User'}
                    className="w-6 h-6 rounded-full object-cover border border-emerald-300 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                <span className="font-bold text-emerald-950 truncate">
                  {customerUser.displayName || customerUser.email || 'লগইন করা আছে'}
                </span>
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
                <span>লগআউট</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openLoginModal();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-black text-emerald-950 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-xl cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-emerald-800" />
              <span>Google দিয়ে লগইন করুন (অর্ডার করতে)</span>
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
