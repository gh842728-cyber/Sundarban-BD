import React from 'react';
import { FestivalOccasion, FestivalStickerKey, FestivalTheme } from '../../types';

export interface FestivalThemeConfig {
  label: string;
  gradient: string;
  buttonBg: string;
  ring: string;
  badgeBg: string;
  softBg: string;
  border: string;
  accentText: string;
  swatch: string;
  // Storefront Daraz-style template tokens
  headerBg: string;
  headerTopBg: string;
  searchBtnBg: string;
  accentBg: string;
  accentBar: string;
  priceText: string;
  activeTile: string;
  pageTint: string;
  flashGradient: string;
  patternDot: string;
}

export const FESTIVAL_THEMES: Record<FestivalTheme, FestivalThemeConfig> = {
  emerald: {
    label: 'ঈদ ও সুন্দরবন সবুজ',
    gradient: 'from-emerald-900 via-emerald-800 to-teal-700',
    buttonBg: 'from-emerald-700 to-teal-600',
    ring: 'border-amber-300',
    badgeBg: 'bg-amber-400 text-emerald-950',
    softBg: 'bg-emerald-50/80',
    border: 'border-emerald-200',
    accentText: 'text-emerald-800',
    swatch: 'bg-emerald-700',
    headerBg: 'bg-emerald-800',
    headerTopBg: 'bg-emerald-950',
    searchBtnBg: 'bg-amber-400 hover:bg-amber-300 text-emerald-950',
    accentBg: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    accentBar: 'bg-emerald-700',
    priceText: 'text-orange-600',
    activeTile: 'bg-emerald-50 border-emerald-700 ring-2 ring-emerald-500/25',
    pageTint: 'bg-[#f4f5f4]',
    flashGradient: 'from-emerald-800 via-teal-700 to-emerald-900',
    patternDot: 'rgba(251, 191, 36, 0.14)',
  },
  gold: {
    label: 'উৎসব সোনালি',
    gradient: 'from-amber-700 via-orange-600 to-amber-500',
    buttonBg: 'from-amber-500 to-orange-500',
    ring: 'border-white',
    badgeBg: 'bg-white text-amber-900',
    softBg: 'bg-amber-50/90',
    border: 'border-amber-200',
    accentText: 'text-amber-800',
    swatch: 'bg-amber-500',
    headerBg: 'bg-orange-600',
    headerTopBg: 'bg-orange-800',
    searchBtnBg: 'bg-amber-300 hover:bg-amber-200 text-orange-950',
    accentBg: 'bg-orange-600 hover:bg-orange-700 text-white',
    accentBar: 'bg-orange-500',
    priceText: 'text-orange-600',
    activeTile: 'bg-amber-50 border-orange-600 ring-2 ring-orange-400/30',
    pageTint: 'bg-[#f8f5f1]',
    flashGradient: 'from-orange-600 via-amber-500 to-orange-700',
    patternDot: 'rgba(255, 255, 255, 0.18)',
  },
  crimson: {
    label: 'বৈশাখ ও বিজয় লাল',
    gradient: 'from-red-800 via-rose-700 to-emerald-800',
    buttonBg: 'from-red-700 to-rose-600',
    ring: 'border-amber-300',
    badgeBg: 'bg-amber-300 text-red-950',
    softBg: 'bg-rose-50/80',
    border: 'border-rose-200',
    accentText: 'text-red-800',
    swatch: 'bg-red-700',
    headerBg: 'bg-red-700',
    headerTopBg: 'bg-red-950',
    searchBtnBg: 'bg-amber-300 hover:bg-amber-200 text-red-950',
    accentBg: 'bg-red-700 hover:bg-red-800 text-white',
    accentBar: 'bg-red-600',
    priceText: 'text-red-600',
    activeTile: 'bg-rose-50 border-red-600 ring-2 ring-red-400/30',
    pageTint: 'bg-[#f7f3f3]',
    flashGradient: 'from-red-700 via-rose-600 to-emerald-800',
    patternDot: 'rgba(253, 224, 71, 0.15)',
  },
  rose: {
    label: 'ভালোবাসা গোলাপি',
    gradient: 'from-pink-700 via-rose-600 to-fuchsia-700',
    buttonBg: 'from-pink-600 to-rose-500',
    ring: 'border-amber-200',
    badgeBg: 'bg-white text-rose-800',
    softBg: 'bg-pink-50/80',
    border: 'border-pink-200',
    accentText: 'text-rose-700',
    swatch: 'bg-pink-600',
    headerBg: 'bg-rose-700',
    headerTopBg: 'bg-rose-950',
    searchBtnBg: 'bg-amber-300 hover:bg-amber-200 text-rose-950',
    accentBg: 'bg-rose-600 hover:bg-rose-700 text-white',
    accentBar: 'bg-rose-600',
    priceText: 'text-rose-600',
    activeTile: 'bg-pink-50 border-rose-600 ring-2 ring-rose-400/30',
    pageTint: 'bg-[#f8f3f5]',
    flashGradient: 'from-rose-700 via-pink-600 to-fuchsia-700',
    patternDot: 'rgba(255, 255, 255, 0.16)',
  },
  indigo: {
    label: 'রমজান ও রাতের নীল',
    gradient: 'from-slate-900 via-indigo-900 to-blue-800',
    buttonBg: 'from-indigo-700 to-blue-700',
    ring: 'border-amber-300',
    badgeBg: 'bg-amber-400 text-slate-950',
    softBg: 'bg-indigo-50/80',
    border: 'border-indigo-200',
    accentText: 'text-indigo-800',
    swatch: 'bg-indigo-700',
    headerBg: 'bg-indigo-900',
    headerTopBg: 'bg-slate-950',
    searchBtnBg: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    accentBg: 'bg-indigo-700 hover:bg-indigo-800 text-white',
    accentBar: 'bg-indigo-700',
    priceText: 'text-orange-600',
    activeTile: 'bg-indigo-50 border-indigo-700 ring-2 ring-indigo-400/30',
    pageTint: 'bg-[#f3f4f8]',
    flashGradient: 'from-indigo-900 via-blue-800 to-slate-900',
    patternDot: 'rgba(251, 191, 36, 0.15)',
  },
  teal: {
    label: 'জুম্মা শান্ত টিল',
    gradient: 'from-teal-900 via-cyan-800 to-emerald-700',
    buttonBg: 'from-teal-700 to-cyan-600',
    ring: 'border-amber-300',
    badgeBg: 'bg-amber-300 text-teal-950',
    softBg: 'bg-teal-50/80',
    border: 'border-teal-200',
    accentText: 'text-teal-800',
    swatch: 'bg-teal-700',
    headerBg: 'bg-teal-800',
    headerTopBg: 'bg-teal-950',
    searchBtnBg: 'bg-amber-300 hover:bg-amber-200 text-teal-950',
    accentBg: 'bg-teal-700 hover:bg-teal-800 text-white',
    accentBar: 'bg-teal-700',
    priceText: 'text-orange-600',
    activeTile: 'bg-teal-50 border-teal-700 ring-2 ring-teal-400/30',
    pageTint: 'bg-[#f2f6f6]',
    flashGradient: 'from-teal-800 via-cyan-800 to-emerald-800',
    patternDot: 'rgba(253, 224, 71, 0.14)',
  },
};

