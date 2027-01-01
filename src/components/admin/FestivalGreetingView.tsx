import React, { useState } from 'react';
import {
  Sparkles,
  Upload,
  Trash2,
  Check,
  Save,
  Eye,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { getActiveBrandShareUrl } from '../../utils/shareUrl';
import { useStore } from '../../context/StoreContext';
import {
  ALL_STICKER_KEYS,
  FESTIVAL_PRESETS,
  FESTIVAL_STICKER_META,
  FESTIVAL_THEMES,
  FestivalStickerArt,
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
  const initial: FestivalGreetingConfig = settings.festivalGreeting || {
    enabled: true,
    occasion: 'thanks',
    buttonLabel: 'শুভেচ্ছা',
    title: 'শুভেচ্ছা ও ভালোবাসা!',
    message:
      'SUNDARBAN BD পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই আন্তরিক শুভেচ্ছা ও ভালোবাসা। প্রতিটি উৎসবে আমাদের পাশে থাকার জন্য অসংখ্য ধন্যবাদ!',
    senderName: `${settings.brandName || 'SUNDARBAN BD'} পরিবার`,
    stickers: ['sparkle_heart', 'gift_box', 'flower_garland'],
    customImageUrl: '',
    theme: 'emerald',
    autoOpenOnce: false,
    showConfetti: true,
  };

  const [enabled, setEnabled] = useState(initial.enabled !== false);
  const [occasion, setOccasion] = useState<FestivalOccasion>(initial.occasion || 'thanks');
  const [buttonLabel, setButtonLabel] = useState(initial.buttonLabel || 'শুভেচ্ছা');
  const [title, setTitle] = useState(initial.title || 'শুভেচ্ছা ও ভালোবাসা!');
  const [message, setMessage] = useState(initial.message || '');
  const [senderName, setSenderName] = useState(
    initial.senderName || `${settings.brandName || 'SUNDARBAN BD'} পরিবার`
  );
  const [stickers, setStickers] = useState<FestivalStickerKey[]>(
    initial.stickers && initial.stickers.length > 0
      ? initial.stickers
      : ['sparkle_heart', 'gift_box']
  );
  const [customImageUrl, setCustomImageUrl] = useState(initial.customImageUrl || '');
  const [theme, setTheme] = useState<FestivalTheme>(initial.theme || 'emerald');
  const [autoOpenOnce, setAutoOpenOnce] = useState(Boolean(initial.autoOpenOnce));
  const [showConfetti, setShowConfetti] = useState(initial.showConfetti !== false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeTheme = FESTIVAL_THEMES[theme] || FESTIVAL_THEMES.emerald;
  const primarySticker: FestivalStickerKey = stickers[0] || 'sparkle_heart';

  const applyPreset = (presetOccasion: FestivalOccasion) => {
    const preset = FESTIVAL_PRESETS.find((p) => p.occasion === presetOccasion);
    if (!preset) return;
    setOccasion(preset.occasion);
    setButtonLabel(preset.buttonLabel);
    if (preset.title) setTitle(preset.title);
    if (preset.message) setMessage(preset.message);
    setTheme(preset.theme);
    setStickers(preset.stickers);
    onNotify(`✓ "${preset.label}" টেমপ্লেট লোড হয়েছে — সেভ করলে লাইভ হবে!`);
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
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      onNotify('ত্রুটি: শুভেচ্ছার শিরোনাম লিখুন', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const payload: FestivalGreetingConfig = {
      enabled,
      occasion,
      buttonLabel: buttonLabel.trim() || 'শুভেচ্ছা',
      title: title.trim(),
      message: message.trim(),
      senderName: senderName.trim() || `${settings.brandName || 'SUNDARBAN BD'} পরিবার`,
      stickers: stickers.length > 0 ? stickers : ['sparkle_heart'],
      customImageUrl: customImageUrl.trim(),
      theme,
      autoOpenOnce,
      showConfetti,
      greetingId: `grt_${Date.now().toString(36)}`,
      updatedAt: nowIso,
    };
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

  return (
    <div className="space-y-4 text-xs sm:text-sm">
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-5">
        {/* Header & ON/OFF Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>উৎসব শুভেচ্ছা আইকন ও স্টিকার</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              ওয়েবসাইটের বাম পাশে ছোট শুভেচ্ছা আইকন থাকবে — যেকোনো উৎসবে এখান থেকেই স্টিকার ও লেখা বদলাতে পারবেন।
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer gap-2">
            <span className="text-xs font-bold text-gray-700">
              {enabled ? 'চালু আছে' : 'বন্ধ আছে'}
            </span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[22px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
          </label>
        </div>

        {/* Direct Shareable Full-Screen Greeting Link */}
        {(() => {
          const shareGreetingUrl = `${typeof window !== 'undefined' ? window.location.origin : getActiveBrandShareUrl(settings.customDomainUrl).replace(/\/+$/, '')}/greeting`;
          return (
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
                    } catch {}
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
          );
        })()}

        {/* 1-Click Festival Presets */}
        <div className="space-y-2">
          <label className="block font-bold text-gray-800 text-xs">
            ১-ক্লিকে উৎসব বেছে নিন (টেমপ্লেট):
          </label>
          <div className="flex flex-wrap gap-1.5">
            {FESTIVAL_PRESETS.map((preset) => (
              <button
                key={preset.occasion}
                type="button"
                onClick={() => applyPreset(preset.occasion)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  occasion === preset.occasion
                    ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Form Controls */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ছোট আইকনের নাম (লেবেল):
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
                  placeholder="SUNDARBAN BD পরিবার"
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
                উৎসবের স্টিকার বাছাই করুন (প্রথমটি ফ্লোটিং আইকনে দেখাবে):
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
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
              <Eye className="w-4 h-4 text-emerald-700" />
              <span>লাইভ প্রিভিউ (ভিজিটররা যেভাবে দেখবে):</span>
            </div>

            <div className="bg-slate-100 p-4 rounded-2xl border border-gray-200 flex flex-col items-center gap-4">
              <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden border border-amber-300">
                <div className={`bg-gradient-to-br ${activeTheme.gradient} text-white px-5 py-6 text-center`}>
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
                  <span className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full ${activeTheme.badgeBg} mb-1.5`}>
                    {buttonLabel || 'শুভেচ্ছা'}
                  </span>
                  <h4 className="text-xl font-black">{title || 'শুভেচ্ছা শিরোনাম'}</h4>
                </div>
                <div className="p-4 text-center space-y-3">
                  <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                    {message || 'এখানে আপনার উৎসবের শুভেচ্ছা বার্তা দেখাবে।'}
                  </p>
                  <div className={`flex items-center justify-center flex-wrap gap-2 py-2 px-2 rounded-2xl ${activeTheme.softBg} border ${activeTheme.border}`}>
                    {stickers.map((sk) => (
                      <FestivalStickerArt key={sk} sticker={sk} size={34} />
                    ))}
                  </div>
                  <p className={`text-[11px] font-black ${activeTheme.accentText}`}>
                    — {senderName || 'SUNDARBAN BD পরিবার'}
                  </p>
                </div>
              </div>

              {/* Mini Floating Icon Preview */}
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <span className={`w-11 h-11 rounded-full bg-gradient-to-tr ${activeTheme.buttonBg} p-1 border-2 ${activeTheme.ring} shadow-md flex items-center justify-center`}>
                  {customImageUrl ? (
                    <img
                      src={customImageUrl}
                      alt={buttonLabel}
                      className="w-full h-full object-cover rounded-full bg-white"
                    />
                  ) : (
                    <FestivalStickerArt sticker={primarySticker} size={34} />
                  )}
                </span>
                <span className="font-bold">সাইটের উপরে ছোট শুভেচ্ছা বার থাকবে (কারো অসুবিধা হবে না) — চাপলেই ফুল-স্ক্রিন খুলবে</span>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-2 border-t border-gray-100 flex justify-end">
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
