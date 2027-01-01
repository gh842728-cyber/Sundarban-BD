import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Sparkles,
  Maximize2,
  Minimize2,
  Home,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  FestivalStickerArt,
  FESTIVAL_STICKER_META,
  FESTIVAL_THEMES,
} from './common/FestivalStickers';
import { FestivalStickerKey } from '../types';
import { getActiveBrandShareUrl } from '../utils/shareUrl';

interface FestivalGreetingWidgetProps {
  standaloneMode?: boolean;
}

export const FestivalGreetingWidget: React.FC<FestivalGreetingWidgetProps> = ({
  standaloneMode = false,
}) => {
  const { settings } = useStore();
  const cfg = settings.festivalGreeting;

  const [isOpen, setIsOpen] = useState(standaloneMode);
  const [barDismissed, setBarDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [activeHeroSticker, setActiveHeroSticker] = useState<FestivalStickerKey | null>(null);

  const enabled = cfg?.enabled !== false;
  const occasion = cfg?.occasion || 'thanks';
  const themeKey = cfg?.theme || 'emerald';
  const theme = FESTIVAL_THEMES[themeKey] || FESTIVAL_THEMES.emerald;
  const stickers: FestivalStickerKey[] =
    cfg?.stickers && cfg.stickers.length > 0
      ? cfg.stickers
      : ['sparkle_heart', 'gift_box', 'flower_garland'];
  const primarySticker: FestivalStickerKey = activeHeroSticker || stickers[0] || 'sparkle_heart';
  const title = cfg?.title?.trim() || 'শুভেচ্ছা ও ভালোবাসা!';
  const message =
    cfg?.message?.trim() ||
    `${settings.brandName || 'SUNDARBAN BD'} পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই আন্তরিক শুভেচ্ছা!`;
  const senderName = cfg?.senderName?.trim() || `${settings.brandName || 'SUNDARBAN BD'} পরিবার`;
  const buttonLabel = cfg?.buttonLabel?.trim() || 'শুভেচ্ছা';
  const greetingId = cfg?.greetingId || cfg?.updatedAt || `${occasion}-${title}`;
  const showConfetti = cfg?.showConfetti !== false;

  useEffect(() => {
    setActiveHeroSticker(null);
    setBarDismissed(false);
  }, [greetingId, cfg?.stickers]);

  useEffect(() => {
    if (!standaloneMode && !enabled && isOpen) {
      setIsOpen(false);
    }
  }, [standaloneMode, enabled, isOpen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-open once per occasion/greeting update if owner enabled it (storefront only)
  useEffect(() => {
    if (standaloneMode || !enabled || !cfg?.autoOpenOnce) return;
    try {
      const seenKey = `sundarban_greeting_seen_${greetingId}`;
      if (!localStorage.getItem(seenKey)) {
        const timer = setTimeout(() => {
          setIsOpen(true);
          localStorage.setItem(seenKey, '1');
        }, 1200);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [standaloneMode, enabled, cfg?.autoOpenOnce, greetingId]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  if (!standaloneMode && !enabled) return null;

  const baseShareUrl = getActiveBrandShareUrl(settings.customDomainUrl).replace(/\/+$/, '');
  const greetingLink = `${baseShareUrl}/greeting`;
  const shareText = `${title}\n${message}\n— ${senderName}\n\n${greetingLink}`;

  const handleCopyWish = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `${title}\n${message}\n— ${senderName}`,
          url: greetingLink,
        });
        return;
      } catch {}
    }
    handleCopyWish();
  };

  const handleClose = () => {
    if (standaloneMode) {
      window.location.href = '/';
    } else {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Non-Blocking Compact Festive Theme Ribbon (never overlaps content!) */}
      {!standaloneMode && !isOpen && !barDismissed && (
        <div className="px-3 sm:px-6 pt-2.5">
          <div
            style={{
              backgroundImage: `radial-gradient(${theme.patternDot} 1.5px, transparent 1.5px)`,
              backgroundSize: '18px 18px',
            }}
            className={`w-full rounded-xl bg-gradient-to-r ${theme.gradient} text-white px-3 sm:px-4 py-2 shadow-sm border border-white/20 flex items-center justify-between gap-2`}
          >
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span className={`w-8 h-8 rounded-full bg-white/15 border ${theme.ring} flex items-center justify-center shrink-0 overflow-hidden`}>
                {cfg?.customImageUrl ? (
                  <img
                    src={cfg.customImageUrl}
                    alt={buttonLabel}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FestivalStickerArt sticker={stickers[0] || 'sparkle_heart'} size={28} />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black truncate leading-tight">
                  {title}
                </p>
                <p className="text-[10px] sm:text-xs text-white/85 truncate">
                  {senderName} • উৎসবের শুভেচ্ছা ও স্টিকার দেখুন
                </p>
              </div>
            </button>

            {/* Secondary Festival Stickers on larger screens */}
            {stickers.length > 1 && (
              <div className="hidden md:flex items-center gap-1 shrink-0">
                {stickers.slice(1, 4).map((sk) => (
                  <FestivalStickerArt key={sk} sticker={sk} size={26} />
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg ${theme.badgeBg} font-black text-[11px] sm:text-xs cursor-pointer whitespace-nowrap shadow-xs`}
              >
                {buttonLabel} →
              </button>
              <button
                type="button"
                onClick={() => setBarDismissed(true)}
                className="p-1 rounded-full text-white/75 hover:text-white hover:bg-black/20 cursor-pointer"
                title="লুকান"
                aria-label="লুকান"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Edge-to-Edge Festive Greeting Canvas */}
      {(standaloneMode || isOpen) && (
        <div
          className={`fixed inset-0 z-50 w-screen min-h-[100dvh] overflow-y-auto bg-gradient-to-br ${theme.gradient} text-white flex flex-col animate-fadeIn`}
        >
          {/* Floating Festive Sparkles across full viewport */}
          {showConfetti && (
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
              <span className="absolute top-[8%] left-[7%] w-3 h-3 rounded-full bg-amber-300/80 animate-bounce" />
              <span className="absolute top-[14%] right-[10%] w-2.5 h-2.5 rounded-full bg-white/75 animate-pulse" />
              <span className="absolute top-[30%] left-[15%] w-2 h-2 rounded-full bg-rose-300/80 animate-pulse" />
              <span className="absolute top-[38%] right-[14%] w-3 h-3 rounded-full bg-amber-200/80 animate-bounce" />
              <span className="absolute bottom-[18%] left-[10%] w-2.5 h-2.5 rounded-full bg-emerald-200/80 animate-pulse" />
              <span className="absolute bottom-[14%] right-[9%] w-3 h-3 rounded-full bg-amber-300/85 animate-bounce" />
              <span className="absolute top-[60%] left-[6%] w-2 h-2 rounded-full bg-white/60" />
              <span className="absolute top-[72%] right-[18%] w-2 h-2 rounded-full bg-amber-200/75" />
            </div>
          )}

          {/* Top Bar */}
          <div className="relative z-10 w-full flex items-center justify-between gap-2 px-4 sm:px-8 pt-4 sm:pt-5">
            <span className={`inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full ${theme.badgeBg} shadow-md`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{buttonLabel}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleBrowserFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/25 hover:bg-black/40 border border-white/25 text-white text-xs font-bold cursor-pointer transition-colors"
                title={isBrowserFullscreen ? 'ফুল-স্ক্রিন বন্ধ করুন' : 'সম্পূর্ণ স্ক্রিন করুন'}
              >
                {isBrowserFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">স্বাভাবিক</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ফুল স্ক্রিন</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 text-white text-xs font-bold cursor-pointer transition-colors"
                aria-label="বন্ধ করুন"
              >
                {standaloneMode ? (
                  <>
                    <Home className="w-3.5 h-3.5" />
                    <span>ওয়েবসাইট</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">বন্ধ করুন</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Center Full-Screen Content */}
          <div className="relative z-10 flex-1 w-full flex flex-col items-center justify-center px-4 sm:px-8 py-8 text-center">
            <div className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-5 sm:space-y-6">
              {/* Hero Sticker / Custom Image */}
              <div className="relative flex justify-center">
                {cfg?.customImageUrl && !activeHeroSticker ? (
                  <img
                    src={cfg.customImageUrl}
                    alt={title}
                    className="w-32 h-32 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-amber-300 bg-white shadow-2xl"
                  />
                ) : (
                  <div className="drop-shadow-2xl transition-transform hover:scale-105">
                    <div className="sm:hidden">
                      <FestivalStickerArt sticker={primarySticker} size={116} />
                    </div>
                    <div className="hidden sm:block">
                      <FestivalStickerArt sticker={primarySticker} size={156} />
                    </div>
                  </div>
                )}
              </div>

              {/* Greeting Heading & Message */}
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight drop-shadow-md leading-tight">
                  {title}
                </h1>
                <p className="text-base sm:text-xl text-white/95 leading-relaxed font-medium whitespace-pre-line max-w-xl mx-auto">
                  {message}
                </p>
              </div>

              {/* Interactive Festival Sticker Strip (tap any sticker to feature it big!) */}
              {stickers.length > 0 && (
                <div className="w-full space-y-2">
                  <div className="flex items-center justify-center flex-wrap gap-3 sm:gap-4 py-3 px-4 rounded-3xl bg-white/15 border border-white/25 backdrop-blur-xs">
                    {stickers.map((sk) => {
                      const isSelected = !activeHeroSticker
                        ? sk === stickers[0] && !cfg?.customImageUrl
                        : sk === activeHeroSticker;
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => setActiveHeroSticker(sk)}
                          className={`flex flex-col items-center gap-1 p-1.5 rounded-2xl transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white/25 ring-2 ring-amber-300 scale-105'
                              : 'hover:bg-white/15 hover:scale-105'
                          }`}
                          title={FESTIVAL_STICKER_META[sk]?.label}
                        >
                          <FestivalStickerArt sticker={sk} size={52} />
                          <span className="text-[11px] font-bold text-white/95">
                            {FESTIVAL_STICKER_META[sk]?.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-sm sm:text-base font-black text-amber-300 tracking-wide">
                — {senderName}
              </p>

              {/* Action Buttons */}
              <div className="w-full max-w-md grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="py-3 px-4 bg-white hover:bg-emerald-50 text-emerald-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-700" />
                  <span>WhatsApp শুভেচ্ছা</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyWish}
                  className="py-3 px-4 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-900" />
                      <span>কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>লিংক কপি করুন</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="text-white/90 hover:text-amber-300 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>অন্যদের শেয়ার করুন</span>
                </button>
                <span className="text-white/40">•</span>
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-amber-200 hover:text-white font-bold cursor-pointer"
                >
                  {standaloneMode ? 'মূল ওয়েবসাইটে যান →' : 'বন্ধ করুন'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
