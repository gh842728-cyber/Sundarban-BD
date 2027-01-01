import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  Flame,
  LayoutTemplate,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HomeSectionConfigItem } from '../../types';
import {
  DEFAULT_HOME_SECTIONS,
  HOME_SECTION_META,
  resolveHomeSections,
} from '../../utils/homeLayout';

interface HomeLayoutViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const HomeLayoutView: React.FC<HomeLayoutViewProps> = ({ onNotify }) => {
  const { settings, updateSettings } = useStore();
  const [sections, setSections] = useState<HomeSectionConfigItem[]>(() =>
    resolveHomeSections(settings.homeLayout)
  );
  const [flashDealsTitle, setFlashDealsTitle] = useState(
    settings.homeLayout?.flashDealsTitle || 'ফ্ল্যাশ সেল / আজকের ছাড়'
  );
  const [flashDealsSubtitle, setFlashDealsSubtitle] = useState(
    settings.homeLayout?.flashDealsSubtitle || 'চলমান ছাড়'
  );
  const [productsTitle, setProductsTitle] = useState(
    settings.homeLayout?.productsTitle || 'আপনার জন্য (Just For You)'
  );

  // Flash Sale Countdown Banner state (synced with settings.flashSale)
  const [flashEnabled, setFlashEnabled] = useState(settings.flashSale?.enabled ?? false);
  const [flashTitle, setFlashTitle] = useState(
    settings.flashSale?.title || '🔥 ধামাকা ফ্ল্যাশ সেল!'
  );
  const [flashSubtitle, setFlashSubtitle] = useState(
    settings.flashSale?.subtitle || 'সীমিত সময়ের জন্য আকর্ষণীয় ছাড়'
  );
  const [flashDiscountText, setFlashDiscountText] = useState(
    settings.flashSale?.discountText || 'সর্বোচ্চ ২০% পর্যন্ত ছাড়!'
  );
  const [flashEndTimeLocal, setFlashEndTimeLocal] = useState(() =>
    toDatetimeLocalValue(settings.flashSale?.endTime)
  );

  const [isSaving, setIsSaving] = useState(false);
  const lastRemoteSigRef = useRef('');

  useEffect(() => {
    const sig = JSON.stringify({
      homeLayout: settings.homeLayout || null,
      flashSale: settings.flashSale || null,
    });
    if (sig !== lastRemoteSigRef.current) {
      lastRemoteSigRef.current = sig;
      setSections(resolveHomeSections(settings.homeLayout));
      setFlashDealsTitle(settings.homeLayout?.flashDealsTitle || 'ফ্ল্যাশ সেল / আজকের ছাড়');
      setFlashDealsSubtitle(settings.homeLayout?.flashDealsSubtitle || 'চলমান ছাড়');
      setProductsTitle(settings.homeLayout?.productsTitle || 'আপনার জন্য (Just For You)');
      setFlashEnabled(settings.flashSale?.enabled ?? false);
      setFlashTitle(settings.flashSale?.title || '🔥 ধামাকা ফ্ল্যাশ সেল!');
      setFlashSubtitle(settings.flashSale?.subtitle || 'সীমিত সময়ের জন্য আকর্ষণীয় ছাড়');
      setFlashDiscountText(settings.flashSale?.discountText || 'সর্বোচ্চ ২০% পর্যন্ত ছাড়!');
      setFlashEndTimeLocal(toDatetimeLocalValue(settings.flashSale?.endTime));
    }
  }, [settings.homeLayout, settings.flashSale]);

  const persistHomeLayout = async (
    nextSections: HomeSectionConfigItem[],
    successMsg: string,
    titleOverrides?: { flashDealsTitle?: string; flashDealsSubtitle?: string; productsTitle?: string }
  ) => {
    try {
      setIsSaving(true);
      await updateSettings({
        homeLayout: {
          sections: nextSections,
          flashDealsTitle: (titleOverrides?.flashDealsTitle ?? flashDealsTitle).trim(),
          flashDealsSubtitle: (titleOverrides?.flashDealsSubtitle ?? flashDealsSubtitle).trim(),
          productsTitle: (titleOverrides?.productsTitle ?? productsTitle).trim(),
        },
      });
      onNotify(successMsg, 'success');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'সেভ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleSection = async (index: number) => {
    const next = sections.map((s, i) => (i === index ? { ...s, enabled: !s.enabled } : s));
    const toggled = next[index];
    setSections(next);
    const label = HOME_SECTION_META[toggled.key]?.title || toggled.key;
    await persistHomeLayout(
      next,
      toggled.enabled ? `✓ "${label}" চালু করা হয়েছে!` : `⏸️ "${label}" বন্ধ করা হয়েছে!`
    );
  };

  const handleMoveSection = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setSections(next);
    await persistHomeLayout(next, '✓ হোমপেজের সাজানো ক্রম লাইভে আপডেট হয়েছে!');
  };

