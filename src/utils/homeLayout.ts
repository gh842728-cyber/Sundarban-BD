import { HomeLayoutConfig, HomeSectionConfigItem, HomeSectionKey } from '../types';

export const DEFAULT_HOME_SECTIONS: HomeSectionConfigItem[] = [
  { key: 'festivalRibbon', enabled: true },
  { key: 'mainBanner', enabled: true },
  { key: 'quickServices', enabled: true },
  { key: 'luckyCoupon', enabled: true },
  { key: 'trendingSearch', enabled: true },
  { key: 'flashDeals', enabled: true },
  { key: 'categoryStrip', enabled: true },
  { key: 'products', enabled: true },
  { key: 'services', enabled: true },
  { key: 'reviews', enabled: true },
  { key: 'facebookCard', enabled: true },
  { key: 'trustBadges', enabled: true },
];

export const HOME_SECTION_META: Record<
  HomeSectionKey,
  { title: string; description: string; emoji: string }
> = {
  festivalRibbon: {
    title: 'উৎসবের শুভেচ্ছা রিবন',
    description: 'হোমপেজের উপরে উৎসবের রঙিন স্টিকার ও শুভেচ্ছা বার্তা',
    emoji: '🎉',
  },
  mainBanner: {
    title: 'প্রধান ব্যানার ও স্লাইডার',
    description: 'বড় অফার ব্যানার স্লাইডার অথবা ব্র্যান্ড হিরো ব্যানার',
    emoji: '🖼️',
  },
  quickServices: {
    title: 'কুইক সার্ভিস আইকন বার',
    description: 'দ্রুত ডেলিভারি, COD, অফার, ট্র্যাক, লাইভ চ্যাট ও ফাস্টফুড সময়',
    emoji: '⚡',
  },
  luckyCoupon: {
    title: 'ভাগ্যের ঘষা কুপন ব্যানার',
    description: '১ জন বিজয়ীর জন্য লাইভ স্ক্র্যাচ কুপন অফার কার্ড',
    emoji: '🎁',
  },
  trendingSearch: {
    title: 'জনপ্রিয় সার্চ ট্যাগ',
    description: 'দেশি মুরগি, মাছ, মধু ইত্যাদি দ্রুত খোঁজার বাটন সারি',
    emoji: '🔍',
  },
  flashDeals: {
    title: 'ফ্ল্যাশ সেল / আজকের ছাড়',
    description: 'ডিসকাউন্টে থাকা পণ্যগুলোর বিশেষ সারি (এখান থেকে বন্ধ/চালু করুন)',
    emoji: '🔥',
  },
  categoryStrip: {
    title: 'ক্যাটাগরি বার (স্টিকারসহ)',
    description: 'রঙিন আইকন ও স্টিকারসহ লম্বা স্ক্রলযোগ্য ক্যাটাগরি লাইন',
    emoji: '🗂️',
  },
  products: {
    title: 'সকল পণ্য গ্রিড (Just For You)',
    description: 'ক্রেতাদের কেনাকাটার মূল পণ্যের তালিকা',
    emoji: '🛍️',
  },
  services: {
    title: 'ডাইনামিক সার্ভিস সেকশন',
    description: 'সার্ভিস ট্যাব থেকে যুক্ত করা অতিরিক্ত সেবাসমূহ',
    emoji: '🛠️',
  },
  reviews: {
    title: 'কাস্টমার রিভিউ ও রেটিং',
    description: 'ক্রেতাদের বাস্তব মতামত ও স্টার রেটিং কার্ড',
    emoji: '⭐',
  },
  facebookCard: {
    title: 'অফিসিয়াল ফেসবুক পেজ কার্ড',
    description: 'সরাসরি ফেসবুক পেজে যাওয়ার কার্ড',
    emoji: '📘',
  },
  trustBadges: {
    title: 'বিশ্বস্ততা ব্যাজ সেকশন',
    description: 'কেন SUNDARBAN BD বেছে নেবেন (ডেলিভারি, COD ও মান)',
    emoji: '🛡️',
  },
};

export function resolveHomeSections(layout?: HomeLayoutConfig): HomeSectionConfigItem[] {
  const saved = Array.isArray(layout?.sections) ? layout!.sections : [];
  const validKeys = new Set<HomeSectionKey>(DEFAULT_HOME_SECTIONS.map((s) => s.key));
  const seen = new Set<HomeSectionKey>();
  const merged: HomeSectionConfigItem[] = [];

  for (const item of saved) {
    if (item && validKeys.has(item.key) && !seen.has(item.key)) {
      seen.add(item.key);
      merged.push({
        key: item.key,
        enabled: item.enabled !== false,
      });
    }
  }

  for (const def of DEFAULT_HOME_SECTIONS) {
    if (!seen.has(def.key)) {
      merged.push({ ...def });
    }
  }

  return merged;
}