export const FESTIVAL_STICKER_META: Record<
  FestivalStickerKey,
  { label: string; shortLabel: string }
> = {
  crescent_star: { label: 'চাঁদ ও তারা', shortLabel: 'চাঁদ' },
  lantern: { label: 'উৎসবের লণ্ঠন', shortLabel: 'লণ্ঠন' },
  mosque: { label: 'মসজিদ', shortLabel: 'মসজিদ' },
  gift_box: { label: 'উপহারের বক্স', shortLabel: 'উপহার' },
  boishakh_sun: { label: 'নববর্ষের সূর্য', shortLabel: 'সূর্য' },
  flag_bd: { label: 'লাল-সবুজ পতাকা', shortLabel: 'পতাকা' },
  flower_garland: { label: 'ফুলের শুভেচ্ছা', shortLabel: 'ফুল' },
  sparkle_heart: { label: 'ভালোবাসা ও শুভেচ্ছা', shortLabel: 'শুভেচ্ছা' },
};

export const ALL_STICKER_KEYS: FestivalStickerKey[] = [
  'crescent_star',
  'lantern',
  'mosque',
  'gift_box',
  'boishakh_sun',
  'flag_bd',
  'flower_garland',
  'sparkle_heart',
];

export const FestivalStickerArt: React.FC<{
  sticker: FestivalStickerKey;
  size?: number;
  className?: string;
}> = ({ sticker, size = 48, className = '' }) => {
  switch (sticker) {
    case 'crescent_star':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FEF3C7" fillOpacity="0.92" stroke="#F59E0B" strokeWidth="2.5" />
          <path
            d="M36 16c-9 0-16 7.2-16 16s7 16 16 16c3.8 0 7.3-1.3 10-3.5-2.1 1-4.5 1.5-7 1.5-8.8 0-16-7.2-16-16 0-6.5 3.9-12.1 9.5-14.6A15.8 15.8 0 0 1 36 16Z"
            fill="#065F46"
          />
          <path
            d="M42 20l2.2 4.6 5 .6-3.7 3.5.9 5-4.4-2.4-4.4 2.4.9-5-3.7-3.5 5-.6L42 20Z"
            fill="#F59E0B"
          />
          <circle cx="24" cy="20" r="2" fill="#F59E0B" />
          <circle cx="48" cy="38" r="1.8" fill="#065F46" />
        </svg>
      );
    case 'lantern':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FFF7ED" stroke="#F59E0B" strokeWidth="2.5" />
          <line x1="32" y1="8" x2="32" y2="16" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 18h16l-2-4H26l-2 4Z" fill="#B45309" />
          <path d="M21 20h22l4 13-6 15H23l-6-15 4-13Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          <path d="M27 24h10l2 9-3 10h-8l-3-10 2-9Z" fill="#FEF3C7" />
          <circle cx="32" cy="33" r="4.5" fill="#F97316" />
          <rect x="24" y="48" width="16" height="4" rx="2" fill="#92400E" />
          <circle cx="32" cy="54" r="2" fill="#F59E0B" />
        </svg>
      );
    case 'mosque':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#ECFDF5" stroke="#059669" strokeWidth="2.5" />
          <line x1="32" y1="10" x2="32" y2="16" stroke="#D97706" strokeWidth="2" />
          <circle cx="32" cy="10" r="2.2" fill="#F59E0B" />
          <path d="M20 32c0-9 12-16 12-16s12 7 12 16v16H20V32Z" fill="#065F46" />
          <rect x="13" y="22" width="5" height="26" rx="1.5" fill="#047857" />
          <path d="M12.5 22l3-6 3 6h-6Z" fill="#F59E0B" />
          <rect x="46" y="22" width="5" height="26" rx="1.5" fill="#047857" />
          <path d="M45.5 22l3-6 3 6h-6Z" fill="#F59E0B" />
          <path d="M27 48v-9a5 5 0 0 1 10 0v9H27Z" fill="#FEF3C7" />
          <rect x="11" y="47" width="42" height="3.5" rx="1.5" fill="#064E3B" />
        </svg>
      );
    case 'gift_box':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FEF2F2" stroke="#F43F5E" strokeWidth="2.5" />
          <rect x="16" y="28" width="32" height="21" rx="3" fill="#E11D48" />
          <rect x="14" y="22" width="36" height="8" rx="2.5" fill="#F43F5E" />
          <rect x="29" y="22" width="6" height="27" fill="#FBBF24" />
          <path d="M32 22c-6 0-11-5-8-8s8 3 8 8Z" fill="#FBBF24" />
          <path d="M32 22c6 0 11-5 8-8s-8 3-8 8Z" fill="#F59E0B" />
          <circle cx="19" cy="17" r="2" fill="#FBBF24" />
          <circle cx="46" cy="16" r="1.8" fill="#10B981" />
        </svg>
      );
    case 'boishakh_sun':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FFF1F2" stroke="#DC2626" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="12" fill="#DC2626" />
          <circle cx="32" cy="32" r="8" fill="#FBBF24" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M32 10l3 7h-6l3-7Z"
              fill={deg % 90 === 0 ? '#DC2626' : '#F59E0B'}
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
        </svg>
      );
    case 'flag_bd':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#ECFDF5" stroke="#047857" strokeWidth="2.5" />
          <line x1="16" y1="14" x2="16" y2="52" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="13" r="2.5" fill="#F59E0B" />
          <path d="M17.5 17c10-2 20 3 30 0v20c-10 3-20-2-30 0V17Z" fill="#006A4E" />
          <circle cx="31" cy="27" r="7" fill="#F42A41" />
        </svg>
      );
    case 'flower_garland':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FDF2F8" stroke="#EC4899" strokeWidth="2.5" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="20"
              rx="6"
              ry="10"
              fill={deg % 120 === 0 ? '#EC4899' : '#F472B6'}
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="7" fill="#FBBF24" />
          <circle cx="32" cy="32" r="3" fill="#B45309" />
        </svg>
      );
    case 'sparkle_heart':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#FDF2F8" stroke="#E11D48" strokeWidth="2.5" />
          <path
            d="M32 47s-15-9.2-15-19.5c0-5 3.8-8.5 8.5-8.5 2.8 0 5.3 1.4 6.5 3.7 1.2-2.3 3.7-3.7 6.5-3.7 4.7 0 8.5 3.5 8.5 8.5C47 37.8 32 47 32 47Z"
            fill="#E11D48"
          />
          <path d="M23 13l1.2 2.8 2.8 1.2-2.8 1.2L23 21l-1.2-2.8L19 17l2.8-1.2L23 13Z" fill="#FBBF24" />
          <path d="M46 15l1 2.2 2.2 1-2.2 1L46 21.4l-1-2.2-2.2-1 2.2-1L46 15Z" fill="#F59E0B" />
        </svg>
      );
  }
};

