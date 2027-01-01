import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Upload,
  Trash2,
  Check,
  Save,
  Eye,
  Copy,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { getActiveBrandShareUrl } from '../../utils/shareUrl';
import { useStore } from '../../context/StoreContext';
import {
  ALL_STICKER_KEYS,
  FESTIVAL_PRESETS,
  FESTIVAL_STICKER_META,
  FESTIVAL_THEMES,
  FestivalStickerArt,
  FestivalPreset,
} from '../common/FestivalStickers';
import {
  FestivalGreetingConfig,
  FestivalOccasion,
  FestivalStickerKey,
  FestivalTheme,
} from '../../types';
import { uploadMediaImage } from '../../utils/mediaStorage';

interface FestivalGreetingViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const FestivalGreetingView: React.FC<FestivalGreetingViewProps> = ({ onNotify }) => {
  const { settings, updateSettings } = useStore();
  const defaultBrand = settings.brandName || 'SUNDARBAN BD';
  const cfg = settings.festivalGreeting;

  const [enabled, setEnabled] = useState(cfg?.enabled !== false);
  const [occasion, setOccasion] = useState<FestivalOccasion>(cfg?.occasion || 'thanks');
  const [buttonLabel, setButtonLabel] = useState(cfg?.buttonLabel || 'শুভেচ্ছা');
  const [title, setTitle] = useState(cfg?.title || 'শুভেচ্ছা ও ভালোবাসা!');
  const [message, setMessage] = useState(
    cfg?.message ??
      `${defaultBrand} পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই আন্তরিক শুভেচ্ছা ও ভালোবাসা। প্রতিটি উৎসবে আমাদের পাশে থাকার জন্য অসংখ্য ধন্যবাদ!`
  );
  const [senderName, setSenderName] = useState(cfg?.senderName || `${defaultBrand} পরিবার`);
  const [stickers, setStickers] = useState<FestivalStickerKey[]>(
    cfg?.stickers && cfg.stickers.length > 0
      ? cfg.stickers
      : ['sparkle_heart', 'gift_box', 'flower_garland']
  );
  const [customImageUrl, setCustomImageUrl] = useState(cfg?.customImageUrl || '');
  const [theme, setTheme] = useState<FestivalTheme>(cfg?.theme || 'emerald');
  const [autoOpenOnce, setAutoOpenOnce] = useState(Boolean(cfg?.autoOpenOnce));
  const [showConfetti, setShowConfetti] = useState(cfg?.showConfetti !== false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  // Track last synced remote snapshot so live updates apply without clobbering user typing
  const lastRemoteSigRef = useRef<string>(
    `${cfg?.greetingId || ''}|${cfg?.updatedAt || ''}|${String(cfg?.enabled ?? true)}`
  );

  useEffect(() => {
    if (!cfg) return;
    const remoteSig = `${cfg.greetingId || ''}|${cfg.updatedAt || ''}|${String(cfg.enabled ?? true)}`;
    if (remoteSig === lastRemoteSigRef.current) return;
    lastRemoteSigRef.current = remoteSig;

    setEnabled(cfg.enabled !== false);
    if (cfg.occasion) setOccasion(cfg.occasion);
    if (typeof cfg.buttonLabel === 'string') setButtonLabel(cfg.buttonLabel);
    if (typeof cfg.title === 'string') setTitle(cfg.title);
    if (typeof cfg.message === 'string') setMessage(cfg.message);
    if (typeof cfg.senderName === 'string') setSenderName(cfg.senderName);
    if (Array.isArray(cfg.stickers) && cfg.stickers.length > 0) setStickers(cfg.stickers);
    if (typeof cfg.customImageUrl === 'string') setCustomImageUrl(cfg.customImageUrl);
    if (cfg.theme) setTheme(cfg.theme);
    setAutoOpenOnce(Boolean(cfg.autoOpenOnce));
    setShowConfetti(cfg.showConfetti !== false);
  }, [cfg]);

  const activeTheme = FESTIVAL_THEMES[theme] || FESTIVAL_THEMES.emerald;
  const primarySticker: FestivalStickerKey = stickers[0] || 'sparkle_heart';

  const buildPayload = (overrides?: Partial<FestivalGreetingConfig>): FestivalGreetingConfig => {
    const nowIso = new Date().toISOString();
    return {
      enabled,
      occasion,
      buttonLabel: buttonLabel.trim() || 'শুভেচ্ছা',
      title: title.trim() || 'শুভেচ্ছা ও ভালোবাসা!',
      message: message.trim(),
      senderName: senderName.trim() || `${defaultBrand} পরিবার`,
      stickers: stickers.length > 0 ? stickers : ['sparkle_heart'],
      customImageUrl: customImageUrl.trim(),
      theme,
      autoOpenOnce,
      showConfetti,
      greetingId: `grt_${Date.now().toString(36)}`,
      updatedAt: nowIso,
      ...overrides,
    };
  };

  // Save ON/OFF immediately so user never stays stuck on "ON"
  const handleToggleEnabled = async () => {
    const next = !enabled;
    setEnabled(next);
    const payload = buildPayload({ enabled: next });
    lastRemoteSigRef.current = `${payload.greetingId}|${payload.updatedAt}|${String(next)}`;
    try {
      setIsToggling(true);
      await updateSettings({ festivalGreeting: payload });
      onNotify(
        next
          ? '✓ উৎসব শুভেচ্ছা ওয়েবসাইটে চালু হয়েছে!'
          : '✓ উৎসব শুভেচ্ছা ওয়েবসাইট থেকে বন্ধ করা হয়েছে!'
      );
    } catch (err: unknown) {
      setEnabled(!next);
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'পরিবর্তন সেভ করা যায়নি'), 'error');
    } finally {
      setIsToggling(false);
    }
  };

  const applyPreset = (preset: FestivalPreset) => {
    setOccasion(preset.occasion);
    setButtonLabel(preset.buttonLabel);
    if (preset.title) setTitle(preset.title);
    if (preset.message) setMessage(preset.message);
    setTheme(preset.theme);
    setStickers(preset.stickers);
    onNotify(`✓ "${preset.label}" টেমপ্লেট লোড হয়েছে — এডিট করুন অথবা "এখনই লাইভ করুন" চাপুন!`);
  };

  const applyAndPublishPreset = async (preset: FestivalPreset) => {
    setOccasion(preset.occasion);
    setButtonLabel(preset.buttonLabel);
    const nextTitle = preset.title || title.trim() || 'শুভেচ্ছা ও ভালোবাসা!';
    const nextMessage = preset.message || message.trim();
    setTitle(nextTitle);
    setMessage(nextMessage);
    setTheme(preset.theme);
    setStickers(preset.stickers);
    setEnabled(true);

    const payload = buildPayload({
      enabled: true,
      occasion: preset.occasion,
      buttonLabel: preset.buttonLabel,
      title: nextTitle,
      message: nextMessage,
      theme: preset.theme,
      stickers: preset.stickers,
    });
    lastRemoteSigRef.current = `${payload.greetingId}|${payload.updatedAt}|true`;

    try {
      setIsSaving(true);
      await updateSettings({ festivalGreeting: payload });
      onNotify(`✓ "${preset.label}" টেমপ্লেট সাথে সাথে লাইভে চালু হয়েছে!`);
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'লাইভ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSticker = (key: FestivalStickerKey) => {
    setStickers((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      if (prev.length >= 6) {
        return [...prev.slice(0, 5), key];
      }
      return [...prev, key];
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadMediaImage(file, 'products');
      setCustomImageUrl(url);
      onNotify('✓ কাস্টম শুভেচ্ছা স্টিকার/ছবি প্রস্তুত হয়েছে!');
    } catch {
      onNotify('ত্রুটি: ছবি আপলোড করা যায়নি', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onNotify('ত্রুটি: শুভেচ্ছার শিরোনাম লিখুন', 'error');
      return;
    }
    const payload = buildPayload();
    lastRemoteSigRef.current = `${payload.greetingId}|${payload.updatedAt}|${String(payload.enabled)}`;
    try {
      setIsSaving(true);
      await updateSettings({ festivalGreeting: payload });
      onNotify('✓ উৎসব শুভেচ্ছা ও স্টিকার সাথে সাথে লাইভে আপডেট হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'সেভ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const shareGreetingUrl = `${
    typeof window !== 'undefined'
      ? window.location.origin
      : getActiveBrandShareUrl(settings.customDomainUrl).replace(/\/+$/, '')
  }/greeting`;

  return (
    <div className="space-y-4 text-xs sm:text-sm">
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs space-y-5">
        {/* Header & Instant ON/OFF Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
          <div className="min-w-0">
            <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
              <span>উৎসব শুভেচ্ছা ও স্টিকার</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              এখান থেকে উৎসব বেছে নিলেই পুরো ওয়েবসাইটের রঙ, হেডার, ফ্ল্যাশ সেল ও শুভেচ্ছা স্টিকার সাথে সাথে সেই উৎসবের টেমপ্লেটে বদলে যাবে!
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`text-xs font-black ${
                enabled ? 'text-emerald-700' : 'text-gray-500'
              }`}
            >
              {isToggling ? 'আপডেট হচ্ছে...' : enabled ? 'চালু আছে (ON)' : 'বন্ধ আছে (OFF)'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="উৎসব শুভেচ্ছা চালু বা বন্ধ করুন"
              disabled={isToggling || isSaving}
              onClick={handleToggleEnabled}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200 cursor-pointer disabled:opacity-60 ${
                enabled ? 'bg-emerald-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Direct Shareable Full-Screen Greeting Link */}
        <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-black text-emerald-950">
              সরাসরি ফুল-স্ক্রিন শুভেচ্ছা লিংক (ওয়েবসাইটের ভেতরে ঢোকা ছাড়াই দেখাবে):
            </p>
            <p className="text-[11px] font-mono text-emerald-800 truncate select-all">
              {shareGreetingUrl}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareGreetingUrl);
                  onNotify('✓ ফুল-স্ক্রিন শুভেচ্ছা লিংক কপি হয়েছে!');
                } catch {
                  onNotify('লিংক কপি করা যায়নি', 'error');
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs rounded-xl cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>লিংক কপি</span>
            </button>
            <a
              href="/greeting"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>ফুল-স্ক্রিন দেখুন</span>
            </a>
          </div>
        </div>

        {/* Visual Festival Template Cards */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block font-black text-gray-900 text-xs sm:text-sm">
              উৎসব অনুযায়ী রেডি টেমপ্লেট (স্টিকার ও রঙসহ):
            </label>
            <span className="text-[11px] text-gray-500">
              কার্ডে চাপলে লোড হবে • "লাইভ করুন" চাপলে সাথে সাথে চালু হবে
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {FESTIVAL_PRESETS.map((preset) => {
              const pTheme = FESTIVAL_THEMES[preset.theme] || FESTIVAL_THEMES.emerald;
              const isSelected = occasion === preset.occasion;
              const stickerPreview = preset.stickers[0] || 'sparkle_heart';
              return (
                <div
                  key={preset.occasion}
                  className={`rounded-2xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70 ring-2 ring-emerald-400/60 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-xs'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="flex flex-col items-center gap-1.5 text-center cursor-pointer w-full"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${pTheme.gradient} flex items-center justify-center shadow-xs`}
                    >
                      <FestivalStickerArt sticker={stickerPreview} size={36} />
                    </div>
                    <span className="text-xs font-black text-gray-900 leading-tight">
                      {preset.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500">
                      <span className={`w-2 h-2 rounded-full ${pTheme.swatch}`} />
                      <span>{pTheme.label}</span>
                    </span>
                  </button>

                  {preset.occasion !== 'custom' && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void applyAndPublishPreset(preset)}
                      className="w-full py-1 px-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Zap className="w-3 h-3 text-amber-300" />
                      <span>লাইভ করুন</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-1">
          {/* Left: Form Controls */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ছোট বাটনের নাম (লেবেল):
                </label>
                <input
                  type="text"
                  value={buttonLabel}
                  onChange={(e) => setButtonLabel(e.target.value)}
                  placeholder="যেমন: ঈদ মোবারক"
                  maxLength={24}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  প্রেরকের নাম:
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={`${defaultBrand} পরিবার`}
                  maxLength={60}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                শুভেচ্ছা শিরোনাম:
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: ঈদ মোবারক!"
                maxLength={80}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                শুভেচ্ছা বার্তা:
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="উৎসবের শুভেচ্ছা বার্তা লিখুন..."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs leading-relaxed"
              />
            </div>

            {/* Theme Color Picker */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">রঙের থিম:</label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FESTIVAL_THEMES) as FestivalTheme[]).map((key) => {
                  const t = FESTIVAL_THEMES[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                        theme === key
                          ? 'border-gray-900 bg-gray-100 ring-2 ring-emerald-500'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${t.swatch}`} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticker Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700">
                উৎসবের স্টিকার বাছাই করুন (প্রথমটি মূল আইকনে দেখাবে):
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ALL_STICKER_KEYS.map((sk) => {
                  const selected = stickers.includes(sk);
                  const orderIdx = stickers.indexOf(sk);
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => toggleSticker(sk)}
                      className={`relative p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400'
                          : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-700 text-white text-[9px] font-black flex items-center justify-center">
                          {orderIdx === 0 ? '★' : <Check className="w-2.5 h-2.5" />}
                        </span>
                      )}
                      <FestivalStickerArt sticker={sk} size={36} />
                      <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">
                        {FESTIVAL_STICKER_META[sk].shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Sticker / Photo Upload */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <label className="block text-xs font-bold text-gray-800">
                নিজস্ব স্টিকার / ছবি আপলোড (ঐচ্ছিক):
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'আপলোড হচ্ছে...' : 'ছবি বাছাই করুন'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {customImageUrl && (
                  <button
                    type="button"
                    onClick={() => setCustomImageUrl('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ছবি মুছুন</span>
                  </button>
                )}
              </div>
            </div>

            {/* Extra Options */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoOpenOnce}
                  onChange={(e) => setAutoOpenOnce(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-700"
                />
                <span>নতুন শুভেচ্ছা সেভ করলে ভিজিটরদের প্রথমবার নিজে থেকেই খুলে দেখাবে</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showConfetti}
                  onChange={(e) => setShowConfetti(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-700"
                />
                <span>কার্ডের ভেতরে উৎসবের স্পার্কেল অ্যানিমেশন দেখাবে</span>
              </label>
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-gray-700">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-emerald-700" />
                <span>লাইভ প্রিভিউ:</span>
              </span>
              <span
                className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                  enabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {enabled ? 'ওয়েবসাইটে দেখাবে' : 'বর্তমানে বন্ধ'}
              </span>
            </div>

            <div className="bg-slate-100 p-4 rounded-2xl border border-gray-200 flex flex-col items-center gap-4">
              <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden border border-amber-300">
                <div
                  className={`bg-gradient-to-br ${activeTheme.gradient} text-white px-5 py-6 text-center`}
                >
                  <div className="flex justify-center mb-2">
                    {customImageUrl ? (
                      <img
                        src={customImageUrl}
                        alt={title}
                        className="w-20 h-20 rounded-full object-cover border-4 border-amber-300 bg-white"
                      />
                    ) : (
                      <FestivalStickerArt sticker={primarySticker} size={72} />
                    )}
                  </div>
                  <span
                    className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full ${activeTheme.badgeBg} mb-1.5`}
                  >
                    {buttonLabel || 'শুভেচ্ছা'}
                  </span>
                  <h4 className="text-xl font-black">{title || 'শুভেচ্ছা শিরোনাম'}</h4>
                </div>
                <div className="p-4 text-center space-y-3">
                  <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                    {message || 'এখানে আপনার উৎসবের শুভেচ্ছা বার্তা দেখাবে।'}
                  </p>
                  <div
                    className={`flex items-center justify-center flex-wrap gap-2 py-2 px-2 rounded-2xl ${activeTheme.softBg} border ${activeTheme.border}`}
                  >
                    {stickers.map((sk) => (
                      <FestivalStickerArt key={sk} sticker={sk} size={34} />
                    ))}
                  </div>
                  <p className={`text-[11px] font-black ${activeTheme.accentText}`}>
                    — {senderName || `${defaultBrand} পরিবার`}
                  </p>
                </div>
              </div>

              {/* Inline Strip Preview */}
              <div
                className={`w-full max-w-sm rounded-2xl bg-gradient-to-r ${activeTheme.gradient} text-white px-3 py-2 flex items-center justify-between gap-2 shadow-sm`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0 overflow-hidden">
                    {customImageUrl ? (
                      <img
                        src={customImageUrl}
                        alt={buttonLabel}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FestivalStickerArt sticker={primarySticker} size={22} />
                    )}
                  </span>
                  <span className="text-xs font-black truncate">{title || 'শুভেচ্ছা'}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-lg ${activeTheme.badgeBg} text-[10px] font-black shrink-0`}
                >
                  {buttonLabel || 'শুভেচ্ছা'} →
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSaving || isUploading}
            onClick={handleSave}
            className="w-full sm:w-auto px-6 py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-amber-300" />
            <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'শুভেচ্ছা ও স্টিকার লাইভে সেভ করুন'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