  const handleResetDefault = async () => {
    const next = DEFAULT_HOME_SECTIONS.map((s) => ({ ...s }));
    setSections(next);
    setFlashDealsTitle('ফ্ল্যাশ সেল / আজকের ছাড়');
    setFlashDealsSubtitle('চলমান ছাড়');
    setProductsTitle('আপনার জন্য (Just For You)');
    await persistHomeLayout(next, '✓ হোমপেজ ডিফল্ট ক্রমে ফিরিয়ে আনা হয়েছে!', {
      flashDealsTitle: 'ফ্ল্যাশ সেল / আজকের ছাড়',
      flashDealsSubtitle: 'চলমান ছাড়',
      productsTitle: 'আপনার জন্য (Just For You)',
    });
  };

  const saveFlashSaleConfig = async (
    nextEnabled: boolean,
    nextEndLocal: string,
    msg: string
  ) => {
    try {
      setIsSaving(true);
      let endIso = nextEndLocal ? new Date(nextEndLocal).toISOString() : '';
      // If turning ON and date is missing or already expired, automatically set +48 hours
      if (nextEnabled && (!endIso || new Date(endIso).getTime() <= Date.now())) {
        endIso = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
        setFlashEndTimeLocal(toDatetimeLocalValue(endIso));
      }
      await updateSettings({
        flashSale: {
          enabled: nextEnabled,
          title: flashTitle.trim() || '🔥 ধামাকা ফ্ল্যাশ সেল!',
          subtitle: flashSubtitle.trim(),
          discountText: flashDiscountText.trim(),
          endTime: endIso || new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
          targetCategory: settings.flashSale?.targetCategory || '',
        },
      });
      onNotify(msg, 'success');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ফ্ল্যাশ সেল সেভ হয়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const extendFlashSaleByDays = async (days: number) => {
    const newEnd = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
    const localVal = toDatetimeLocalValue(newEnd);
    setFlashEndTimeLocal(localVal);
    setFlashEnabled(true);
    await saveFlashSaleConfig(
      true,
      localVal,
      `✓ কাউন্টডাউন ব্যানার আগামী ${days} দিনের জন্য চালু হয়েছে!`
    );
  };

  const isFlashExpired =
    !flashEndTimeLocal || new Date(flashEndTimeLocal).getTime() <= Date.now();

  return (
    <div className="space-y-4 text-xs sm:text-sm">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <LayoutTemplate className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-base text-gray-900">
              হোমপেজ সাজান ও সেকশন কন্ট্রোল
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              কোন সেকশন চালু/বন্ধ থাকবে এবং কোনটার পর কোনটা দেখাবে — নিজের ইচ্ছামতো সাজান। সাথে সাথেই ওয়েবসাইটে লাইভ হবে।
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={handleResetDefault}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ডিফল্ট ক্রমে ফিরুন</span>
        </button>
      </div>

      {/* Top Countdown Flash Sale Bar Controller (Fixes expired timer bug!) */}
      <div className="bg-gradient-to-br from-amber-50 to-orange-50/80 border border-amber-300 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="font-black text-amber-950 text-xs sm:text-sm flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-600 shrink-0" />
              <span>উপরের কাউন্টডাউন ফ্ল্যাশ সেল ব্যানার</span>
            </h4>
            <p className="text-[11px] text-amber-900/80 mt-0.5">
              {flashEnabled
                ? isFlashExpired
                  ? '⚠️ সময় শেষ হয়ে গেছে — নিচে থেকে নতুন সময় দিন অথবা চালু রাখলে অটো +২ দিন হবে'
                  : '● বর্তমানে ওয়েবসাইটের উপরে লাইভ চালু আছে'
                : '○ বর্তমানে বন্ধ আছে (ওয়েবসাইটে দেখাবে না)'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={flashEnabled}
            disabled={isSaving}
            onClick={() => {
              const next = !flashEnabled;
              setFlashEnabled(next);
              saveFlashSaleConfig(
                next,
                flashEndTimeLocal,
                next
                  ? '✓ কাউন্টডাউন ফ্ল্যাশ সেল ব্যানার চালু হয়েছে!'
                  : '⏸️ কাউন্টডাউন ফ্ল্যাশ সেল ব্যানার বন্ধ করা হয়েছে!'
              );
            }}
            className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-60 ${
              flashEnabled ? 'bg-orange-600 border-orange-700' : 'bg-gray-300 border-gray-400'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                flashEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-gray-800 mb-1">ব্যানারের শিরোনাম:</label>
            <input
              type="text"
              value={flashTitle}
              onChange={(e) => setFlashTitle(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-800 mb-1">ছাড়ের লেখা:</label>
            <input
              type="text"
              value={flashDiscountText}
              onChange={(e) => setFlashDiscountText(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs font-bold text-rose-600"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-800 mb-1">ছোট সাবটাইটেল (ঐচ্ছিক):</label>
            <input
              type="text"
              value={flashSubtitle}
              onChange={(e) => setFlashSubtitle(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-800 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-orange-600" />
              <span>কখন শেষ হবে (তারিখ ও সময়):</span>
            </label>
            <input
              type="datetime-local"
              value={flashEndTimeLocal}
              onChange={(e) => setFlashEndTimeLocal(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-amber-200 rounded-xl text-xs font-semibold"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => extendFlashSaleByDays(1)}
            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            +১ দিন চালু
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => extendFlashSaleByDays(3)}
            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            +৩ দিন চালু
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => extendFlashSaleByDays(7)}
            className="px-2.5 py-1.5 bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            +৭ দিন চালু
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() =>
              saveFlashSaleConfig(
                flashEnabled,
                flashEndTimeLocal,
                '✓ কাউন্টডাউন ফ্ল্যাশ সেল সেটিংস সেভ হয়েছে!'
              )
            }
            className="ml-auto inline-flex items-center gap-1.5 px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'সেভ হচ্ছে...' : 'ব্যানার সেভ করুন'}</span>
          </button>
        </div>
      </div>

      {/* Custom Section Titles */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-3">
        <h4 className="font-black text-gray-900 text-xs sm:text-sm">
          সেকশনের শিরোনাম পরিবর্তন করুন
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              আজকের ছাড় সেকশনের নাম:
            </label>
            <input
              type="text"
              value={flashDealsTitle}
              onChange={(e) => setFlashDealsTitle(e.target.value)}
              placeholder="ফ্ল্যাশ সেল / আজকের ছাড়"
              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              পাশের ছোট ব্যাজ লেখা:
            </label>
            <input
              type="text"
              value={flashDealsSubtitle}
              onChange={(e) => setFlashDealsSubtitle(e.target.value)}
              placeholder="চলমান ছাড়"
              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              মূল পণ্যের সেকশনের নাম:
            </label>
            <input
              type="text"
              value={productsTitle}
              onChange={(e) => setProductsTitle(e.target.value)}
              placeholder="আপনার জন্য (Just For You)"
              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold"
            />
          </div>
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => persistHomeLayout(sections, '✓ সেকশনের নাম লাইভে আপডেট হয়েছে!')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>নামগুলো সেভ করুন</span>
        </button>
      </div>

      {/* Reorderable Section Toggle List */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
          <h4 className="font-black text-gray-900 text-xs sm:text-sm">
            সেকশন চালু / বন্ধ ও ক্রম সাজান (▲ উপরে / ▼ নিচে)
          </h4>
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            {sections.filter((s) => s.enabled).length} / {sections.length} চালু
          </span>
        </div>

        <div className="space-y-2">
          {sections.map((section, idx) => {
            const meta = HOME_SECTION_META[section.key];
            if (!meta) return null;
            return (
              <div
                key={section.key}
                className={`p-3 rounded-xl border transition-colors flex items-center justify-between gap-2.5 ${
                  section.enabled
                    ? 'bg-white border-emerald-200 shadow-2xs'
                    : 'bg-gray-50 border-gray-200 opacity-75'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-xs font-black text-gray-400 w-5 text-center tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-lg shrink-0" aria-hidden="true">
                    {meta.emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="font-black text-xs sm:text-sm text-gray-900 truncate">
                      {meta.title}
                    </p>
                    <p className="text-[11px] text-gray-500 truncate">{meta.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isSaving || idx === 0}
                    onClick={() => handleMoveSection(idx, -1)}
                    aria-label="উপরে নিন"
                    title="উপরে নিন"
                    className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || idx === sections.length - 1}
                    onClick={() => handleMoveSection(idx, 1)}
                    aria-label="নিচে নিন"
                    title="নিচে নিন"
                    className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={section.enabled}
                    aria-label={`${meta.title} চালু বা বন্ধ`}
                    disabled={isSaving}
                    onClick={() => handleToggleSection(idx)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-60 ${
                      section.enabled
                        ? 'bg-emerald-600 border-emerald-700'
                        : 'bg-gray-300 border-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        section.enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