export interface FestivalPreset {
  occasion: FestivalOccasion;
  label: string;
  buttonLabel: string;
  title: string;
  message: string;
  theme: FestivalTheme;
  stickers: FestivalStickerKey[];
}

export const FESTIVAL_PRESETS: FestivalPreset[] = [
  {
    occasion: 'eid',
    label: 'ঈদ মোবারক',
    buttonLabel: 'ঈদ মোবারক',
    title: 'ঈদ মোবারক!',
    message:
      'তাকাব্বালাল্লাহু মিন্না ওয়া মিনকুম। SUNDARBAN BD পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই পবিত্র ঈদের অনেক অনেক শুভেচ্ছা ও ভালোবাসা!',
    theme: 'emerald',
    stickers: ['crescent_star', 'lantern', 'mosque', 'gift_box'],
  },
  {
    occasion: 'ramadan',
    label: 'রমজান মোবারক',
    buttonLabel: 'রমজান',
    title: 'রমজানুল মোবারক!',
    message:
      'পবিত্র মাহে রমজানে আপনার জীবন হোক শান্তি, বরকত ও রহমতে ভরা। SUNDARBAN BD-এর পক্ষ থেকে আন্তরিক শুভেচ্ছা।',
    theme: 'indigo',
    stickers: ['crescent_star', 'lantern', 'mosque'],
  },
  {
    occasion: 'boishakh',
    label: 'পহেলা বৈশাখ',
    buttonLabel: 'শুভ নববর্ষ',
    title: 'শুভ নববর্ষ!',
    message:
      'পুরোনো দিনের সকল গ্লানি মুছে নতুন বছর বয়ে আনুক অনাবিল আনন্দ, সুখ ও সমৃদ্ধি। শুভ পহেলা বৈশাখ!',
    theme: 'crimson',
    stickers: ['boishakh_sun', 'flower_garland', 'gift_box'],
  },
  {
    occasion: 'victory',
    label: 'বিজয় দিবস',
    buttonLabel: 'বিজয় দিবস',
    title: 'মহান বিজয় দিবসের শুভেচ্ছা!',
    message:
      'বিনম্র শ্রদ্ধা ও ভালোবাসায় স্মরণ করছি মহান মুক্তিযুদ্ধের সকল বীর শহিদকে। সবাইকে মহান বিজয় দিবসের শুভেচ্ছা!',
    theme: 'crimson',
    stickers: ['flag_bd', 'flower_garland', 'sparkle_heart'],
  },
  {
    occasion: 'independence',
    label: 'স্বাধীনতা দিবস',
    buttonLabel: 'স্বাধীনতা',
    title: 'মহান স্বাধীনতা দিবসের শুভেচ্ছা!',
    message:
      'লাল-সবুজের গৌরবময় ২৬শে মার্চ মহান স্বাধীনতা দিবসে সবাইকে জানাই আন্তরিক শুভেচ্ছা ও অভিনন্দন।',
    theme: 'emerald',
    stickers: ['flag_bd', 'flower_garland'],
  },
  {
    occasion: 'language',
    label: '২১শে ফেব্রুয়ারি',
    buttonLabel: 'মাতৃভাষা',
    title: 'অমর একুশে ফেব্রুয়ারি',
    message:
      'আন্তর্জাতিক মাতৃভাষা দিবসে সকল ভাষা শহিদদের প্রতি জানাই গভীর শ্রদ্ধা ও ভালোবাসা।',
    theme: 'indigo',
    stickers: ['flag_bd', 'flower_garland'],
  },
  {
    occasion: 'jumma',
    label: 'জুম্মা মোবারক',
    buttonLabel: 'জুম্মা',
    title: 'জুম্মা মোবারক!',
    message:
      'পবিত্র জুম্মার দিনে আল্লাহ আপনার সকল নেক দোয়া কবুল করুন এবং পরিবারে শান্তি ও বরকত দান করুন। আমিন।',
    theme: 'teal',
    stickers: ['mosque', 'crescent_star', 'sparkle_heart'],
  },
  {
    occasion: 'shab_e_barat',
    label: 'শবে বরাত',
    buttonLabel: 'শবে বরাত',
    title: 'পবিত্র শবে বরাতের শুভেচ্ছা!',
    message:
      'রহমত ও মাগফিরাতের এই পবিত্র রাতে সবাই সবার জন্য দোয়া করি। SUNDARBAN BD পরিবারের পক্ষ থেকে শুভেচ্ছা।',
    theme: 'indigo',
    stickers: ['crescent_star', 'lantern', 'mosque'],
  },
  {
    occasion: 'thanks',
    label: 'শুভেচ্ছা ও ধন্যবাদ',
    buttonLabel: 'শুভেচ্ছা',
    title: 'শুভেচ্ছা ও ভালোবাসা!',
    message:
      'SUNDARBAN BD পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই আন্তরিক শুভেচ্ছা ও ভালোবাসা। আমাদের পাশে থাকার জন্য অসংখ্য ধন্যবাদ!',
    theme: 'gold',
    stickers: ['sparkle_heart', 'gift_box', 'flower_garland'],
  },
  {
    occasion: 'custom',
    label: 'কাস্টম শুভেচ্ছা',
    buttonLabel: 'শুভেচ্ছা',
    title: '',
    message: '',
    theme: 'rose',
    stickers: ['sparkle_heart', 'flower_garland'],
  },
];
