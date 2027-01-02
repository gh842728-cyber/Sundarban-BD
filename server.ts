import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc, onSnapshot } from 'firebase/firestore';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DOWNLOADS_DIR = path.join(DATA_DIR, 'downloads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data & downloads directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
}

// Initial DB seed data
const initialCategories = [
  { id: 'cat-poultry', nameBn: 'মুরগি ও হাঁস', nameEn: 'Poultry & Ducks', icon: 'Bird' },
  { id: 'cat-fish', nameBn: 'মাছ ও সামুদ্রিক পণ্য', nameEn: 'Fresh Fish & Seafood', icon: 'Fish' },
  { id: 'cat-meat', nameBn: 'গরু ও খাসির মাংস', nameEn: 'Meat & Mutton', icon: 'Beef' },
  { id: 'cat-veg', nameBn: 'শাকসবজি ও ফলমূল', nameEn: 'Vegetables & Fruits', icon: 'Carrot' },
  { id: 'cat-grocery', nameBn: 'চাল, ডাল ও গ্রোসারি', nameEn: 'Rice, Lentils & Groceries', icon: 'ShoppingBag' },
  { id: 'cat-honey', nameBn: 'তেল, মসলা ও খাঁটি মধু', nameEn: 'Oil, Spices & Honey', icon: 'Droplets' },
  { id: 'cat-fashion', nameBn: 'পোশাক ও ফ্যাশন', nameEn: 'Clothing & Fashion', icon: 'Shirt' },
  { id: 'cat-electronics', nameBn: 'ইলেকট্রনিক্স ও গ্যাজেট', nameEn: 'Electronics & Gadgets', icon: 'Smartphone' },
  { id: 'cat-home', nameBn: 'ঘর ও রান্নাঘর', nameEn: 'Home & Kitchen', icon: 'Home' },
  { id: 'cat-other', nameBn: 'অন্যান্য পণ্য', nameEn: 'Other Essentials', icon: 'Box' },
];

const initialFAQ = [
  {
    id: 'faq-1',
    question: 'আপনাদের ডেলিভারি এলাকা কোনটি?',
    answer:
      'বর্তমানে আমাদের ডেলিভারি সেবা শুধুমাত্র খুলনা জেলার পাইকগাছা উপজেলার সকল ইউনিয়ন ও গ্রামে কার্যকর রয়েছে। পাইকগাছার বাইরে আপাতত অর্ডার গ্রহণ করা হচ্ছে না। ভবিষ্যতে খুলনা ও সারা বাংলাদেশে সম্প্রসারিত হবে।',
    category: 'Delivery',
    priority: 1,
  },
  {
    id: 'faq-2',
    question: 'অর্ডার কীভাবে করতে হয়?',
    answer:
      'যে পণ্যটি নিতে চান, তার নিচে "অর্ডার করুন" বা "Add to Cart" চাপুন। এরপর আপনার নাম, মোবাইল নম্বর, পাইকগাছার ইউনিয়ন ও গ্রাম লিখে "Submit Order" চাপলেই অর্ডার কনফার্মেশনের জন্য জমা হবে।',
    category: 'Ordering',
    priority: 2,
  },
  {
    id: 'faq-3',
    question: 'ডেলিভারি চার্জ কত?',
    answer:
      'পাইকগাছা উপজেলার অভ্যন্তরে ডেলিভারি চার্জ: ৭নং গদাইপুর ইউনিয়ন ২০ টাকা, পাইকগাছা পৌরসভা ও ২নং কপিলমুনি ইউনিয়ন ৪০ টাকা। অন্যান্য ইউনিয়ন (রাড়ুলী, লস্কর, হরিঢালী, লতা, দেলুটি, সোলাদানা, গড়ইখালী, চাঁদখালী) দূরত্ব ও যাতায়াত খরচ অনুযায়ী আলোচনা সাপেক্ষে নির্ধারিত হবে। ১৫০০ টাকার বেশি কেনাকাটায় সম্পূর্ণ ফ্রি ডেলিভারি!',
    category: 'Delivery',
    priority: 3,
  },
  {
    id: 'faq-4',
    question: 'পেমেন্ট কীভাবে করব?',
    answer:
      'ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে টাকা দেওয়া), বিকাশ (bKash) ও নগদ (Nagad) এর মাধ্যমে নিরাপদ পেমেন্ট করতে পারবেন।',
    category: 'Payment',
    priority: 4,
  },
  {
    id: 'faq-5',
    question: 'দেশি বা ব্রয়লার মুরগি কি পাওয়া যাবে?',
    answer:
      'হ্যাঁ, দেশি মুরগি, সোনালি মুরগি, ব্রয়লার ও হাঁস আমাদের প্ল্যাটফর্মে যুক্ত করা হয়। ওয়েবসাইট হোমপেজে বর্তমান লাইভ স্টক ও মূল্য দেখে সরাসরি অর্ডার করতে পারবেন।',
    category: 'Products',
    priority: 5,
  },
];

const initialSettings = {
  brandName: 'SUNDARBAN BD',
  tagline: 'বাংলাদেশের অনলাইন মার্কেটপ্লেস',
  logoUrl: '/logo.png',
  officialPhone: '01932-813616',
  secondaryPhone: '01913178633',
  whatsappNumber: '01932-813616',
  facebookPageUrl: 'https://www.facebook.com/share/19mYRDoEWH/',
  facebookPageName: 'SUNDARBAN BD Official',
  deliveryZone: 'paikgacha',
  deliveryCharges: {
    paikgacha: 50,
    paikgachaNear: 20,
    paikgachaMedium: 50,
    paikgachaRemote: 0,
    khulna: 70,
    bangladesh: 120,
    freeDeliveryMin: 1500,
    freeDeliveryEnabled: true,
  },
  paymentMethods: {
    cod: true,
    bkash: true,
    nagad: true,
    bkashNumber: '01932-813616',
    nagadNumber: '01932-813616',
  },
  welcomeNoticeEnabled: true,
  welcomeNoticeText:
    'আসসালামু আলাইকুম! ❤️\nআপনাকে SUNDARBAN BD-তে স্বাগতম।\n\nআমাদের ডেলিভারি সেবা বর্তমানে শুধুমাত্র পাইকগাছা উপজেলার মধ্যে সীমাবদ্ধ। দুঃখিত, পাইকগাছা উপজেলার বাইরে আপাতত কোনো অর্ডার গ্রহণ করা হচ্ছে না।\n\nআপনার অর্ডারটি জমা দেওয়ার পর আমাদের Admin যাচাই করে নিশ্চিত করবেন। এরপর খুব দ্রুত আমাদের প্রতিনিধি আপনার সঙ্গে যোগাযোগ করবেন।\n\nআপনাকে অসংখ্য ধন্যবাদ।\nSUNDARBAN BD — আপনার এলাকার অনলাইন শপিং ঠিকানা।',
  multiVendorEnabled: false,
  currencySymbol: '৳',
  coupons: [
    { id: 'cpn-1', code: 'SUNDARBAN10', discountType: 'percentage', discountValue: 10, minOrder: 500, active: true },
    { id: 'cpn-2', code: 'PAIKGACHA50', discountType: 'fixed', discountValue: 50, minOrder: 1000, active: true },
  ],
  smsSettings: {
    enabled: true,
    senderId: 'SUNDARBANBD',
    orderConfirmationTemplate: 'প্রিয় গ্রাহক, SUNDARBAN BD-তে আপনার অর্ডারটি সফলভাবে জমা হয়েছে। অর্ডার আইডি: {orderId}। ধন্যবাদ!',
  },
  shopDetails: {
    email: 'contact@sundarbanbd.com',
    address: 'মেইন রোড, পাইকগাছা বাজার, পাইকগাছা, খুলনা',
    openingHours: 'সকাল ৮:০০ টা – রাত ১০:০০ টা (প্রতিদিন)',
  },
  adminPassword: 'tahatohamunniS123',
  flashSale: {
    enabled: true,
    title: '🔥 ধামাকা ফ্ল্যাশ সেল!',
    subtitle: 'পাইকগাছা উপজেলার সেরা অফার — সীমিত সময়ের সুযোগ',
    discountText: 'সর্বোচ্চ ২০% পর্যন্ত বিশেষ ছাড়!',
    endTime: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    targetCategory: 'মুরগি ও হাঁস',
  },
  offerBannerEnabled: true,
  customDomainUrl: 'https://tinyurl.com/Sundarbanbd',
  seoSettings: {
    title: 'SUNDARBAN BD | Sundarban BD Online Marketplace | সুন্দরবন বিডি',
    description:
      'সুন্দরবন বিডি (SUNDARBAN BD) – Sundarban BD Online Marketplace। পাইকগাছা ও খুলনায় দেশি মুরগি, তাজা মাছ, খাঁটি মধু, বেকারি ও গ্রোসারি অর্ডার করুন।',
    keywords:
      'SUNDARBAN BD, Sundarban BD Online Marketplace, সুন্দরবন বিডি, সুন্দরবন বিডি পাইকগাছা, পাইকগাছা অনলাইন শপিং, খুলনা অনলাইন মার্কেট, দেশি মুরগি, তাজা মাছ, খাঁটি মধু',
    googleVerificationCode: '',
    googleHtmlFileName: '',
    googleHtmlFileContent: '',
    indexable: true,
  },
  shortcutDownload: {
    enabled: false,
    buttonLabel: 'ডাউনলোড করুন',
    fileName: '',
    mimeType: '',
    fileSize: 0,
    storageType: 'server' as const,
    downloadUrl: '',
    storedFileName: '',
    updatedAt: '',
    downloadCount: 0,
  },
  pcDownload: {
    enabled: false,
    buttonLabel: 'PC অ্যাপ ডাউনলোড',
    fileName: '',
    mimeType: '',
    fileSize: 0,
    storageType: 'server' as const,
    downloadUrl: '',
    storedFileName: '',
    updatedAt: '',
    downloadCount: 0,
  },
  servicesSection: {
    enabled: true,
    sectionTitle: 'আমাদের বিশেষ সার্ভিসসমূহ',
    sectionSubtitle: 'প্রয়োজনীয় সার্ভিস সম্পর্কে জানতে বা অর্ডার করতে সরাসরি হোয়াটসঅ্যাপ, কল অথবা ফেসবুকে যোগাযোগ করুন।',
  },
  riderEnabled: true,
  riderPassword: '',
  riderPasswordUpdatedAt: '',
  riderAccounts: [] as Array<{
    id: string;
    name: string;
    phone?: string;
    passwordHash: string;
    active: boolean;
    createdAt: string;
    passwordUpdatedAt?: string;
    sessionsInvalidatedBefore?: number;
  }>,
  requireCustomerLogin: true,
  festivalGreeting: {
    enabled: true,
    occasion: 'thanks',
    buttonLabel: 'শুভেচ্ছা',
    title: 'শুভেচ্ছা ও ভালোবাসা!',
    message:
      'SUNDARBAN BD পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে জানাই আন্তরিক শুভেচ্ছা ও ভালোবাসা। প্রতিটি উৎসবে আমাদের পাশে থাকার জন্য অসংখ্য ধন্যবাদ!',
    senderName: 'SUNDARBAN BD পরিবার',
    stickers: ['sparkle_heart', 'gift_box', 'flower_garland'],
    customImageUrl: '',
    theme: 'emerald',
    autoOpenOnce: false,
    showConfetti: true,
    greetingId: 'default-welcome',
    updatedAt: '',
  },
};

interface LuckyCouponServerRecord {
  id: string;
  title: string;
  subtitle?: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrder: number;
  active: boolean;
  isClaimed: boolean;
  claimedByName?: string;
  claimedByPhone?: string;
  claimedAt?: string;
  claimToken?: string;
  isRedeemed?: boolean;
  redeemedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseSchema {
  products: any[];
  categories: any[];
  orders: any[];
  messages: any[];
  faqList: any[];
  settings: typeof initialSettings;
  sellers: any[];
  adminSessions: Record<string, number>;
  riderSessions: Record<string, { createdAt: number; name?: string; riderId?: string }>;
  orderSequence: number;
  reviews: any[];
  loginHistory: any[];
  productCosts: Record<string, number>;
  orderCosts: Record<string, { totalCost: number; itemCosts: Record<string, number> }>;
  luckyCoupon: LuckyCouponServerRecord | null;
  offerBanners: any[];
  offers: any[];
  services: any[];
  adminNotifications: any[];
}

const initialLuckyCoupon: LuckyCouponServerRecord = {
  id: 'lucky-round-1',
  title: '🎁 আজকের ভাগ্য কুপন — শুধু ১ জন বিজয়ী!',
  subtitle: 'আঙুল দিয়ে ঘষে দেখুন! সবার আগে যিনি ঘষবেন একমাত্র তিনিই কুপনটি পাবেন।',
  code: 'BHAGGO50',
  discountType: 'fixed',
  discountValue: 50,
  minOrder: 300,
  active: true,
  isClaimed: false,
  claimedByName: '',
  claimedByPhone: '',
  claimedAt: '',
  claimToken: '',
  isRedeemed: false,
  redeemedOrderId: '',
  createdAt: '2026-11-12T00:00:00.000Z',
  updatedAt: '2026-11-12T00:00:00.000Z',
};

function stripLuckySecretFields(lucky: LuckyCouponServerRecord | null | undefined) {
  if (!lucky || typeof lucky !== 'object') return null;
  const { code: _code, claimToken: _token, claimedByPhone: _phone, ...publicLucky } = lucky;
  return publicLucky;
}

function stripCostFields(product: any) {
  if (!product || typeof product !== 'object') return product;
  const { purchasePrice: _p, costPrice: _c, ...publicProduct } = product;
  return publicProduct;
}

const initialProducts = [
  {
    id: 'prod-broiler-1',
    nameBn: 'ব্রয়লার মুরগি (জ্যান্ত)',
    nameEn: 'Fresh Broiler Chicken (Live)',
    category: 'মুরগি ও হাঁস',
    regularPrice: 230,
    salePrice: 190,
    discountPercent: 17,
    unit: 'KG',
    stockQuantity: 50,
    description: 'তাজা ও সুস্থ জ্যান্ত ব্রয়লার মুরগি।\n• পূর্বের মূল্য: ২৩০ টাকা কেজি\n• বর্তমান বিশেষ ছাড় মূল্য: মাত্র ১৯০ টাকা প্রতি কেজি (৪০ টাকা সাশ্রয়!)\n• সরাসরি খামার থেকে সংগৃহীত শতভাগ সুস্থ ও তাজা ব্রয়লার।\n• অর্ডার অনুযায়ী নিখুঁত লাইভ ওজনে সরবরাহ করা হয়।\n• পাইকগাছা উপজেলার সকল ইউনিয়নে দ্রুততম হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি সুবিধা।',
    images: ['/images/broiler-chicken.jpg', '/assets/aistudio/IMG_0e8e9364-cac3-4305-9b16-d53c6686c786_e0971ab7.jpg'],
    status: 'published',
    isAvailable: true,
    shopName: 'SUNDARBAN পোল্ট্রি',
    createdAt: '2026-11-06T12:00:00.000Z',
    updatedAt: '2026-11-06T12:00:00.000Z',
  },
  {
    id: 'prod-biscuit-1',
    nameBn: 'বাড়ি বানানো সাদা রঙের বিস্কুট',
    nameEn: 'Homemade White Crispy Biscuits',
    category: 'চাল, ডাল ও গ্রোসারি',
    regularPrice: 280,
    salePrice: 250,
    discountPercent: 11,
    unit: 'KG',
    stockQuantity: 40,
    description: 'ঘরোয়া পরিবেশে সম্পূর্ণ স্বাস্থ্যসম্মত উপায়ে প্রস্তুতকৃত নরম ও মুচমুচে সাদা রঙের খাঁটি বিস্কুট।\n• খুচরা বিক্রয় মূল্য: ২৫০ টাকা প্রতি কেজি।\n• 🌟 বিশেষ পাইকারি ধামাকা অফার: ১০ কেজি বা তার বেশি নিলে প্রতি কেজি মাত্র ২০০ টাকা!\n• উপাদান: সেরা মানের ময়দা, চিনি, খাঁটি উপাদান ও স্বাস্থ্যকর প্রাকৃতিক ফ্লেভার।\n• বিকালের চা বা অতিথি আপ্যায়নে এবং পরিবারের সবার জন্য একদম খাঁটি ও সুস্বাদু।\n• পাইকগাছা উপজেলার সকল গ্রামে দ্রুত হোম ডেলিভারি।',
    images: ['/images/white-biscuits.png', '/assets/aistudio/file_0000000038188211b5288d1edcbcebd5_daaa2268.png'],
    status: 'published',
    isAvailable: true,
    shopName: 'SUNDARBAN হোমমেড ফুড',
    createdAt: '2026-11-06T12:00:00.000Z',
    updatedAt: '2026-11-06T12:00:00.000Z',
  },
  {
    id: 'prod-1794042694838-l4y01',
    nameBn: 'দুই রকম নারকেলের নাড়ু',
    nameEn: 'Two types of coconut shells',
    category: 'চাল, ডাল ও গ্রোসারি',
    regularPrice: 200,
    salePrice: 130,
    discountPercent: 35,
    unit: 'Packet',
    stockQuantity: 30,
    description: '🍡 সুস্বাদু দুই রকমের নাড়ু\n\nদুই রকমের মজাদার নাড়ু পাওয়া যাচ্ছে। তাজা উপকরণে তৈরি, সুস্বাদু ও মুখরোচক। এছাড়াও আরও বিভিন্ন ধরনের নাড়ু পাওয়া যাবে। প্রতি প্যাকেটে ৫০০ গ্রাম করে থাকে।',
    images: ['/images/coconut-naru.jpg'],
    status: 'published',
    isAvailable: true,
    shopName: 'SUNDARBAN BD',
    createdAt: '2026-11-07T09:11:34.953Z',
    updatedAt: '2026-11-07T09:11:34.958Z',
  },
];


const initialReviews = [
  {
    id: 'rev-1',
    productId: 'prod-broiler-1',
    productNameBn: 'ব্রয়লার মুরগি (জ্যান্ত)',
    customerName: 'মো: রফিকুল ইসলাম',
    customerPhone: '01712***123',
    rating: 5,
    comment: 'মুরগি একদম তাজা ও সুস্থ পেয়েছি। পাইকগাছা বাজারে গিয়ে আনার ঝামেলা ছাড়াই বাড়িতে বসে সঠিক ওজনে পেলাম। খুব ভালো সেবা!',
    createdAt: '2026-11-10T10:30:00.000Z',
    status: 'approved',
  },
  {
    id: 'rev-2',
    productId: 'prod-biscuit-1',
    productNameBn: 'বাড়ি বানানো সাদা রঙের বিস্কুট',
    customerName: 'তানজিলা আক্তার',
    customerPhone: '01932***554',
    rating: 5,
    comment: 'ঘরোয়া বিস্কুটগুলো সত্যিই অসাধারণ ও মুচমুচে! বাচ্চাদের বিকালের নাস্তায় খুব পছন্দ হয়েছে। ১০ কেজি অফারে নেওয়াতে অনেক সাশ্রয় হলো।',
    createdAt: '2026-11-09T16:20:00.000Z',
    status: 'approved',
  },
  {
    id: 'rev-3',
    productId: 'prod-1794042694838-l4y01',
    productNameBn: 'দুই রকম নারকেলের নাড়ু',
    customerName: 'সুব্রত কুমার',
    customerPhone: '01819***789',
    rating: 5,
    comment: 'খাঁটি নারকেল ও গুড়ের তৈরি নাড়ু, মুখে দিলেই ছোটবেলার স্বাদ মনে পড়ে যায়। ডেলিভারিও সময়মতো পেয়েছি। ধন্যবাদ সুন্দরবন বিডি!',
    createdAt: '2026-11-08T14:15:00.000Z',
    status: 'approved',
  },
];

function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj
      .filter((item) => item !== undefined)
      .map((item) => (typeof item === 'object' ? sanitizeForFirestore(item) : item)) as unknown as T;
  }
  if (typeof obj === 'object' && !(obj instanceof Date)) {
    const clean: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        clean[k] = v !== null && typeof v === 'object' ? sanitizeForFirestore(v) : v;
      }
    }
    return clean as T;
  }
  return obj;
}

function loadDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const defaultDb: DatabaseSchema = {
        products: initialProducts,
        categories: initialCategories,
        orders: [],
        messages: [],
        faqList: initialFAQ,
        settings: initialSettings,
        sellers: [],
        adminSessions: {},
        riderSessions: {},
        orderSequence: 1024,
        reviews: [],
        loginHistory: [],
        productCosts: {},
        orderCosts: {},
        luckyCoupon: initialLuckyCoupon,
        offerBanners: [],
        offers: [],
        services: [],
        adminNotifications: [],
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
      return defaultDb;
    }
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    return {
      products: Array.isArray(parsed.products) ? parsed.products.map(stripCostFields) : initialProducts,
      categories: Array.isArray(parsed.categories) ? parsed.categories : initialCategories,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      faqList: Array.isArray(parsed.faqList) ? parsed.faqList : initialFAQ,
      settings: parsed.settings ? { ...initialSettings, ...parsed.settings } : initialSettings,
      sellers: Array.isArray(parsed.sellers) ? parsed.sellers : [],
      adminSessions: parsed.adminSessions || {},
      riderSessions: parsed.riderSessions && typeof parsed.riderSessions === 'object' ? parsed.riderSessions : {},
      orderSequence: typeof parsed.orderSequence === 'number' ? parsed.orderSequence : 1024,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      loginHistory: Array.isArray(parsed.loginHistory) ? parsed.loginHistory : [],
      productCosts: parsed.productCosts && typeof parsed.productCosts === 'object' ? parsed.productCosts : {},
      orderCosts: parsed.orderCosts && typeof parsed.orderCosts === 'object' ? parsed.orderCosts : {},
      luckyCoupon: parsed.luckyCoupon === undefined ? initialLuckyCoupon : parsed.luckyCoupon,
      offerBanners: Array.isArray(parsed.offerBanners) ? parsed.offerBanners : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      services: Array.isArray(parsed.services) ? parsed.services : [],
      adminNotifications: Array.isArray(parsed.adminNotifications) ? parsed.adminNotifications : [],
    };
  } catch (err) {
    console.error('Error reading db.json, fallback to fresh structure:', err);
    return {
      products: initialProducts,
      categories: initialCategories,
      orders: [],
      messages: [],
      faqList: initialFAQ,
      settings: initialSettings,
      sellers: [],
      adminSessions: {},
      riderSessions: {},
      orderSequence: 1024,
      reviews: [],
      loginHistory: [],
      productCosts: {},
      orderCosts: {},
      luckyCoupon: initialLuckyCoupon,
      offerBanners: [],
      offers: [],
      services: [],
      adminNotifications: [],
    };
  }
}

let saveQueue: Promise<void> = Promise.resolve();
let lastSavedSerialized = '';

function saveDatabase(database: DatabaseSchema, force = false) {
  let serialized = '';
  try {
    serialized = JSON.stringify(database);
  } catch (err) {
    console.error('Failed to serialize db:', err);
    return;
  }
  if (!force && serialized === lastSavedSerialized) {
    return;
  }
  lastSavedSerialized = serialized;
  const tempFile = `${DB_FILE}.tmp`;
  saveQueue = saveQueue
    .then(async () => {
      await fs.promises.writeFile(tempFile, serialized, 'utf-8');
      await fs.promises.rename(tempFile, DB_FILE);
    })
    .catch((err) => {
      console.error('Failed to save db.json:', err);
    });
}

// In-memory synced state loaded once and written atomically in background queue
let db = loadDatabase();
try {
  lastSavedSerialized = JSON.stringify(db);
} catch {}

// Connect to Cloud Firestore for cross-container & cross-device real-time sync
let firestoreDb: any = null;
try {
  const firebaseConfigPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(firebaseConfigPath)) {
    const config = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
    const firebaseApp = getApps().length === 0 ? initializeApp(config) : getApp();
    firestoreDb = getFirestore(firebaseApp, config.firestoreDatabaseId || '(default)');
    console.log('[Server] Successfully connected to Cloud Firestore');
  }
} catch (e) {
  console.warn('[Server] Firestore init note:', e);
}

let inFlightSyncPromise: Promise<void> | null = null;
let hasMirroredInitialSessions = false;
let mutationEpoch = 0;
let localSyncNonce = '';
let lastSyncMetaCheckAt = 0;
let lastFullSyncAt = 0;

const sseClients = new Set<Response>();

function broadcastLiveEvent(reason: string) {
  if (sseClients.size === 0) return;
  try {
    const payload = JSON.stringify({ ...getSyncSignatures(), reason });
    const msg = `event: sync\ndata: ${payload}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(msg);
      } catch {
        sseClients.delete(client);
      }
    }
  } catch {}
}

async function bumpSyncMeta(reason: string): Promise<void> {
  mutationEpoch += 1;
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  localSyncNonce = nonce;
  lastSyncMetaCheckAt = Date.now();
  lastFullSyncAt = Date.now();
  broadcastLiveEvent(reason);
  if (firestoreDb) {
    try {
      await Promise.race([
        setDoc(
          doc(firestoreDb, 'settings', 'sync_meta'),
          { nonce, updatedAt: new Date().toISOString(), reason },
          { merge: true }
        ).catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {}
  }
}

let firestoreQuotaBackoffUntil = 0;
function isFirestoreQuotaError(err: unknown): boolean {
  const code = String((err as any)?.code || '').toLowerCase();
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return code === 'resource-exhausted' || msg.includes('quota limit exceeded') || msg.includes('quota exceeded');
}
function tripFirestoreQuotaBackoff(source: string, err: unknown) {
  const now = Date.now();
  const wasActive = now < firestoreQuotaBackoffUntil;
  firestoreQuotaBackoffUntil = now + 15 * 60 * 1000;
  if (!wasActive) {
    console.warn(`[Server] Firestore quota limit hit in ${source}; pausing background reads for 15m and serving live memory/local cache.`);
  } else if (!isFirestoreQuotaError(err)) {
    console.warn(`[Server] ${source} note:`, err);
  }
}

async function syncWithFirestore(): Promise<void> {
  if (!firestoreDb) return;
  if (Date.now() < firestoreQuotaBackoffUntil) return;
  if (inFlightSyncPromise) {
    await inFlightSyncPromise;
    return;
  }
  inFlightSyncPromise = (async () => {
    const startEpoch = mutationEpoch;
    try {
      // 1. Run independent Cloud Firestore collection & settings reads in PARALLEL
      const [
        settingsRes,
        syncMetaRes,
        productsRes,
        ordersRes,
        reviewsRes,
        categoriesRes,
        faqRes,
        messagesRes,
        sellersRes,
        luckyPubRes,
        luckySecRes,
        bannersRes,
        offersRes,
        notificationsRes,
      ] = await Promise.allSettled([
        getDoc(doc(firestoreDb, 'settings', 'general')),
        getDoc(doc(firestoreDb, 'settings', 'sync_meta')),
        getDocs(collection(firestoreDb, 'products')),
        getDocs(collection(firestoreDb, 'orders')),
        getDocs(collection(firestoreDb, 'reviews')),
        getDocs(collection(firestoreDb, 'categories')),
        getDocs(collection(firestoreDb, 'faq')),
        getDocs(collection(firestoreDb, 'messages')),
        getDocs(collection(firestoreDb, 'sellers')),
        getDoc(doc(firestoreDb, 'lucky_coupons', 'current')),
        getDoc(doc(firestoreDb, 'admin_lucky_secrets', 'current')),
        getDocs(collection(firestoreDb, 'offer_banners')),
        getDocs(collection(firestoreDb, 'offers')),
        getDocs(collection(firestoreDb, 'admin_notifications')),
      ]);

      const settledResults = [
        settingsRes,
        syncMetaRes,
        productsRes,
        ordersRes,
        reviewsRes,
        categoriesRes,
        faqRes,
        messagesRes,
        sellersRes,
        luckyPubRes,
        luckySecRes,
        bannersRes,
        offersRes,
        notificationsRes,
      ];
      const quotaFailure = settledResults.find(
        (r): r is PromiseRejectedResult => r.status === 'rejected' && isFirestoreQuotaError(r.reason)
      );
      if (quotaFailure) {
        tripFirestoreQuotaBackoff('syncWithFirestore', quotaFailure.reason);
      }

      // If a write mutation happened while Firestore reads were in-flight, abort overwriting in-memory state with older snapshot
      if (mutationEpoch !== startEpoch) {
        return;
      }
      if (syncMetaRes.status === 'fulfilled' && syncMetaRes.value.exists()) {
        const metaNonce = syncMetaRes.value.data()?.nonce;
        if (typeof metaNonce === 'string' && metaNonce) {
          localSyncNonce = metaNonce;
        }
      }
      lastFullSyncAt = Date.now();
      lastSyncMetaCheckAt = Date.now();

      let productsSeeded = false;
      let categoriesSeeded = false;
      let faqSeeded = false;
      let luckySeeded = false;
      let offerBannersSeeded = false;
      let offersSeeded = false;

      if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
        const remoteSettings = settingsRes.value.data();
        if (remoteSettings) {
          productsSeeded = Boolean(remoteSettings.productsSeeded);
          categoriesSeeded = Boolean(remoteSettings.categoriesSeeded);
          faqSeeded = Boolean(remoteSettings.faqSeeded);
          luckySeeded = Boolean(remoteSettings.luckySeeded);
          offerBannersSeeded = Boolean(remoteSettings.offerBannersSeeded);
          offersSeeded = Boolean(remoteSettings.offersSeeded);
          db.settings = { ...db.settings, ...remoteSettings };
        }
      }

    // 2. Products + private admin_product_costs in parallel
    if (productsRes.status === 'fulfilled') {
      const remoteProds: any[] = [];
      productsRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.nameBn) remoteProds.push(stripCostFields({ ...data, id: d.id }));
      });
      if (remoteProds.length > 0) {
        remoteProds.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        db.products = remoteProds;
        if (!productsSeeded) {
          setDoc(doc(firestoreDb, 'settings', 'general'), { productsSeeded: true }, { merge: true }).catch(() => {});
        }
      } else if (productsSeeded) {
        db.products = [];
      }

      if (db.products.length > 0) {
        await Promise.allSettled(
          db.products.map(async (prod) => {
            const costSnap = await getDoc(doc(firestoreDb, 'admin_product_costs', String(prod.id)));
            if (costSnap.exists()) {
              const costData = costSnap.data();
              if (typeof costData?.purchasePrice === 'number') {
                db.productCosts[String(prod.id)] = costData.purchasePrice;
              }
            }
          })
        );
      }
    }

    // 3. Orders + private admin_order_costs in parallel
    if (ordersRes.status === 'fulfilled') {
      const remoteOrders: any[] = [];
      ordersRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && (data.customerName || data.id)) remoteOrders.push({ ...data, id: data.id || `#${d.id}` });
      });
      remoteOrders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.orders = remoteOrders;

      if (db.orders.length > 0) {
        await Promise.allSettled(
          db.orders.map(async (ord) => {
            const cleanOrderId = String(ord.id || '').replace(/^#/, '');
            if (!cleanOrderId) return;
            const costSnap = await getDoc(doc(firestoreDb, 'admin_order_costs', cleanOrderId));
            if (costSnap.exists()) {
              const cData = costSnap.data();
              if (typeof cData?.totalCost === 'number') {
                db.orderCosts[cleanOrderId] = {
                  totalCost: cData.totalCost,
                  itemCosts: cData.itemCosts || {},
                };
              }
            }
          })
        );
      }
    }

    // 4. Reviews
    if (reviewsRes.status === 'fulfilled') {
      const remoteRev: any[] = [];
      reviewsRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.customerName) remoteRev.push({ ...data, id: d.id });
      });
      remoteRev.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.reviews = remoteRev;
    }

    // 5. Categories
    if (categoriesRes.status === 'fulfilled') {
      const remoteCats: any[] = [];
      categoriesRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.nameBn) remoteCats.push({ ...data, id: d.id });
      });
      if (remoteCats.length > 0) {
        db.categories = remoteCats;
        if (!categoriesSeeded) {
          setDoc(doc(firestoreDb, 'settings', 'general'), { categoriesSeeded: true }, { merge: true }).catch(() => {});
        }
      } else if (categoriesSeeded) {
        db.categories = [];
      } else if (db.categories.length > 0) {
        await Promise.allSettled(
          db.categories.map((cat) =>
            setDoc(doc(firestoreDb, 'categories', cat.id), sanitizeForFirestore(cat))
          )
        );
        setDoc(doc(firestoreDb, 'settings', 'general'), { categoriesSeeded: true }, { merge: true }).catch(() => {});
      }
    }

    // 6. FAQ
    if (faqRes.status === 'fulfilled') {
      const remoteFaq: any[] = [];
      faqRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.question) remoteFaq.push({ ...data, id: d.id });
      });
      if (remoteFaq.length > 0) {
        db.faqList = remoteFaq;
        if (!faqSeeded) {
          setDoc(doc(firestoreDb, 'settings', 'general'), { faqSeeded: true }, { merge: true }).catch(() => {});
        }
      } else if (faqSeeded) {
        db.faqList = [];
      } else if (db.faqList.length > 0) {
        await Promise.allSettled(
          db.faqList.map((f) => setDoc(doc(firestoreDb, 'faq', f.id), sanitizeForFirestore(f)))
        );
        setDoc(doc(firestoreDb, 'settings', 'general'), { faqSeeded: true }, { merge: true }).catch(() => {});
      }
    }

    // 7. Messages
    if (messagesRes.status === 'fulfilled') {
      const remoteMsgs: any[] = [];
      messagesRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.text) remoteMsgs.push({ ...data, id: d.id });
      });
      remoteMsgs.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
      db.messages = remoteMsgs;
    }

    // 8. Sellers
    if (sellersRes.status === 'fulfilled' && !sellersRes.value.empty) {
      const remoteSellers: any[] = [];
      sellersRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.shopName) remoteSellers.push({ ...data, id: d.id });
      });
      db.sellers = remoteSellers;
    }

    // 9. Lucky Coupon
    if (luckyPubRes.status === 'fulfilled') {
      const luckyPublicSnap = luckyPubRes.value;
      const luckySecretSnap = luckySecRes.status === 'fulfilled' ? luckySecRes.value : null;
      if (luckyPublicSnap.exists()) {
        const pub = luckyPublicSnap.data() || {};
        const sec = luckySecretSnap && luckySecretSnap.exists() ? (luckySecretSnap.data() || {}) : {};
        db.luckyCoupon = {
          ...(db.luckyCoupon || initialLuckyCoupon),
          ...pub,
          ...(sec.code ? { code: sec.code } : {}),
          ...(sec.claimToken !== undefined ? { claimToken: sec.claimToken } : {}),
          ...(sec.claimedByPhone !== undefined ? { claimedByPhone: sec.claimedByPhone } : {}),
        };
      } else if (luckySeeded) {
        db.luckyCoupon = null;
      } else if (db.luckyCoupon) {
        await Promise.allSettled([
          setDoc(
            doc(firestoreDb, 'lucky_coupons', 'current'),
            sanitizeForFirestore(stripLuckySecretFields(db.luckyCoupon))
          ),
          setDoc(
            doc(firestoreDb, 'admin_lucky_secrets', 'current'),
            sanitizeForFirestore({
              id: db.luckyCoupon.id,
              code: db.luckyCoupon.code,
              claimToken: db.luckyCoupon.claimToken || '',
              claimedByPhone: db.luckyCoupon.claimedByPhone || '',
            })
          ),
          setDoc(doc(firestoreDb, 'settings', 'general'), { luckySeeded: true }, { merge: true }),
        ]);
      }
    }

    // 9b. Offer Banners
    if (bannersRes.status === 'fulfilled') {
      const remoteBanners: any[] = [];
      bannersRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.imageUrl) remoteBanners.push({ ...data, id: d.id });
      });
      if (remoteBanners.length > 0 || offerBannersSeeded) {
        remoteBanners.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
        db.offerBanners = remoteBanners;
      }
    }

    // 9c. Offers
    if (offersRes.status === 'fulfilled') {
      const remoteOffers: any[] = [];
      offersRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.title) remoteOffers.push({ ...data, id: d.id });
      });
      if (remoteOffers.length > 0 || offersSeeded) {
        remoteOffers.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
        db.offers = remoteOffers;
      }
    }

    // 9d. Admin Notifications
    if (notificationsRes.status === 'fulfilled') {
      const remoteNotifs: any[] = [];
      notificationsRes.value.forEach((d: any) => {
        const data = d.data();
        if (data && data.title) remoteNotifs.push({ ...data, id: d.id });
      });
      remoteNotifs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.adminNotifications = remoteNotifs.slice(0, 150);
    }

    // 9e. Dynamic Services stored inside settings/svc_registry + settings/svc_<id> (zero rules change, scales cleanly)
    try {
      const regSnap = await getDoc(doc(firestoreDb, 'settings', 'svc_registry'));
      if (regSnap.exists()) {
        const ids = Array.isArray(regSnap.data()?.ids)
          ? (regSnap.data()?.ids as unknown[]).map((x) => String(x || '').trim()).filter(Boolean)
          : [];
        if (ids.length > 0) {
          const svcSnaps = await Promise.allSettled(
            ids.slice(0, 60).map((sid) => getDoc(doc(firestoreDb, 'settings', `svc_${sid}`)))
          );
          const loadedServices: any[] = [];
          svcSnaps.forEach((r, idx) => {
            if (r.status === 'fulfilled' && r.value.exists()) {
              const sData = r.value.data();
              if (sData && !sData.deleted && sData.title) {
                loadedServices.push({ ...sData, id: ids[idx] });
              }
            }
          });
          loadedServices.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          db.services = loadedServices;
        } else {
          db.services = [];
        }
      }
    } catch {}

      // 10. Mirror local admin session tokens ONLY ONCE at server startup (login route writes new tokens directly)
      if (!hasMirroredInitialSessions) {
        hasMirroredInitialSessions = true;
        const entries = Object.entries(db.adminSessions || {});
        if (entries.length > 0) {
          await Promise.allSettled(
            entries
              .filter(([tok, createdAtMs]) => Boolean(tok) && typeof createdAtMs === 'number')
              .map(([tok, createdAtMs]) =>
                setDoc(
                  doc(firestoreDb, 'admin_sessions', tok),
                  { token: tok, role: 'super_admin', createdAt: createdAtMs, expiresAt: createdAtMs + 7 * 24 * 3600 * 1000 },
                  { merge: true }
                )
              )
          );
        }
      }

      // Only persists to disk if data actually changed
      saveDatabase(db);
    } catch (err) {
      console.warn('[Server] syncWithFirestore note:', err);
    } finally {
      inFlightSyncPromise = null;
    }
  })();
  await inFlightSyncPromise;
}

let serverListenersStarted = false;
function startFirestoreRealtimeListeners() {
  if (!firestoreDb || serverListenersStarted) return;
  serverListenersStarted = true;

  const handleServerSnapshotError = (label: string, e: any) => {
    if (isFirestoreQuotaError(e)) {
      tripFirestoreQuotaBackoff(`${label} onSnapshot`, e);
    } else {
      console.warn(`[Server] ${label} onSnapshot note:`, e?.message);
    }
  };

  try {
    onSnapshot(doc(firestoreDb, 'settings', 'general'), (snap: any) => {
      if (snap.exists()) {
        const remoteSettings = snap.data();
        if (remoteSettings) {
          db.settings = { ...db.settings, ...remoteSettings };
          lastFullSyncAt = Date.now();
          saveDatabase(db);
          broadcastLiveEvent('settings');
        }
      }
    }, (e: any) => handleServerSnapshotError('settings', e));

    onSnapshot(collection(firestoreDb, 'products'), (snapshot: any) => {
      const remoteProds: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.nameBn) remoteProds.push(stripCostFields({ ...data, id: d.id }));
      });
      if (remoteProds.length > 0 || (db.settings as any)?.productsSeeded) {
        remoteProds.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        db.products = remoteProds;
        lastFullSyncAt = Date.now();
        saveDatabase(db);
        broadcastLiveEvent('products');
      }
    }, (e: any) => handleServerSnapshotError('products', e));

    onSnapshot(collection(firestoreDb, 'orders'), (snapshot: any) => {
      const remoteOrders: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && (data.customerName || data.id)) {
          remoteOrders.push({ ...data, id: data.id || `#${d.id}` });
        }
      });
      remoteOrders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.orders = remoteOrders;
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('orders');
    }, (e: any) => handleServerSnapshotError('orders', e));

    onSnapshot(collection(firestoreDb, 'categories'), (snapshot: any) => {
      const remoteCats: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.nameBn) remoteCats.push({ ...data, id: d.id });
      });
      if (remoteCats.length > 0 || (db.settings as any)?.categoriesSeeded) {
        db.categories = remoteCats;
        lastFullSyncAt = Date.now();
        saveDatabase(db);
        broadcastLiveEvent('categories');
      }
    }, (e: any) => handleServerSnapshotError('categories', e));

    onSnapshot(collection(firestoreDb, 'faq'), (snapshot: any) => {
      const remoteFaq: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.question) remoteFaq.push({ ...data, id: d.id });
      });
      if (remoteFaq.length > 0 || (db.settings as any)?.faqSeeded) {
        db.faqList = remoteFaq;
        lastFullSyncAt = Date.now();
        saveDatabase(db);
        broadcastLiveEvent('faq');
      }
    }, (e: any) => handleServerSnapshotError('faq', e));

    onSnapshot(collection(firestoreDb, 'messages'), (snapshot: any) => {
      const remoteMsgs: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.text) remoteMsgs.push({ ...data, id: d.id });
      });
      remoteMsgs.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
      db.messages = remoteMsgs;
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('messages');
    }, (e: any) => handleServerSnapshotError('messages', e));

    onSnapshot(collection(firestoreDb, 'reviews'), (snapshot: any) => {
      const remoteRevs: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.customerName) remoteRevs.push({ ...data, id: d.id });
      });
      remoteRevs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.reviews = remoteRevs;
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('reviews');
    }, (e: any) => handleServerSnapshotError('reviews', e));

    onSnapshot(doc(firestoreDb, 'lucky_coupons', 'current'), (snap: any) => {
      if (snap.exists()) {
        const pub = snap.data() || {};
        db.luckyCoupon = {
          ...(db.luckyCoupon || initialLuckyCoupon),
          ...pub,
        };
        lastFullSyncAt = Date.now();
        saveDatabase(db);
        broadcastLiveEvent('lucky_coupon');
      } else if ((db.settings as any)?.luckySeeded) {
        db.luckyCoupon = null;
        lastFullSyncAt = Date.now();
        saveDatabase(db);
        broadcastLiveEvent('lucky_coupon');
      }
    }, (e: any) => handleServerSnapshotError('lucky_coupons', e));

    onSnapshot(collection(firestoreDb, 'offer_banners'), (snapshot: any) => {
      const remoteBanners: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.imageUrl) remoteBanners.push({ ...data, id: d.id });
      });
      remoteBanners.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
      db.offerBanners = remoteBanners;
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('offer_banners');
    }, (e: any) => handleServerSnapshotError('offer_banners', e));

    onSnapshot(collection(firestoreDb, 'offers'), (snapshot: any) => {
      const remoteOffers: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.title) remoteOffers.push({ ...data, id: d.id });
      });
      remoteOffers.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
      db.offers = remoteOffers;
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('offers');
    }, (e: any) => handleServerSnapshotError('offers', e));

    onSnapshot(collection(firestoreDb, 'admin_notifications'), (snapshot: any) => {
      const remoteNotifs: any[] = [];
      snapshot.forEach((d: any) => {
        const data = d.data();
        if (data && data.title) remoteNotifs.push({ ...data, id: d.id });
      });
      remoteNotifs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      db.adminNotifications = remoteNotifs.slice(0, 150);
      lastFullSyncAt = Date.now();
      saveDatabase(db);
      broadcastLiveEvent('admin_notifications');
    }, (e: any) => handleServerSnapshotError('admin_notifications', e));
  } catch (err) {
    console.warn('[Server] startFirestoreRealtimeListeners note:', err);
  }
}

let inFlightFreshCheck: Promise<void> | null = null;
const SYNC_META_CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 min safety check (onSnapshot handles <200ms live sync)
const FULL_SYNC_STALE_INTERVAL_MS = 30 * 60 * 1000; // 30 min full-collection safety parity

async function ensureFreshFromFirestore(force = false) {
  if (!firestoreDb) return;
  const now = Date.now();
  if (now < firestoreQuotaBackoffUntil) return;
  if (!force && now - lastSyncMetaCheckAt < SYNC_META_CHECK_INTERVAL_MS) return;
  if (inFlightFreshCheck) {
    await inFlightFreshCheck;
    return;
  }
  inFlightFreshCheck = (async () => {
    lastSyncMetaCheckAt = Date.now();
    try {
      const metaSnap = await getDoc(doc(firestoreDb, 'settings', 'sync_meta'));
      const remoteNonce = metaSnap.exists() ? String(metaSnap.data()?.nonce || '') : '';
      const nonceChanged = Boolean(remoteNonce) && remoteNonce !== localSyncNonce;
      const stale = Date.now() - lastFullSyncAt > FULL_SYNC_STALE_INTERVAL_MS;
      if (force || nonceChanged || stale) {
        await syncWithFirestore();
      }
    } catch (e) {
      if (isFirestoreQuotaError(e)) {
        tripFirestoreQuotaBackoff('sync_meta check', e);
      } else {
        console.warn('[Server] sync_meta check note:', e);
      }
    } finally {
      inFlightFreshCheck = null;
    }
  })();
  await inFlightFreshCheck;
}

function buildCollectionSig(items: any[], fields: string[]): string {
  if (!Array.isArray(items) || items.length === 0) return '0';
  let latest = '';
  let hash = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    for (const f of fields) {
      const v = String(it[f] ?? '');
      if ((f === 'updatedAt' || f === 'createdAt' || f === 'timestamp') && v > latest) {
        latest = v;
      }
      for (let c = 0; c < v.length; c++) {
        hash = (hash * 31 + v.charCodeAt(c)) | 0;
      }
    }
  }
  return `${items.length}:${latest}:${hash >>> 0}`;
}

function getSyncSignatures() {
  const s = (db.settings || {}) as Record<string, any>;
  return {
    productsSig: buildCollectionSig(db.products, ['id', 'updatedAt', 'salePrice', 'stockQuantity', 'status', 'isAvailable', 'isHidden', 'nameBn']),
    ordersSig: buildCollectionSig(db.orders, ['id', 'updatedAt', 'status', 'paymentStatus', 'viewedByAdmin']),
    categoriesSig: buildCollectionSig(db.categories, ['id', 'nameBn']),
    faqSig: buildCollectionSig(db.faqList, ['id', 'question', 'answer']),
    messagesSig: buildCollectionSig(db.messages, ['id', 'timestamp']),
    reviewsSig: buildCollectionSig(db.reviews, ['id', 'createdAt']),
    bannersSig: buildCollectionSig(db.offerBanners, ['id', 'updatedAt', 'active', 'sortOrder', 'title', 'imageUrl']),
    offersSig: buildCollectionSig(db.offers, ['id', 'updatedAt', 'active', 'sortOrder', 'offerPrice', 'title']),
    servicesSig: buildCollectionSig(db.services, ['id', 'updatedAt', 'active', 'sortOrder', 'title']),
    notificationsSig: buildCollectionSig(db.adminNotifications, ['id', 'read', 'createdAt']),
    settingsSig: `${String(s.updatedAt || '')}:${String(s.whatsappNumber || '')}:${String(s.flashSale?.enabled ?? '')}:${String(s.offerBannerEnabled ?? '')}:${String(s.coupons?.length ?? 0)}:${String(s.deliveryZone || '')}:${String(s.customDomainUrl || '')}:${String(s.seoSettings?.googleVerificationCode || '')}:${String(s.seoSettings?.title || '')}:${String(s.shortcutDownload?.enabled ?? '')}:${String(s.shortcutDownload?.updatedAt || '')}:${String(s.pcDownload?.enabled ?? '')}:${String(s.pcDownload?.updatedAt || '')}:${String(s.servicesSection?.enabled ?? '')}:${String(s.servicesSection?.sectionTitle || '')}:${String(s.riderEnabled ?? true)}:${String(s.festivalGreeting?.enabled ?? '')}:${String(s.festivalGreeting?.greetingId || '')}:${String(s.festivalGreeting?.updatedAt || '')}`,
    luckySig: db.luckyCoupon ? `${db.luckyCoupon.id}:${db.luckyCoupon.updatedAt}:${db.luckyCoupon.isClaimed}:${db.luckyCoupon.isRedeemed}:${db.luckyCoupon.active}` : 'none',
    serverTime: new Date().toISOString(),
  };
}

// Brute-force Login Protection: Map of IP -> { count, lockedUntil }
const failedLoginAttempts = new Map<string, { count: number; lockedUntil: number }>();

// Lightweight in-memory per-IP rate limiter (zero external dependencies)
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateLimitBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').trim();
  return ip.replace(/^::ffff:/, '');
}

function createRateLimiter(options: { key: string; max: number; windowMs: number; message: string }) {
  return (req: Request, res: Response, next: () => void) => {
    const now = Date.now();
    const bucketKey = `${options.key}:${getClientIp(req)}`;
    const existing = rateLimitBuckets.get(bucketKey);
    if (!existing || existing.resetAt <= now) {
      rateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        success: false,
        error: options.message,
        retryAfterSec: retrySec,
      });
    }
    existing.count += 1;
    return next();
  };
}

// Periodically prune expired rate-limit & brute-force records to keep RAM tiny
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of rateLimitBuckets.entries()) {
    if (b.resetAt <= now) rateLimitBuckets.delete(k);
  }
  for (const [ip, rec] of failedLoginAttempts.entries()) {
    if (rec.lockedUntil > 0 && rec.lockedUntil <= now) failedLoginAttempts.delete(ip);
  }
}, 5 * 60 * 1000);

// Password Hashing (salted scrypt + constant-time verification)
function hashAdminPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyAdminPassword(candidate: string, stored: string): { ok: boolean; needsUpgrade: boolean } {
  if (!candidate || typeof candidate !== 'string' || !stored || typeof stored !== 'string') {
    return { ok: false, needsUpgrade: false };
  }
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { ok: false, needsUpgrade: false };
    const [, salt, hexHash] = parts;
    try {
      const derived = crypto.scryptSync(candidate, salt, 64);
      const expected = Buffer.from(hexHash, 'hex');
      if (derived.length !== expected.length) return { ok: false, needsUpgrade: false };
      return { ok: crypto.timingSafeEqual(derived, expected), needsUpgrade: false };
    } catch {
      return { ok: false, needsUpgrade: false };
    }
  }
  // Backward-compatible legacy plaintext comparison in constant time; auto-upgraded to scrypt after login
  const matched = safeStringEqual(candidate, stored);
  return { ok: matched, needsUpgrade: matched };
}

function isAllowedCorsOrigin(origin: string | undefined, req: Request): boolean {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
    if (host === reqHost) return true;
    if (host === 'sundarban-bd.onrender.com' || host.endsWith('.onrender.com')) return true;
    if (host.endsWith('.run.app')) return true;
    if (host === 'localhost' || host === '127.0.0.1') return true;
    const customDomain = String((db.settings as any)?.customDomainUrl || '').trim();
    if (customDomain) {
      try {
        const customHost = new URL(customDomain).hostname.toLowerCase();
        if (host === customHost || host === `www.${customHost}`) return true;
      } catch {}
    }
    return false;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  const PORT = parseInt(process.env.PORT || '3000', 10);

  // Global security headers (iframe-safe for AI Studio preview)
  app.use((req: Request, res: Response, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Sync with Firestore in background then attach real-time onSnapshot listeners!
  syncWithFirestore()
    .catch((err) => console.warn('[Server] initial sync note:', err))
    .finally(() => startFirestoreRealtimeListeners());
  // Gentle 30m 1-doc sync_meta safety check (live changes flow in <200ms via onSnapshot + SSE)
  setInterval(() => {
    ensureFreshFromFirestore(false).catch((err) => console.warn('[Server] sync interval note:', err));
  }, 30 * 60 * 1000);

  // Generous limit for product photos and base64 uploads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // ===================== DYNAMIC SEO HELPERS & PRIORITY ROUTES =====================
  const DEFAULT_PUBLIC_BASE_URL =
    process.env.APP_URL || 'https://ais-pre-5zoo23bjm3zi27f3cqrmhh-538159876968.asia-east1.run.app';

  const getCanonicalSeoBaseUrl = (req: Request) => {
    const rawCustom = String((db.settings as any)?.customDomainUrl || '').trim().replace(/\/+$/, '');
    const configuredCustom = rawCustom
      ? /^https?:\/\//i.test(rawCustom)
        ? rawCustom
        : `https://${rawCustom}`
      : '';
    if (configuredCustom && /^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(configuredCustom)) {
      try {
        if (new URL(configuredCustom).pathname === '/') {
          return configuredCustom;
        }
      } catch {
        // fallback to active host
      }
    }
    const hostProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
    const hostHeader = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.headers.host;
    return hostHeader ? `${hostProto}://${hostHeader}` : DEFAULT_PUBLIC_BASE_URL;
  };

  const escapeHtmlAttr = (val: string) =>
    String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const escapeHtmlText = (val: string) =>
    String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const escapeXml = (val: string) =>
    String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const extractGoogleVerificationToken = (raw: string): string => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    const contentMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
    if (contentMatch && contentMatch[1]) {
      return contentMatch[1].trim();
    }
    return trimmed.replace(/[<>"']/g, '').trim();
  };

  const getSeoConfigSnapshot = () => {
    const seo = ((db.settings as any)?.seoSettings || {}) as Record<string, any>;
    return {
      title:
        String(seo.title || '').trim() ||
        'SUNDARBAN BD | Sundarban BD Online Marketplace | সুন্দরবন বিডি',
      description:
        String(seo.description || '').trim() ||
        'সুন্দরবন বিডি (SUNDARBAN BD) – Sundarban BD Online Marketplace। পাইকগাছা ও খুলনায় দেশি মুরগি, তাজা মাছ, খাঁটি মধু, বেকারি ও গ্রোসারি অর্ডার করুন।',
      keywords:
        String(seo.keywords || '').trim() ||
        'SUNDARBAN BD, Sundarban BD Online Marketplace, সুন্দরবন বিডি, সুন্দরবন বিডি পাইকগাছা, পাইকগাছা অনলাইন শপিং, খুলনা অনলাইন মার্কেট, দেশি মুরগি, তাজা মাছ, খাঁটি মধু',
      googleVerificationCode: extractGoogleVerificationToken(seo.googleVerificationCode || ''),
      googleHtmlFileName: String(seo.googleHtmlFileName || '').trim(),
      googleHtmlFileContent: String(seo.googleHtmlFileContent || '').trim(),
      indexable: seo.indexable !== false,
    };
  };

  const buildDynamicSitemapEntries = (baseUrl: string) => {
    const today = new Date().toISOString().split('T')[0];
    const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
      { loc: `${baseUrl}/`, lastmod: today, changefreq: 'hourly', priority: '1.0' },
    ];

    const activeOffersCount = (db.offers || []).filter((o: any) => o && o.active).length;
    if (activeOffersCount > 0) {
      urls.push({ loc: `${baseUrl}/?offers=1`, lastmod: today, changefreq: 'daily', priority: '0.9' });
    }

    for (const cat of db.categories || []) {
      if (!cat?.nameBn) continue;
      urls.push({
        loc: `${baseUrl}/?category=${encodeURIComponent(cat.nameBn)}`,
        lastmod: today,
        changefreq: 'daily',
        priority: '0.85',
      });
    }

    const visibleProds = (db.products || []).filter((p: any) => p && p.status !== 'draft' && !p.isHidden);
    for (const prod of visibleProds) {
      const prodDate = String(prod.updatedAt || prod.createdAt || '').split('T')[0] || today;
      urls.push({
        loc: `${baseUrl}/?product=${encodeURIComponent(prod.id)}`,
        lastmod: prodDate,
        changefreq: 'daily',
        priority: '0.8',
      });
    }

    return urls;
  };

  const injectDynamicSeoHtml = (html: string, req: Request): string => {
    const baseUrl = getCanonicalSeoBaseUrl(req);
    const seo = getSeoConfigSnapshot();
    const rawLogoSetting = String((db.settings as any)?.logoUrl || '/logo.png').trim();
    const logoUrlRaw = rawLogoSetting === '/logo.png' ? '/logo.png?v=20261227' : rawLogoSetting;
    const absoluteLogoUrl = /^https?:\/\//i.test(logoUrlRaw)
      ? logoUrlRaw
      : `${baseUrl}${logoUrlRaw.startsWith('/') ? '' : '/'}${logoUrlRaw}`;

    const requestPath = req.path && req.path !== '/index.html' ? req.path : '/';
    const isAdminRoute = requestPath === '/admin' || requestPath.startsWith('/admin/');
    const isRiderRoute = requestPath === '/rider' || requestPath.startsWith('/rider/');
    const isGreetingRoute =
      requestPath === '/greeting' ||
      requestPath.startsWith('/greeting/') ||
      requestPath === '/wish' ||
      requestPath.startsWith('/wish/');
    const canonicalUrl = `${baseUrl}${requestPath === '/' ? '/' : requestPath}`;
    const robotsDirective = isAdminRoute || isRiderRoute
      ? 'noindex, nofollow'
      : seo.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow';

    let out = html.replace(
      /https:\/\/ais-pre-5zoo23bjm3zi27f3cqrmhh-538159876968\.asia-east1\.run\.app/g,
      baseUrl
    );
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(seo.title)}</title>`);
    out = out.replace(
      /<meta\s+name=["']description["'][\s\S]*?\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    out = out.replace(
      /<meta\s+name=["']keywords["'][\s\S]*?\/?>/i,
      `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`
    );
    out = out.replace(
      /<meta\s+name=["']robots["'][\s\S]*?\/?>/i,
      `<meta name="robots" content="${robotsDirective}" />`
    );
    out = out.replace(
      /<link\s+rel=["']canonical["'][\s\S]*?\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
    out = out.replace(
      /<meta\s+property=["']og:url["'][\s\S]*?\/?>/i,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
    );
    out = out.replace(
      /<meta\s+property=["']og:title["'][\s\S]*?\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
    );
    out = out.replace(
      /<meta\s+property=["']og:description["'][\s\S]*?\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    out = out.replace(
      /<meta\s+property=["']og:image["'][\s\S]*?\/?>/i,
      `<meta property="og:image" content="${escapeHtmlAttr(absoluteLogoUrl)}" />`
    );
    out = out.replace(
      /<meta\s+name=["']twitter:title["'][\s\S]*?\/?>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
    );
    out = out.replace(
      /<meta\s+name=["']twitter:description["'][\s\S]*?\/?>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
    );
    const brandTitle = String((db.settings as any)?.brandName || 'SUNDARBAN BD').trim() || 'SUNDARBAN BD';
    const appTitle = isAdminRoute
      ? `${brandTitle} Admin`
      : isRiderRoute
      ? `${brandTitle} Rider`
      : brandTitle;
    const shortAppTitle = isAdminRoute ? 'SBD Admin' : isRiderRoute ? 'SBD Rider' : brandTitle;
    out = out.replace(
      /<meta\s+name=["']application-name["'][\s\S]*?\/?>/i,
      `<meta name="application-name" content="${escapeHtmlAttr(appTitle)}" />`
    );
    out = out.replace(
      /<meta\s+name=["']apple-mobile-web-app-title["'][\s\S]*?\/?>/i,
      `<meta name="apple-mobile-web-app-title" content="${escapeHtmlAttr(shortAppTitle)}" />`
    );
    if (isAdminRoute) {
      out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(appTitle)} — অ্যাডমিন অ্যাপ</title>`);
      out = out.replace(
        /<link\s+rel=["']manifest["']\s+href=["']\/manifest\.json["']\s*\/?>/i,
        `<link rel="manifest" href="/admin-manifest.json" />`
      );
    } else if (isRiderRoute) {
      out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(appTitle)} — ডেলিভারি রাইডার অ্যাপ</title>`);
      out = out.replace(
        /<link\s+rel=["']manifest["']\s+href=["']\/manifest\.json["']\s*\/?>/i,
        `<link rel="manifest" href="/rider-manifest.json" />`
      );
    } else if (isGreetingRoute) {
      const grt = (db.settings as any)?.festivalGreeting || {};
      const gTitle = `${String(grt.title || 'শুভেচ্ছা ও ভালোবাসা!').trim()} — ${brandTitle}`;
      const gDesc = String(grt.message || `${brandTitle} পরিবারের পক্ষ থেকে আন্তরিক শুভেচ্ছা!`).trim();
      out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(gTitle)}</title>`);
      out = out.replace(
        /<meta\s+property=["']og:title["'][\s\S]*?\/?>/i,
        `<meta property="og:title" content="${escapeHtmlAttr(gTitle)}" />`
      );
      out = out.replace(
        /<meta\s+property=["']og:description["'][\s\S]*?\/?>/i,
        `<meta property="og:description" content="${escapeHtmlAttr(gDesc)}" />`
      );
      out = out.replace(
        /<meta\s+name=["']description["'][\s\S]*?\/?>/i,
        `<meta name="description" content="${escapeHtmlAttr(gDesc)}" />`
      );
    }
    out = out.replace(
      /<meta\s+name=["']twitter:image["'][\s\S]*?\/?>/i,
      `<meta name="twitter:image" content="${escapeHtmlAttr(absoluteLogoUrl)}" />`
    );

    const verificationTag = seo.googleVerificationCode
      ? `<meta name="google-site-verification" content="${escapeHtmlAttr(seo.googleVerificationCode)}" />`
      : '';
    if (out.includes('<!--GOOGLE_VERIFICATION_META-->')) {
      out = out.replace('<!--GOOGLE_VERIFICATION_META-->', verificationTag);
    } else if (verificationTag) {
      out = out.replace('</head>', `  ${verificationTag}\n  </head>`);
    }

    return out;
  };

  // Serve dynamic robots.txt, sitemap.xml & Google verification file BEFORE express.static
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getCanonicalSeoBaseUrl(req);
    const seo = getSeoConfigSnapshot();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, max-age=300');
    if (!seo.indexable) {
      return res.send(`User-agent: *\nDisallow: /\n`);
    }
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /rider\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getCanonicalSeoBaseUrl(req);
    const entries = buildDynamicSitemapEntries(baseUrl);
    const xmlUrls = entries
      .map(
        (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>
  </url>`
      )
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, max-age=300');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlUrls}\n</urlset>\n`);
  });

  app.get(/^\/(google[a-zA-Z0-9_-]{6,64}\.html)$/, (req: Request, res: Response, next: () => void) => {
    const requestedFile = String(req.params[0] || '').trim();
    const seo = getSeoConfigSnapshot();
    if (
      seo.googleHtmlFileName &&
      seo.googleHtmlFileName.toLowerCase() === requestedFile.toLowerCase()
    ) {
      const content =
        seo.googleHtmlFileContent || `google-site-verification: ${seo.googleHtmlFileName}`;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(content);
    }
    return next();
  });

  // Dynamic Web App Manifest synced with live brandName, tagline & logoUrl
  app.get(['/manifest.json', '/manifest.webmanifest'], (_req: Request, res: Response) => {
    const brandName = String((db.settings as any)?.brandName || 'SUNDARBAN BD').trim() || 'SUNDARBAN BD';
    const tagline = String((db.settings as any)?.tagline || 'বাংলাদেশের অনলাইন মার্কেটপ্লেস').trim();
    const customLogo = String((db.settings as any)?.logoUrl || '').trim();
    const hasCustomPng =
      Boolean(customLogo) &&
      customLogo !== '/logo.png' &&
      /^(\/|https?:\/\/|data:image\/(png|jpeg|webp))/i.test(customLogo) &&
      !/\.svg(\?|$)/i.test(customLogo);

    const icons: Array<{ src: string; sizes: string; type: string; purpose: string }> = [
      { src: '/pwa-192x192.png?v=20261227', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512-maskable.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ];

    if (hasCustomPng) {
      icons.unshift({
        src: customLogo,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      });
    }

    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, max-age=300');
    res.status(200).json({
      id: '/',
      name: `${brandName} — ${tagline}`,
      short_name: brandName,
      description:
        String((db.settings as any)?.seoSettings?.description || '').trim() ||
        'পাইকগাছা ও বাংলাদেশের বিশ্বস্ত অনলাইন মার্কেটপ্লেস। ঘরে বসে বাজার করুন।',
      theme_color: '#064e3b',
      background_color: '#ffffff',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      scope: '/',
      lang: 'bn',
      icons,
    });
  });

  // Dedicated Separate Admin App Manifest (installs independently as SBD Admin)
  app.get('/admin-manifest.json', (_req: Request, res: Response) => {
    const brandName = String((db.settings as any)?.brandName || 'SUNDARBAN BD').trim() || 'SUNDARBAN BD';
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, max-age=300');
    res.status(200).json({
      id: '/admin',
      name: `${brandName} Admin`,
      short_name: 'SBD Admin',
      description: `${brandName} লাইভ অর্ডার ও স্টোর ম্যানেজমেন্ট অ্যাডমিন অ্যাপ।`,
      theme_color: '#064e3b',
      background_color: '#064e3b',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/admin',
      scope: '/admin',
      lang: 'bn',
      icons: [
        { src: '/pwa-192x192.png?v=20261227', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512-maskable.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    });
  });

  // Dedicated Separate Rider App Manifest (installs independently as SBD Rider)
  app.get('/rider-manifest.json', (_req: Request, res: Response) => {
    const brandName = String((db.settings as any)?.brandName || 'SUNDARBAN BD').trim() || 'SUNDARBAN BD';
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, max-age=300');
    res.status(200).json({
      id: '/rider',
      name: `${brandName} Rider`,
      short_name: 'SBD Rider',
      description: `${brandName} ডেলিভারি রাইডার অর্ডার ম্যানেজমেন্ট অ্যাপ।`,
      theme_color: '#065f46',
      background_color: '#064e3b',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/rider',
      scope: '/rider',
      lang: 'bn',
      icons: [
        { src: '/pwa-192x192.png?v=20261227', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512-maskable.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    });
  });

  // Android Digital Asset Links for full-screen Trusted Web Activity (APK without browser bar)
  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.status(200).json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'com.onrender.sundarban_bd.twa',
          sha256_cert_fingerprints: [
            'C6:61:ED:03:96:4B:D3:7A:F3:E5:82:C4:58:C1:EB:16:62:65:79:04:25:95:57:E5:A5:AA:8B:77:43:B1:46:21',
          ],
        },
      },
    ]);
  });

  app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: '1h',
    index: false,
    setHeaders: (res, filePath) => {
      if (/(logo|pwa-192x192|pwa-512x512|pwa-512x512-maskable|apple-touch-icon)\.png$/i.test(filePath) || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
    },
  }));

  // Hardened CORS, Rate Limit Shield, Cache-Control & Gzip Compression for all /api endpoints
  const apiGeneralLimiter = createRateLimiter({
    key: 'api_global',
    max: 600,
    windowMs: 60 * 1000,
    message: 'অতিরিক্ত অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
  });
  const loginRateLimiter = createRateLimiter({
    key: 'auth_login',
    max: 15,
    windowMs: 5 * 60 * 1000,
    message: 'নিরাপত্তা সতর্কতা: অতিরিক্ত লগইন চেষ্টা করা হয়েছে। ৫ মিনিট পর চেষ্টা করুন।',
  });
  const orderRateLimiter = createRateLimiter({
    key: 'public_orders',
    max: 10,
    windowMs: 10 * 60 * 1000,
    message: 'নিরাপত্তার স্বার্থে অল্প সময়ে অতিরিক্ত অর্ডার ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।',
  });
  const messageRateLimiter = createRateLimiter({
    key: 'public_messages',
    max: 25,
    windowMs: 60 * 1000,
    message: 'অতিরিক্ত মেসেজ পাঠানো হয়েছে। অনুগ্রহ করে ১ মিনিট অপেক্ষা করুন।',
  });
  const reviewRateLimiter = createRateLimiter({
    key: 'public_reviews',
    max: 10,
    windowMs: 10 * 60 * 1000,
    message: 'অল্প সময়ে অতিরিক্ত রিভিউ দেওয়া যাচ্ছে না। কিছুক্ষণ পর চেষ্টা করুন।',
  });

  app.use('/api', (req: Request, res: Response, next: () => void) => {
    const origin = req.headers.origin as string | undefined;
    if (origin && isAllowedCorsOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

    if (req.method === 'OPTIONS') {
      if (origin && !isAllowedCorsOrigin(origin, req)) {
        return res.status(403).json({ error: 'অনুমোদিত নয়।' });
      }
      return res.status(204).end();
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (acceptEncoding.includes('gzip')) {
      const origJson = res.json.bind(res);
      res.json = ((body: any) => {
        try {
          const jsonStr = JSON.stringify(body);
          if (jsonStr && jsonStr.length > 1024 && !res.headersSent) {
            zlib.gzip(Buffer.from(jsonStr, 'utf-8'), (err, gz) => {
              if (err || res.headersSent) {
                return origJson(body);
              }
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Content-Encoding', 'gzip');
              res.setHeader('Vary', 'Accept-Encoding');
              res.setHeader('Content-Length', String(gz.length));
              res.send(gz);
            });
            return res;
          }
        } catch {}
        return origJson(body);
      }) as typeof res.json;
    }

    if (
      req.path === '/health' ||
      req.path === '/live-events' ||
      (req.method === 'GET' &&
        (req.path === '/sync-meta' ||
          req.path === '/settings' ||
          req.path === '/products' ||
          req.path === '/categories' ||
          req.path === '/offers' ||
          req.path === '/offer-banners' ||
          req.path === '/services' ||
          req.path === '/faq' ||
          req.path === '/reviews' ||
          req.path === '/lucky-coupon')) ||
      String(req.headers.authorization || '').startsWith('Bearer sundarban-adm-')
    ) {
      return next();
    }
    return apiGeneralLimiter(req, res, next);
  });

  app.post('/api/auth/login', loginRateLimiter);
  app.post('/api/rider/login', loginRateLimiter);
  app.post('/api/orders', orderRateLimiter);
  app.post('/api/messages', messageRateLimiter);
  app.post('/api/reviews', reviewRateLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, service: 'sundarban-bd', uptime: Math.round(process.uptime()) });
  });

  const ADMIN_SESSION_TTL_MS = 7 * 24 * 3600 * 1000;
  const RIDER_SESSION_TTL_MS = 7 * 24 * 3600 * 1000;
  const failedRiderLoginAttempts = new Map<string, { count: number; lockedUntil: number }>();

  // Helper middleware to check Admin auth (explicitly rejects rider tokens!)
  const verifyAdminSessionToken = async (token?: string | null): Promise<boolean> => {
    if (!token || typeof token !== 'string' || token.length < 16 || token.length > 160) return false;
    if (token.startsWith('sundarban-rdr-')) return false;
    const memCreated = db.adminSessions[token];
    if (memCreated) {
      if (Date.now() - memCreated <= ADMIN_SESSION_TTL_MS) {
        return true;
      }
      delete db.adminSessions[token];
      saveDatabase(db);
      return false;
    }
    if (firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'admin_sessions', token));
        if (snap.exists()) {
          const data = snap.data();
          if (data?.role === 'rider') return false;
          if (!data?.expiresAt || data.expiresAt > Date.now()) {
            db.adminSessions[token] = data?.createdAt || Date.now();
            saveDatabase(db);
            return true;
          }
        }
      } catch (e) {
        console.warn('Firestore session verify note:', e);
      }
    }
    return false;
  };

  const checkAdminToken = async (req: Request, res: Response, next: () => void) => {
    const token = req.headers.authorization?.replace('Bearer ', '').trim();
    const valid = await verifyAdminSessionToken(token);
    if (!valid) {
      return res.status(401).json({ error: 'অননুমোদিত প্রবেশ! অনুগ্রহ করে পুনরায় অ্যাডমিন লগইন করুন।' });
    }
    next();
  };

  const normalizeRiderPhone = (raw?: string): string => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('880') && digits.length === 13) return digits.slice(2);
    return digits;
  };

  const getStoredRiderAccounts = () => {
    const raw = (db.settings as any)?.riderAccounts;
    if (!Array.isArray(raw)) return [];
    return raw.filter((r: any) => r && typeof r.id === 'string' && typeof r.name === 'string' && typeof r.passwordHash === 'string');
  };

  const verifyRiderSessionToken = async (
    token?: string | null
  ): Promise<{ valid: boolean; riderName?: string; riderId?: string; role?: 'rider' | 'super_admin' }> => {
    if (!token || typeof token !== 'string' || token.length < 16 || token.length > 160) {
      return { valid: false };
    }
    if (await verifyAdminSessionToken(token)) {
      return { valid: true, riderName: 'অ্যাডমিন', role: 'super_admin' };
    }
    if ((db.settings as any)?.riderEnabled === false) {
      return { valid: false };
    }
    db.riderSessions = db.riderSessions || {};
    const mem = db.riderSessions[token];
    const globalMinTs = Number((db.settings as any)?.riderSessionsInvalidatedBefore || 0);
    if (mem) {
      if (Date.now() - mem.createdAt > RIDER_SESSION_TTL_MS) {
        delete db.riderSessions[token];
        saveDatabase(db);
        return { valid: false };
      }
      if (mem.riderId) {
        const rider = getStoredRiderAccounts().find((r: any) => r.id === mem.riderId);
        if (!rider || rider.active === false || mem.createdAt < Number(rider.sessionsInvalidatedBefore || 0)) {
          delete db.riderSessions[token];
          saveDatabase(db);
          return { valid: false };
        }
        return { valid: true, riderName: rider.name || mem.name || 'রাইডার', riderId: rider.id, role: 'rider' };
      }
      if (mem.createdAt < globalMinTs) {
        delete db.riderSessions[token];
        saveDatabase(db);
        return { valid: false };
      }
      return { valid: true, riderName: mem.name || 'রাইডার', role: 'rider' };
    }
    if (firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'admin_sessions', token));
        if (snap.exists()) {
          const data = snap.data();
          if (data?.role === 'rider' && (!data?.expiresAt || data.expiresAt > Date.now())) {
            const createdAt = Number(data?.createdAt || 0);
            const riderId = typeof data?.riderId === 'string' ? data.riderId : '';
            if (riderId) {
              const rider = getStoredRiderAccounts().find((r: any) => r.id === riderId);
              if (!rider || rider.active === false || createdAt < Number(rider.sessionsInvalidatedBefore || 0)) {
                return { valid: false };
              }
              db.riderSessions[token] = {
                createdAt: createdAt || Date.now(),
                name: String(rider.name || data?.riderName || 'রাইডার').slice(0, 80),
                riderId: rider.id,
              };
              saveDatabase(db);
              return { valid: true, riderName: db.riderSessions[token].name, riderId: rider.id, role: 'rider' };
            }
            if (createdAt < globalMinTs) {
              return { valid: false };
            }
            db.riderSessions[token] = {
              createdAt: createdAt || Date.now(),
              name: String(data?.riderName || 'রাইডার').slice(0, 80),
            };
            saveDatabase(db);
            return { valid: true, riderName: db.riderSessions[token].name, role: 'rider' };
          }
        }
      } catch {}
    }
    return { valid: false };
  };

  const checkRiderToken = async (req: Request, res: Response, next: () => void) => {
    const token = req.headers.authorization?.replace('Bearer ', '').trim();
    const result = await verifyRiderSessionToken(token);
    if (!result.valid) {
      return res.status(401).json({ error: 'অননুমোদিত প্রবেশ! অনুগ্রহ করে রাইডার প্যানেলে লগইন করুন।' });
    }
    (req as any).riderName = result.riderName || 'রাইডার';
    (req as any).riderId = result.riderId || '';
    (req as any).riderRole = result.role || 'rider';
    next();
  };

  const stripSecretSettings = (raw: any) => {
    const {
      adminPassword: _hiddenAdminPw,
      riderPassword: _hiddenRiderPw,
      riderPasswordUpdatedAt: _hiddenRiderPwAt,
      riderSessionsInvalidatedBefore: _hiddenInv,
      riderAccounts: _hiddenRiderAccounts,
      ...publicSettings
    } = (raw || {}) as any;
    return publicSettings;
  };

  const sanitizeServiceUrl = (raw?: string): string => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^https?:\/\//i.test(val) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) {
      return val;
    }
    return '';
  };

  const sanitizeServiceLink = (raw?: string): string => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^https?:\/\//i.test(val)) return val;
    return '';
  };

  const toRiderOrderView = (order: any) => ({
    id: order.id,
    customerName: String(order.customerName || ''),
    mobileNumber: String(order.mobileNumber || ''),
    district: String(order.district || ''),
    upazila: String(order.upazila || ''),
    union: String(order.union || ''),
    village: String(order.village || ''),
    houseRoadAddress: String(order.houseRoadAddress || ''),
    items: Array.isArray(order.items)
      ? order.items.map((it: any) => ({
          productId: it.productId,
          productNameBn: it.productNameBn,
          productNameEn: it.productNameEn,
          quantity: Number(it.quantity) || 1,
          unit: it.unit,
          price: Number(it.price) || 0,
          selectedSize: it.selectedSize,
          selectedColor: it.selectedColor,
        }))
      : [],
    itemTotal: Number(order.itemTotal) || 0,
    deliveryCharge: Number(order.deliveryCharge) || 0,
    deliveryChargeType: order.deliveryChargeType,
    discountAmount: Number(order.discountAmount) || 0,
    grandTotal: Number(order.grandTotal) || 0,
    notes: order.notes ? String(order.notes) : '',
    paymentMethod: order.paymentMethod || 'Cash on Delivery',
    paymentStatus: order.paymentStatus || 'Pending',
    status: order.status || 'Pending',
    createdAt: order.createdAt || '',
    updatedAt: order.updatedAt || '',
    statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory.slice(-10) : [],
  });

  // ===================== REST API ROUTES =====================

  // Real-time Server-Sent Events stream for instant push (<50ms) across mobile/WebViews even when Firestore WebChannel is throttled
  app.get('/api/live-events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseClients.add(res);
    try {
      res.write(`event: sync\ndata: ${JSON.stringify({ ...getSyncSignatures(), reason: 'connected' })}\n\n`);
    } catch {}

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Ultra-lightweight sync fingerprint from RAM (~250 bytes); 0 Firestore reads during normal operation
  app.get('/api/sync-check', async (_req: Request, res: Response) => {
    await ensureFreshFromFirestore();
    res.json(getSyncSignatures());
  });

  // Central sync endpoint for all devices (public-safe: strips passwords, purchase prices & lucky coupon secret code)
  app.get('/api/data', async (req: Request, res: Response) => {
    await ensureFreshFromFirestore();
    const adminBearer = req.headers.authorization?.replace('Bearer ', '').trim();
    const isAdminCaller = adminBearer ? await verifyAdminSessionToken(adminBearer) : false;
    const rawPublicSettings = stripSecretSettings(db.settings);
    const publicSettings = {
      ...rawPublicSettings,
      customDomainUrl: rawPublicSettings.customDomainUrl || 'https://tinyurl.com/Sundarbanbd',
    };
    res.json({
      products: (db.products || []).map(stripCostFields),
      categories: db.categories,
      orders: db.orders,
      messages: db.messages,
      faqList: db.faqList,
      settings: publicSettings,
      sellers: db.sellers,
      reviews: db.reviews || [],
      luckyCoupon: stripLuckySecretFields(db.luckyCoupon),
      offerBanners: db.offerBanners || [],
      offers: db.offers || [],
      services: db.services || [],
      notifications: isAdminCaller ? db.adminNotifications || [] : [],
      sigs: getSyncSignatures(),
      serverTime: new Date().toISOString(),
    });
  });

  // Admin-only Finance & Cost Data endpoint (Never exposed to shoppers)
  app.get('/api/admin/finance-data', checkAdminToken, async (_req: Request, res: Response) => {
    res.json({
      productCosts: db.productCosts || {},
      orderCosts: db.orderCosts || {},
    });
  });

  // Admin Login with Brute-Force Lockout, Scrypt Verification, Crypto Tokens & Audit History
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const clientIp = getClientIp(req);
    const userAgent = String(req.headers['user-agent'] || 'unknown');
    const now = Date.now();

    // Check if IP is currently locked due to brute force
    const attemptRecord = failedLoginAttempts.get(clientIp);
    if (attemptRecord && attemptRecord.lockedUntil > now) {
      const remainingSec = Math.ceil((attemptRecord.lockedUntil - now) / 1000);
      const remainingMin = Math.ceil(remainingSec / 60);
      return res.status(429).json({
        success: false,
        error: `নিরাপত্তা সতর্কতা: অতিরিক্ত ভুল পাসওয়ার্ড দেওয়ার কারণে লগইন সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে ${remainingMin} মিনিট অপেক্ষা করুন।`,
        isLocked: true,
        remainingSec,
      });
    }

    const envOverridePassword = (process.env.ADMIN_PASSWORD || '').trim();
    const storedPassword = String((db.settings as any)?.adminPassword || 'tahatohamunniS123');
    const checkResult = envOverridePassword
      ? { ok: safeStringEqual(rawPassword, envOverridePassword), needsUpgrade: false }
      : verifyAdminPassword(rawPassword, storedPassword);
    const isValid = checkResult.ok;

    // Auto-upgrade legacy plaintext password to salted scrypt hash after verified login
    if (isValid && checkResult.needsUpgrade && !envOverridePassword) {
      const hashed = hashAdminPassword(rawPassword);
      db.settings = db.settings || ({} as any);
      (db.settings as any).adminPassword = hashed;
      saveDatabase(db);
      if (firestoreDb) {
        try {
          await setDoc(doc(firestoreDb, 'settings', 'general'), { adminPassword: hashed }, { merge: true });
        } catch {}
      }
    }

    // Record login audit log
    const logEntry = {
      id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      timestamp: new Date().toISOString(),
      ip: clientIp,
      userAgent: userAgent.substring(0, 100),
      success: isValid,
      reason: isValid ? 'সফল লগইন' : 'ভুল পাসওয়ার্ড প্রবেশ',
    };

    db.loginHistory = [logEntry, ...(db.loginHistory || [])].slice(0, 50);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'login_history', logEntry.id), sanitizeForFirestore(logEntry));
      } catch (e) {}
    }

    if (isValid) {
      failedLoginAttempts.delete(clientIp);
      const token = `sundarban-adm-${crypto.randomBytes(32).toString('hex')}`;
      db.adminSessions[token] = now;
      saveDatabase(db);
      if (firestoreDb) {
        try {
          await setDoc(doc(firestoreDb, 'admin_sessions', token), {
            token,
            role: 'super_admin',
            createdAt: now,
            expiresAt: now + ADMIN_SESSION_TTL_MS,
          });
        } catch (e) {}
      }
      return res.json({
        success: true,
        token,
        role: 'super_admin',
        brandName: db.settings.brandName,
      });
    } else {
      const prevCount = attemptRecord ? attemptRecord.count : 0;
      const newCount = prevCount + 1;
      const lockedUntil = newCount >= 5 ? now + 5 * 60 * 1000 : 0;
      failedLoginAttempts.set(clientIp, { count: newCount, lockedUntil });
      saveDatabase(db);

      if (newCount >= 5) {
        return res.status(429).json({
          success: false,
          error: 'পরপর ৫ বার ভুল পাসওয়ার্ড প্রবেশ করায় নিরাপত্তা সুরক্ষায় লগইন ৫ মিনিটের জন্য লক করা হয়েছে!',
          isLocked: true,
          remainingSec: 300,
        });
      }

      return res.status(401).json({
        success: false,
        error: `ভুল অ্যাডমিন পাসওয়ার্ড! (বাকি সুযোগ: ${5 - newCount} বার)`,
        remainingAttempts: 5 - newCount,
      });
    }
  });

  // Admin Change Password (Protected, always stores salted scrypt hash)
  app.post('/api/auth/password', checkAdminToken, async (req: Request, res: Response) => {
    const { password } = req.body;
    if (!password || typeof password !== 'string' || password.trim().length < 4) {
      return res.status(400).json({ success: false, error: 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
    }
    const cleanPw = password.trim();
    if (cleanPw.length > 128) {
      return res.status(400).json({ success: false, error: 'পাসওয়ার্ড সর্বোচ্চ ১২৮ অক্ষরের হতে পারবে।' });
    }
    const hashed = hashAdminPassword(cleanPw);
    db.settings = db.settings || ({} as any);
    (db.settings as any).adminPassword = hashed;
    saveDatabase(db);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'general'), { adminPassword: hashed }, { merge: true });
      } catch (e) {
        console.warn('Firestore password save notice:', e);
      }
    }
    return res.json({ success: true, message: 'পাসওয়ার্ড নিরাপদভাবে এনক্রিপ্ট করে পরিবর্তন করা হয়েছে।' });
  });

  // Verify Admin Session
  app.post('/api/auth/verify', async (req: Request, res: Response) => {
    const { token } = req.body;
    const valid = await verifyAdminSessionToken(token);
    return res.json({ valid });
  });

  // Admin Login History Audit
  app.get('/api/auth/login-history', checkAdminToken, async (_req: Request, res: Response) => {
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'login_history'));
        if (!snap.empty) {
          const logs: any[] = [];
          snap.forEach((d: any) => logs.push({ ...d.data(), id: d.id }));
          logs.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
          db.loginHistory = logs.slice(0, 50);
          saveDatabase(db);
        }
      } catch (e) {}
    }
    res.json(db.loginHistory || []);
  });

  // Customer Reviews Endpoints
  app.get('/api/reviews', (req: Request, res: Response) => {
    const productId = req.query.productId as string;
    let revs = db.reviews || [];
    if (productId) {
      revs = revs.filter((r) => r.productId === productId);
    }
    res.json(revs);
  });

  app.post('/api/reviews', async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { id, productId, productNameBn, customerName, customerPhone, rating, comment, createdAt } = req.body;
    if (!productId || !customerName || !rating || !comment) {
      return res.status(400).json({ error: 'প্রয়োজনীয় তথ্য সম্পূর্ণ পূরণ করুন।' });
    }
    const numRating = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    if (comment.trim().length < 3) {
      return res.status(400).json({ error: 'রিভিউ কমপক্ষে ৩ অক্ষরের হতে হবে।' });
    }

    const revId = (typeof id === 'string' && /^[a-zA-Z0-9_\-.]+$/.test(id))
      ? id
      : `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newReview = {
      id: revId,
      productId,
      productNameBn: productNameBn || '',
      customerName: customerName.trim(),
      customerPhone: customerPhone ? customerPhone.trim().replace(/^(\d{5})\d+(\d{2})$/, '$1***$2') : '',
      rating: numRating,
      comment: comment.trim(),
      createdAt: createdAt || new Date().toISOString(),
      status: 'approved',
    };

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'reviews', newReview.id), sanitizeForFirestore(newReview));
      } catch (e) {
        console.warn('Firestore review save notice:', e);
        return res.status(500).json({ error: 'রিভিউ ক্লাউড ডাটাবেজে সংরক্ষণ করা যায়নি।' });
      }
    }

    db.reviews = [newReview, ...(db.reviews || []).filter((r) => r.id !== newReview.id)];
    saveDatabase(db);
    await bumpSyncMeta('review_create');

    res.status(201).json(newReview);
  });

  app.delete('/api/reviews/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Review ID is required' });
    }

    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'reviews', id));
      } catch (e) {
        console.error('Firestore review delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে রিভিউ মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }

    db.reviews = (db.reviews || []).filter((r) => String(r.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('review_delete');

    res.json({ success: true, message: 'রিভিউ সফলভাবে মুছে ফেলা হয়েছে।', reviews: db.reviews });
  });

  // Products CRUD (Protected Admin Operations)
  app.get('/api/products', (_req: Request, res: Response) => {
    res.json((db.products || []).map(stripCostFields));
  });

  app.post('/api/products', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const rawProduct = req.body || {};
    if (!rawProduct.nameBn && !rawProduct.nameEn) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    const rawPurchasePrice = rawProduct.purchasePrice;
    const hasPurchasePrice =
      rawPurchasePrice !== undefined &&
      rawPurchasePrice !== null &&
      rawPurchasePrice !== '' &&
      !Number.isNaN(Number(rawPurchasePrice));

    const cleanBody = stripCostFields(rawProduct);
    const normalizeStringArray = (val: unknown): string[] =>
      Array.isArray(val)
        ? val.map((v) => String(v).trim()).filter(Boolean)
        : typeof val === 'string'
        ? val.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const newProduct = {
      ...cleanBody,
      id: cleanBody.id || `prod-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      nameBn: cleanBody.nameBn || cleanBody.nameEn,
      nameEn: cleanBody.nameEn || cleanBody.nameBn,
      createdAt: cleanBody.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: cleanBody.status || 'published',
      isAvailable: cleanBody.isAvailable !== false,
      isHidden: Boolean(cleanBody.isHidden),
      sizes: normalizeStringArray(cleanBody.sizes),
      colors: normalizeStringArray(cleanBody.colors),
      stockQuantity: Number(cleanBody.stockQuantity) || 0,
      regularPrice: Number(cleanBody.regularPrice) || 0,
      salePrice: Number(cleanBody.salePrice) || Number(cleanBody.regularPrice) || 0,
      images: Array.isArray(cleanBody.images) && cleanBody.images.length > 0 && cleanBody.images[0] ? cleanBody.images : [
        '/images/white-biscuits.png'
      ],
      unit: cleanBody.unit || 'Piece',
    };

    if (firestoreDb) {
      try {
        const prodRef = doc(firestoreDb, 'products', String(newProduct.id));
        await setDoc(prodRef, sanitizeForFirestore(newProduct), { merge: true });
        await setDoc(doc(firestoreDb, 'settings', 'general'), { productsSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore prod post err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে পণ্য সংরক্ষণ করা যায়নি।' });
      }
    }

    if (hasPurchasePrice) {
      const costVal = Math.max(0, Number(rawPurchasePrice) || 0);
      db.productCosts[String(newProduct.id)] = costVal;
      if (firestoreDb) {
        await setDoc(
          doc(firestoreDb, 'admin_product_costs', String(newProduct.id)),
          sanitizeForFirestore({ productId: String(newProduct.id), purchasePrice: costVal, updatedAt: new Date().toISOString() }),
          { merge: true }
        ).catch(() => {});
      }
    }

    const existingIdx = db.products.findIndex((p) => String(p.id).trim() === String(newProduct.id).trim());
    if (existingIdx !== -1) {
      db.products[existingIdx] = stripCostFields({ ...db.products[existingIdx], ...newProduct });
    } else {
      db.products.unshift(stripCostFields(newProduct));
    }
    saveDatabase(db);
    await bumpSyncMeta('product_create');

    res.status(201).json(newProduct);
  });

  app.put('/api/products/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    const rawPurchasePrice = req.body?.purchasePrice;
    const hasPurchasePrice =
      rawPurchasePrice !== undefined &&
      rawPurchasePrice !== null &&
      rawPurchasePrice !== '' &&
      !Number.isNaN(Number(rawPurchasePrice));

    const cleanBody = stripCostFields(req.body || {});
    const normalizeStringArray = (val: unknown): string[] =>
      Array.isArray(val)
        ? val.map((v) => String(v).trim()).filter(Boolean)
        : typeof val === 'string'
        ? val.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    const index = db.products.findIndex((p) => String(p.id).trim() === id);
    const updatedProduct = index === -1
      ? stripCostFields({
          ...cleanBody,
          id,
          updatedAt: new Date().toISOString(),
          isHidden: Boolean(cleanBody.isHidden),
          ...(cleanBody.sizes !== undefined ? { sizes: normalizeStringArray(cleanBody.sizes) } : {}),
          ...(cleanBody.colors !== undefined ? { colors: normalizeStringArray(cleanBody.colors) } : {}),
          stockQuantity: Number(cleanBody.stockQuantity) || 0,
          regularPrice: Number(cleanBody.regularPrice) || 0,
          salePrice: Number(cleanBody.salePrice ?? cleanBody.regularPrice) || 0,
        })
      : stripCostFields({
          ...db.products[index],
          ...cleanBody,
          id,
          updatedAt: new Date().toISOString(),
          isHidden: cleanBody.isHidden !== undefined ? Boolean(cleanBody.isHidden) : Boolean(db.products[index].isHidden),
          sizes: cleanBody.sizes !== undefined ? normalizeStringArray(cleanBody.sizes) : (db.products[index].sizes || []),
          colors: cleanBody.colors !== undefined ? normalizeStringArray(cleanBody.colors) : (db.products[index].colors || []),
          stockQuantity: Number(cleanBody.stockQuantity ?? db.products[index].stockQuantity) || 0,
          regularPrice: Number(cleanBody.regularPrice ?? db.products[index].regularPrice) || 0,
          salePrice: Number(cleanBody.salePrice ?? db.products[index].salePrice) || 0,
        });

    if (firestoreDb) {
      try {
        const prodRef = doc(firestoreDb, 'products', id);
        await setDoc(prodRef, sanitizeForFirestore(updatedProduct), { merge: true });
      } catch (e) {
        console.error('Firestore prod put err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে পণ্য আপডেট করা যায়নি।' });
      }
    }

    if (hasPurchasePrice) {
      const costVal = Math.max(0, Number(rawPurchasePrice) || 0);
      db.productCosts[id] = costVal;
      if (firestoreDb) {
        await setDoc(
          doc(firestoreDb, 'admin_product_costs', id),
          sanitizeForFirestore({ productId: id, purchasePrice: costVal, updatedAt: new Date().toISOString() }),
          { merge: true }
        ).catch(() => {});
      }
    }

    if (index === -1) {
      db.products.unshift(updatedProduct);
    } else {
      db.products[index] = updatedProduct;
    }
    saveDatabase(db);
    await bumpSyncMeta('product_update');

    res.json(updatedProduct);
  });

  app.delete('/api/products/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    if (firestoreDb) {
      try {
        const prodRef = doc(firestoreDb, 'products', id);
        await deleteDoc(prodRef);
        await deleteDoc(doc(firestoreDb, 'admin_product_costs', id)).catch(() => {});
        await setDoc(doc(firestoreDb, 'settings', 'general'), { productsSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore prod delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে পণ্য মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }

    delete db.productCosts[id];
    db.products = db.products.filter((p) => String(p.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('product_delete');

    res.json({ success: true, message: 'পণ্য সফলভাবে মুছে ফেলা হয়েছে', products: db.products.map(stripCostFields) });
  });

  // Categories CRUD (Protected Admin Operations)
  app.get('/api/categories', (_req: Request, res: Response) => {
    res.json(db.categories);
  });

  app.post('/api/categories', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { nameBn, nameEn, icon, description } = req.body;
    if (!nameBn) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    const newCategory = {
      id: `cat-${Date.now()}`,
      nameBn,
      nameEn: nameEn || nameBn,
      icon: icon || 'Box',
      description: description || '',
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'categories', newCategory.id), sanitizeForFirestore(newCategory));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { categoriesSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore category create err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে ক্যাটাগরি সংরক্ষণ করা যায়নি।' });
      }
    }
    db.categories.push(newCategory);
    saveDatabase(db);
    await bumpSyncMeta('category_create');
    res.status(201).json(newCategory);
  });

  app.delete('/api/categories/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Category ID is required' });
    }
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'categories', id));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { categoriesSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore category delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে ক্যাটাগরি মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }
    db.categories = db.categories.filter((c) => String(c.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('category_delete');
    res.json({ success: true, categories: db.categories });
  });

  // Orders CRUD
  app.get('/api/orders', async (_req: Request, res: Response) => {
    await ensureFreshFromFirestore();
    res.json(db.orders);
  });

  const CUSTOMER_SECRET_FILE = path.join(DATA_DIR, '.customer_session_secret');
  const getCustomerSessionSecret = (): string => {
    const envSecret = String(process.env.CUSTOMER_SESSION_SECRET || '').trim();
    if (envSecret.length >= 16) return envSecret;
    try {
      if (fs.existsSync(CUSTOMER_SECRET_FILE)) {
        const stored = fs.readFileSync(CUSTOMER_SECRET_FILE, 'utf-8').trim();
        if (stored.length >= 32) return stored;
      }
      const generated = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(CUSTOMER_SECRET_FILE, generated, { mode: 0o600 });
      return generated;
    } catch {
      return crypto.createHash('sha256').update(DB_FILE).digest('hex');
    }
  };
  const CUSTOMER_SESSION_SECRET = getCustomerSessionSecret();

  const normalizeBdPhoneForAuth = (raw: string): string => {
    const bnDigits = '০১২৩৪৫৬৭৮৯';
    const ascii = String(raw || '').replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
    let digits = ascii.replace(/\D/g, '');
    if (digits.startsWith('8801') && digits.length === 13) {
      digits = digits.slice(2);
    } else if (digits.length === 10 && digits.startsWith('1')) {
      digits = `0${digits}`;
    }
    return digits;
  };

  const createPhoneCustomerToken = (name: string, phone: string): string => {
    const now = Date.now();
    const payload = {
      m: 'phone',
      uid: `phone:${phone}`,
      name,
      phone,
      iat: now,
      exp: now + 30 * 24 * 60 * 60 * 1000, // 30 days
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', CUSTOMER_SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    return `sb_phone.${encoded}.${sig}`;
  };

  const verifyPhoneCustomerToken = (
    token?: string | null
  ): { uid: string; name: string; phone: string; method: 'phone' } | null => {
    const raw = String(token || '').trim();
    if (!raw.startsWith('sb_phone.')) return null;
    const parts = raw.split('.');
    if (parts.length !== 3) return null;
    const [, encoded, sig] = parts;
    if (!encoded || !sig) return null;
    try {
      const expected = crypto
        .createHmac('sha256', CUSTOMER_SESSION_SECRET)
        .update(encoded)
        .digest('base64url');
      const sigBuf = Buffer.from(sig, 'utf-8');
      const expBuf = Buffer.from(expected, 'utf-8');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }
      const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
      if (!data || data.m !== 'phone' || !data.phone || !data.name || !data.exp) return null;
      if (Date.now() > Number(data.exp)) return null;
      const phone = normalizeBdPhoneForAuth(String(data.phone));
      if (!/^01[3-9]\d{8}$/.test(phone)) return null;
      return {
        uid: `phone:${phone}`,
        name: String(data.name).trim().slice(0, 80),
        phone,
        method: 'phone',
      };
    } catch {
      return null;
    }
  };

  const verifyCustomerFirebaseIdToken = async (
    idToken?: string | null
  ): Promise<{ uid: string; email?: string; name?: string; method: 'google' } | null> => {
    const token = String(idToken || '').trim();
    if (!token || token.length < 40 || token.length > 4096 || token.startsWith('sb_phone.')) return null;
    try {
      const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      const apiKey = String(cfg.apiKey || '').trim();
      if (!apiKey) return null;
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
        }
      );
      if (!resp.ok) return null;
      const data: any = await resp.json();
      const u = Array.isArray(data?.users) ? data.users[0] : null;
      if (!u || !u.localId) return null;
      return {
        uid: String(u.localId),
        email: u.email ? String(u.email) : undefined,
        name: u.displayName ? String(u.displayName) : undefined,
        method: 'google',
      };
    } catch {
      return null;
    }
  };

  const verifyCustomerToken = async (
    token?: string | null
  ): Promise<{ uid: string; email?: string; name?: string; phone?: string; method: 'google' | 'phone' } | null> => {
    const raw = String(token || '').trim();
    if (!raw) return null;
    if (raw.startsWith('sb_phone.')) {
      return verifyPhoneCustomerToken(raw);
    }
    return verifyCustomerFirebaseIdToken(raw);
  };

  // Customer Login via Name + BD Mobile Number (fast, works smoothly in Messenger/Facebook browsers too)
  app.post('/api/customer/phone-login', (req: Request, res: Response) => {
    const nameRaw = String(req.body?.name || '').trim().replace(/\s+/g, ' ');
    const phone = normalizeBdPhoneForAuth(String(req.body?.phone || ''));
    if (nameRaw.length < 2 || nameRaw.length > 80) {
      return res.status(400).json({ error: 'অনুগ্রহ করে আপনার সঠিক নাম লিখুন (কমপক্ষে ২ অক্ষর)।' });
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return res.status(400).json({ error: 'অনুগ্রহ করে সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
    }
    const token = createPhoneCustomerToken(nameRaw, phone);
    return res.json({
      token,
      user: {
        uid: `phone:${phone}`,
        displayName: nameRaw,
        phone,
        method: 'phone',
      },
    });
  });

  // Authenticated customer order history (scoped to verified Google ID token OR signed Phone session token)
  app.get('/api/customer/orders', async (req: Request, res: Response) => {
    const customerToken = String(req.headers['x-customer-token'] || '').trim();
    const verified = await verifyCustomerToken(customerToken);
    if (!verified) {
      return res.status(401).json({
        error: 'অর্ডার তালিকা দেখতে অনুগ্রহ করে নাম ও নম্বর অথবা Google দিয়ে লগইন করুন।',
        requiresLogin: true,
      });
    }
    await ensureFreshFromFirestore();
    const verifiedEmailLower = verified.email ? verified.email.toLowerCase() : '';
    const verifiedPhone = verified.phone ? normalizeBdPhoneForAuth(verified.phone) : '';
    const mine = (db.orders || [])
      .filter((o: any) => {
        if (o.customerUid && o.customerUid === verified.uid) return true;
        if (verifiedEmailLower && o.customerEmail && String(o.customerEmail).toLowerCase() === verifiedEmailLower) {
          return true;
        }
        if (verifiedPhone && o.mobileNumber && normalizeBdPhoneForAuth(String(o.mobileNumber)) === verifiedPhone) {
          return true;
        }
        return false;
      })
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      )
      .map((o: any) => ({
        id: o.id,
        customerName: o.customerName,
        mobileNumber: o.mobileNumber,
        district: o.district,
        upazila: o.upazila,
        union: o.union,
        village: o.village,
        houseRoadAddress: o.houseRoadAddress,
        items: o.items,
        itemTotal: o.itemTotal,
        deliveryCharge: o.deliveryCharge,
        deliveryChargeType: o.deliveryChargeType,
        discountAmount: o.discountAmount,
        couponCode: o.couponCode,
        grandTotal: o.grandTotal,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        status: o.status,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
        statusHistory: o.statusHistory || [],
      }));
    res.json({ orders: mine });
  });

  app.post('/api/orders', async (req: Request, res: Response) => {
    const {
      luckyClaimToken: submittedLuckyToken,
      customerUid: _ignoreClientUid,
      customerEmail: _ignoreClientEmail,
      ...orderData
    } = req.body || {};

    // Always verify customer token if provided so order history tracks the owner even if login gating is off
    const customerTokenHeader = String(req.headers['x-customer-token'] || '').trim();
    const verifiedCustomer = customerTokenHeader ? await verifyCustomerToken(customerTokenHeader) : null;

    // Enforce customer login before ordering (browsing stays public!)
    const requireLogin = (db.settings as any)?.requireCustomerLogin !== false;
    if (requireLogin) {
      const adminBearer = req.headers.authorization?.replace('Bearer ', '').trim();
      const isAdminCaller = await verifyAdminSessionToken(adminBearer);
      if (!isAdminCaller && !verifiedCustomer) {
        return res.status(401).json({
          error: 'অর্ডার করতে অনুগ্রহ করে নাম ও মোবাইল নম্বর অথবা Google দিয়ে লগইন করুন।',
          requiresLogin: true,
        });
      }
    }

    // Duplicate-order guard (by idempotencyKey OR identical mobile + total + items within 15 seconds)
    const rawKey = typeof orderData.idempotencyKey === 'string' ? orderData.idempotencyKey.trim() : '';
    const cleanedMobile = String(orderData.mobileNumber || '').replace(/\D/g, '');
    const submittedGrandTotal = Number(orderData.grandTotal ?? orderData.totalAmount ?? 0);
    const itemsFingerprint = Array.isArray(orderData.items)
      ? orderData.items.map((it: any) => `${it.productId}:${it.quantity}:${it.selectedSize || ''}:${it.selectedColor || ''}`).join('|')
      : '';
    const nowMs = Date.now();
    const duplicateOrder = (db.orders || []).find((existing: any) => {
      if (rawKey && existing.idempotencyKey && existing.idempotencyKey === rawKey) return true;
      const existingMobile = String(existing.mobileNumber || '').replace(/\D/g, '');
      const createdMs = existing.createdAt ? new Date(existing.createdAt).getTime() : 0;
      if (
        cleanedMobile &&
        existingMobile === cleanedMobile &&
        Number(existing.grandTotal || 0) === submittedGrandTotal &&
        nowMs - createdMs >= 0 &&
        nowMs - createdMs <= 15000
      ) {
        const existingFp = Array.isArray(existing.items)
          ? existing.items.map((it: any) => `${it.productId}:${it.quantity}:${it.selectedSize || ''}:${it.selectedColor || ''}`).join('|')
          : '';
        if (existingFp === itemsFingerprint) return true;
      }
      return false;
    });
    if (duplicateOrder) {
      return res.status(200).json(duplicateOrder);
    }

    mutationEpoch += 1;
    db.orderSequence += 1;
    const orderId = orderData.id || `#SB${db.orderSequence}`;
    const cleanOrderId = String(orderId).replace(/^#/, '');
    const timestamp = orderData.createdAt || new Date().toISOString();

    // If winner applied their single-use Lucky Scratch Coupon, validate & redeem atomically
    if (
      orderData.couponCode &&
      db.luckyCoupon &&
      db.luckyCoupon.code &&
      String(orderData.couponCode).trim().toUpperCase() === db.luckyCoupon.code.toUpperCase()
    ) {
      if (
        db.luckyCoupon.isClaimed &&
        !db.luckyCoupon.isRedeemed &&
        submittedLuckyToken &&
        submittedLuckyToken === db.luckyCoupon.claimToken
      ) {
        db.luckyCoupon.isRedeemed = true;
        db.luckyCoupon.redeemedOrderId = orderId;
        db.luckyCoupon.updatedAt = timestamp;
        if (firestoreDb) {
          await setDoc(
            doc(firestoreDb, 'lucky_coupons', 'current'),
            sanitizeForFirestore(stripLuckySecretFields(db.luckyCoupon)),
            { merge: true }
          ).catch((e) => console.warn('Lucky coupon redeem firestore notice:', e));
        }
      }
    }

    const sanitizedItems = Array.isArray(orderData.items)
      ? orderData.items.map((item: any) => {
          let resolvedImage = '';
          if (item?.image && typeof item.image === 'string') {
            if (!item.image.startsWith('data:image') || item.image.length <= 45000) {
              resolvedImage = item.image;
            }
          }
          if (!resolvedImage && item?.productId) {
            const matchedProd = (db.products || []).find((p: any) => p.id === item.productId);
            const fallbackImg = matchedProd?.images?.[0];
            if (typeof fallbackImg === 'string' && (!fallbackImg.startsWith('data:image') || fallbackImg.length <= 45000)) {
              resolvedImage = fallbackImg;
            }
          }
          return {
            ...item,
            image: resolvedImage,
            ...(item.selectedSize ? { selectedSize: String(item.selectedSize).trim() } : {}),
            ...(item.selectedColor ? { selectedColor: String(item.selectedColor).trim() } : {}),
          };
        })
      : [];

    const normalizedCustomerName =
      typeof orderData.customerName === 'string' && orderData.customerName.trim()
        ? orderData.customerName.trim().slice(0, 250)
        : 'সম্মানিত ক্রেতা';
    const rawGrandTotal = Number(orderData.grandTotal ?? orderData.totalAmount ?? 0);
    const normalizedGrandTotal = Number.isFinite(rawGrandTotal) && rawGrandTotal >= 0 ? rawGrandTotal : 0;

    const newOrder = {
      ...orderData,
      id: orderId,
      customerName: normalizedCustomerName,
      grandTotal: normalizedGrandTotal,
      items: sanitizedItems,
      transactionId: typeof orderData.transactionId === 'string' ? orderData.transactionId.trim().toUpperCase() : '',
      paymentSenderNumber: typeof orderData.paymentSenderNumber === 'string' ? orderData.paymentSenderNumber.trim() : '',
      status: 'Pending',
      paymentStatus: 'Pending',
      viewedByAdmin: false,
      ...(verifiedCustomer ? { customerUid: verifiedCustomer.uid } : {}),
      ...(verifiedCustomer?.email ? { customerEmail: verifiedCustomer.email } : {}),
      ...(rawKey ? { idempotencyKey: rawKey } : {}),
      createdAt: timestamp,
      updatedAt: timestamp,
      statusHistory: [
        {
          status: 'Pending',
          timestamp,
          note: 'অর্ডারটি সফলভাবে জমা হয়েছে। অ্যাডমিন পর্যালোচনায় রয়েছে।',
        },
      ],
    };

    if (firestoreDb) {
      try {
        const orderRef = doc(firestoreDb, 'orders', cleanOrderId);
        await setDoc(orderRef, sanitizeForFirestore(newOrder), { merge: true });
      } catch (e) {
        console.error('Firestore order post err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে অর্ডার সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।' });
      }
    }

    // Create instant Admin Notification for this order
    const orderNotif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'order',
      title: `🔔 নতুন অর্ডার ${orderId}`,
      message: `${normalizedCustomerName} (${orderData.mobileNumber || ''}) — ৳${normalizedGrandTotal} (${sanitizedItems.map((i: any) => `${i.productNameBn}×${i.quantity}`).join(', ')})`,
      orderId,
      read: false,
      createdAt: timestamp,
    };
    db.adminNotifications = [orderNotif, ...(db.adminNotifications || [])].slice(0, 150);
    if (firestoreDb) {
      setDoc(doc(firestoreDb, 'admin_notifications', orderNotif.id), sanitizeForFirestore(orderNotif)).catch(() => {});
    }

    // Snapshot purchase cost privately for admin profit reports & auto-deduct stock
    let totalCost = 0;
    const itemCosts: Record<string, number> = {};
    if (Array.isArray(sanitizedItems)) {
      for (const item of sanitizedItems) {
        const qty = Number(item.quantity) || 1;
        const unitCost = Number(db.productCosts?.[String(item.productId)] ?? 0);
        if (unitCost > 0) {
          itemCosts[String(item.productId)] = unitCost;
          totalCost += unitCost * qty;
        }
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod && prod.stockQuantity > 0) {
          prod.stockQuantity = Math.max(0, prod.stockQuantity - qty);
          if (firestoreDb) {
            setDoc(doc(firestoreDb, 'products', prod.id), { stockQuantity: prod.stockQuantity, updatedAt: new Date().toISOString() }, { merge: true }).catch(() => {});
          }
          if (prod.stockQuantity <= 5) {
            const stockNotif = {
              id: `notif-stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: 'stock',
              title: prod.stockQuantity === 0 ? `⚠️ স্টক শেষ: ${prod.nameBn}` : `📉 কম স্টক সতর্কতা: ${prod.nameBn}`,
              message: `বর্তমান স্টক মাত্র ${prod.stockQuantity} ${prod.unit || 'পিস'} বাকি আছে।`,
              productId: prod.id,
              read: false,
              createdAt: new Date().toISOString(),
            };
            db.adminNotifications = [stockNotif, ...(db.adminNotifications || [])].slice(0, 150);
            if (firestoreDb) {
              setDoc(doc(firestoreDb, 'admin_notifications', stockNotif.id), sanitizeForFirestore(stockNotif)).catch(() => {});
            }
          }
        }
      }
    }

    if (totalCost > 0 || Object.keys(itemCosts).length > 0) {
      db.orderCosts[cleanOrderId] = { totalCost, itemCosts };
      if (firestoreDb) {
        setDoc(
          doc(firestoreDb, 'admin_order_costs', cleanOrderId),
          sanitizeForFirestore({ orderId: cleanOrderId, totalCost, itemCosts, updatedAt: timestamp }),
          { merge: true }
        ).catch(() => {});
      }
    }

    db.orders = [newOrder, ...db.orders.filter((o) => String(o.id).replace(/^#/, '') !== cleanOrderId)];
    saveDatabase(db);
    await bumpSyncMeta('order_create');

    res.status(201).json(newOrder);
  });

  // Admin verifies bKash / Nagad / COD payment via TrxID (Protected)
  app.put('/api/orders/:id/payment', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { paymentStatus, note } = req.body;
    if (!['Pending', 'Paid', 'Failed'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'সঠিক পেমেন্ট স্ট্যাটাস নির্বাচন করুন (Paid, Failed, Pending)' });
    }
    const rawId = decodeURIComponent(req.params.id || '').trim();
    const cleanId = rawId.replace(/^#/, '');

    let order = db.orders.find(
      (o) => o.id === rawId || (o.id || '').replace(/^#/, '') === cleanId
    );
    if (!order && firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'orders', cleanId));
        if (snap.exists()) {
          const remoteOrder = snap.data();
          order = { ...remoteOrder, id: remoteOrder.id || `#${snap.id}` };
          db.orders = [order, ...db.orders.filter((o) => String(o.id).replace(/^#/, '') !== cleanId)];
        }
      } catch (e) {
        console.warn('Firestore payment fetch err:', e);
      }
    }
    if (!order) {
      return res.status(404).json({ error: 'অর্ডারটি পাওয়া যায়নি।' });
    }

    const now = new Date().toISOString();
    order.paymentStatus = paymentStatus;
    order.updatedAt = now;
    if (paymentStatus === 'Paid') {
      order.paymentVerifiedAt = now;
    }
    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }
    order.statusHistory.push({
      status: order.status || 'Pending',
      timestamp: now,
      note:
        note ||
        (paymentStatus === 'Paid'
          ? `পেমেন্ট যাচাইকৃত ✓ (${order.paymentMethod}${order.transactionId ? ` TrxID: ${order.transactionId}` : ''})`
          : paymentStatus === 'Failed'
          ? `পেমেন্ট অগ্রহণযোগ্য/ব্যর্থ চিহ্নিত (${order.paymentMethod}${order.transactionId ? ` TrxID: ${order.transactionId}` : ''})`
          : 'পেমেন্ট স্ট্যাটাস পেন্ডিং করা হয়েছে'),
    });

    if (firestoreDb) {
      try {
        const targetCleanId = (order.id || cleanId).replace(/^#/, '');
        await setDoc(doc(firestoreDb, 'orders', targetCleanId), sanitizeForFirestore(order), { merge: true });
      } catch (e) {
        console.error('Firestore payment update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে পেমেন্ট স্ট্যাটাস আপডেট করা যায়নি।' });
      }
    }

    saveDatabase(db);
    await bumpSyncMeta('order_payment');
    res.json(order);
  });

  // Admin updates order status (Protected)
  app.put('/api/orders/:id/status', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { status, cancellationReason, cancellationNotes, paymentStatus } = req.body;
    const rawId = decodeURIComponent(req.params.id || '').trim();
    const cleanId = rawId.replace(/^#/, '');
    const bodyId = (req.body.orderId || '').replace(/^#/, '');
    const lookupCleanId = cleanId || bodyId;

    let order = db.orders.find(
      (o) =>
        o.id === rawId ||
        (o.id || '').replace(/^#/, '') === cleanId ||
        (bodyId && (o.id || '').replace(/^#/, '') === bodyId)
    );

    // Fetch authoritative order from Firestore before deciding it doesn't exist (prevents empty-items overwrite!)
    if (!order && firestoreDb && lookupCleanId) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'orders', lookupCleanId));
        if (snap.exists()) {
          const remoteOrder = snap.data();
          order = { ...remoteOrder, id: remoteOrder.id || `#${snap.id}` };
          db.orders = [order, ...db.orders.filter((o) => String(o.id).replace(/^#/, '') !== lookupCleanId)];
        }
      } catch (e) {
        console.warn('Firestore order fetch before status update err:', e);
      }
    }

    if (!order) {
      return res.status(404).json({ error: 'অর্ডারটি খুঁজে পাওয়া যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।' });
    }

    const now = new Date().toISOString();
    order.status = status || order.status;
    order.updatedAt = now;
    order.viewedByAdmin = true;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    if (status === 'Cancelled') {
      order.cancellationReason = cancellationReason || 'অ্যাডমিন কর্তৃক বাতিল করা হয়েছে';
      order.cancellationNotes = cancellationNotes || '';
    }

    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }

    const statusNotes: Record<string, string> = {
      Confirmed: 'অর্ডারটি অ্যাডমিন কর্তৃক কনফার্ম করা হয়েছে।',
      Processing: 'পণ্য প্রস্তুত ও প্রসেসিং চলছে।',
      Packed: 'পণ্য প্যাক করা হয়েছে, শীঘ্রই ডেলিভারির জন্য বের হবে।',
      'Out for Delivery': 'ডেলিভারি রাইডার আপনার ঠিকানায় রওনা হয়েছে।',
      Delivered: 'অর্ডার সফলভাবে ডেলিভারি সম্পন্ন হয়েছে। ধন্যবাদ!',
      Cancelled: `অর্ডার বাতিল: ${cancellationReason || ''} ${cancellationNotes || ''}`,
      Returned: 'অর্ডারটি রিটার্ন হিসেবে চিহ্নিত হয়েছে।',
    };

    order.statusHistory.push({
      status: order.status,
      timestamp: now,
      note: statusNotes[order.status] || `স্ট্যাটাস পরিবর্তন: ${order.status}`,
    });

    // Mark matching notifications as read
    const targetDisplayId = order.id || `#${lookupCleanId}`;
    for (const n of db.adminNotifications || []) {
      if (n.orderId && (n.orderId === targetDisplayId || n.orderId.replace(/^#/, '') === lookupCleanId) && !n.read) {
        n.read = true;
        if (firestoreDb) {
          setDoc(doc(firestoreDb, 'admin_notifications', n.id), { read: true }, { merge: true }).catch(() => {});
        }
      }
    }

    if (firestoreDb) {
      try {
        const targetCleanId = (order.id || lookupCleanId).replace(/^#/, '');
        const orderRef = doc(firestoreDb, 'orders', targetCleanId);
        await setDoc(orderRef, sanitizeForFirestore(order), { merge: true });
      } catch (e) {
        console.error('Firestore order status update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে অর্ডার স্ট্যাটাস আপডেট করা যায়নি।' });
      }
    }

    saveDatabase(db);
    await bumpSyncMeta('order_status');
    res.json(order);
  });

  app.put('/api/orders/:id/view', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const rawId = decodeURIComponent(req.params.id || '').trim();
    const cleanId = rawId.replace(/^#/, '');
    const order = db.orders.find((o) => o.id === rawId || (o.id || '').replace(/^#/, '') === cleanId);
    if (!order) {
      return res.status(404).json({ error: 'অর্ডারটি খুঁজে পাওয়া যায়নি।' });
    }
    order.viewedByAdmin = true;
    order.updatedAt = new Date().toISOString();
    for (const n of db.adminNotifications || []) {
      if (n.orderId && (n.orderId === rawId || n.orderId.replace(/^#/, '') === cleanId) && !n.read) {
        n.read = true;
        if (firestoreDb) {
          setDoc(doc(firestoreDb, 'admin_notifications', n.id), { read: true }, { merge: true }).catch(() => {});
        }
      }
    }
    if (firestoreDb) {
      await setDoc(doc(firestoreDb, 'orders', cleanId), { viewedByAdmin: true, updatedAt: order.updatedAt }, { merge: true }).catch(() => {});
    }
    saveDatabase(db);
    await bumpSyncMeta('order_view');
    res.json(order);
  });

  app.delete('/api/orders/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const rawId = decodeURIComponent(req.params.id || '').trim();
    const cleanId = rawId.replace(/^#/, '');
    const beforeCount = db.orders.length;

    if (firestoreDb) {
      try {
        const orderRef = doc(firestoreDb, 'orders', cleanId);
        await deleteDoc(orderRef);
        await deleteDoc(doc(firestoreDb, 'admin_order_costs', cleanId)).catch(() => {});
      } catch (e) {
        console.error('Firestore order delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে অর্ডার মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }

    delete db.orderCosts[cleanId];
    db.orders = db.orders.filter(
      (o) => o.id !== rawId && (o.id || '').replace(/^#/, '') !== cleanId
    );
    saveDatabase(db);
    await bumpSyncMeta('order_delete');

    res.json({ success: true, deleted: beforeCount - db.orders.length, remaining: db.orders.length });
  });

  // Messages (Direct Live Chat)
  app.get('/api/messages', (_req: Request, res: Response) => {
    res.json(db.messages);
  });

  app.post('/api/messages', async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { sender, customerName, customerPhone, text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    const newMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sender: sender || 'customer',
      customerName: customerName || 'সাধারণ ক্রেতা',
      customerPhone: customerPhone || '',
      text: text.trim(),
      timestamp: new Date().toISOString(),
      read: sender === 'admin',
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'messages', newMessage.id), sanitizeForFirestore(newMessage));
      } catch (e) {
        console.error('Firestore message post err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে মেসেজ পাঠানো যায়নি।' });
      }
    }
    db.messages.push(newMessage);
    saveDatabase(db);
    await bumpSyncMeta('message_create');
    res.status(201).json(newMessage);
  });

  app.delete('/api/messages/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Message ID is required' });
    }
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'messages', id));
      } catch (e) {
        console.error('Firestore message delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে মেসেজ মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }
    db.messages = (db.messages || []).filter((m) => String(m.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('message_delete');
    res.json({ success: true, messages: db.messages });
  });

  app.delete('/api/messages', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    if (firestoreDb) {
      try {
        const msgSnap = await getDocs(collection(firestoreDb, 'messages'));
        for (const d of msgSnap.docs) {
          await deleteDoc(doc(firestoreDb, 'messages', d.id));
        }
      } catch (e) {
        console.error('Firestore clear messages err:', e);
        return res.status(500).json({ error: 'মেসেজ ইনবক্স খালি করতে ব্যর্থ হয়েছে।' });
      }
    }
    db.messages = [];
    saveDatabase(db);
    await bumpSyncMeta('message_clear');
    res.json({ success: true, messages: [] });
  });

  // Settings (Protected Admin Update)
  app.get('/api/settings', (_req: Request, res: Response) => {
    const rawPublicSettings = stripSecretSettings(db.settings);
    res.json({
      ...rawPublicSettings,
      customDomainUrl: rawPublicSettings.customDomainUrl || 'https://tinyurl.com/Sundarbanbd',
    });
  });

  app.put('/api/settings', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const {
      adminPassword: _ignoredAdminPw,
      riderPassword: _ignoredRiderPw,
      riderPasswordUpdatedAt: _ignoredRiderPwAt,
      riderSessionsInvalidatedBefore: _ignoredInv,
      riderAccounts: _ignoredRiderAccounts,
      ...safeBody
    } = req.body || {};

    let remoteExisting: Record<string, any> = {};
    const hasLocalSecrets = Boolean(
      (db.settings as any)?.adminPassword && Array.isArray((db.settings as any)?.riderAccounts)
    );
    if (firestoreDb && !hasLocalSecrets) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'settings', 'general'));
        if (snap.exists()) {
          remoteExisting = snap.data() || {};
        }
      } catch {}
    }

    const existingPw = (db.settings as any)?.adminPassword || remoteExisting.adminPassword;
    const existingRiderPw = (db.settings as any)?.riderPassword || remoteExisting.riderPassword;
    const existingRiderPwAt =
      (db.settings as any)?.riderPasswordUpdatedAt || remoteExisting.riderPasswordUpdatedAt;
    const existingInv =
      (db.settings as any)?.riderSessionsInvalidatedBefore || remoteExisting.riderSessionsInvalidatedBefore;
    const existingRiderAccounts = Array.isArray((db.settings as any)?.riderAccounts)
      ? (db.settings as any).riderAccounts
      : Array.isArray(remoteExisting.riderAccounts)
      ? remoteExisting.riderAccounts
      : [];
    db.settings = {
      ...remoteExisting,
      ...db.settings,
      ...safeBody,
      updatedAt: new Date().toISOString(),
      ...(existingPw ? { adminPassword: existingPw } : {}),
      ...(existingRiderPw ? { riderPassword: existingRiderPw } : {}),
      ...(existingRiderPwAt ? { riderPasswordUpdatedAt: existingRiderPwAt } : {}),
      ...(existingInv ? { riderSessionsInvalidatedBefore: existingInv } : {}),
      riderAccounts: existingRiderAccounts,
    };

    if (firestoreDb) {
      try {
        const settingsRef = doc(firestoreDb, 'settings', 'general');
        await setDoc(settingsRef, sanitizeForFirestore(db.settings), { merge: true });
      } catch (e) {
        console.error('Firestore settings put err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে সেটিংস সংরক্ষণ করা যায়নি।' });
      }
    }

    saveDatabase(db);
    res.json(stripSecretSettings(db.settings));
    void bumpSyncMeta('settings_update').catch(() => {});
  });

  // FAQ Manager for AI Shopping Assistant (Protected Admin Operations)
  app.get('/api/faq', (_req: Request, res: Response) => {
    res.json(db.faqList);
  });

  app.post('/api/faq', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { question, answer, category, priority } = req.body;
    if (!question || !answer) {
      return res.status(400).json({ error: 'Question and answer are required' });
    }
    const newFaq = {
      id: `faq-${Date.now()}`,
      question: question.trim(),
      answer: answer.trim(),
      category: category || 'General',
      priority: Number(priority) || 0,
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'faq', newFaq.id), sanitizeForFirestore(newFaq));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { faqSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore faq create err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে প্রশ্নোত্তর সংরক্ষণ করা যায়নি।' });
      }
    }
    db.faqList.push(newFaq);
    saveDatabase(db);
    await bumpSyncMeta('faq_create');
    res.status(201).json(newFaq);
  });

  app.put('/api/faq/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    let index = db.faqList.findIndex((f) => String(f.id).trim() === id);
    if (index === -1 && firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'faq', id));
        if (snap.exists()) {
          db.faqList.push({ ...snap.data(), id: snap.id });
          index = db.faqList.length - 1;
        }
      } catch {}
    }
    if (index === -1) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    const updatedFaq = {
      ...db.faqList[index],
      ...req.body,
      id,
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'faq', id), sanitizeForFirestore(updatedFaq), { merge: true });
      } catch (e) {
        console.error('Firestore faq put err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে প্রশ্নোত্তর আপডেট করা যায়নি।' });
      }
    }
    db.faqList[index] = updatedFaq;
    saveDatabase(db);
    await bumpSyncMeta('faq_update');
    res.json(updatedFaq);
  });

  app.delete('/api/faq/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'FAQ ID is required' });
    }
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'faq', id));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { faqSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore faq delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে প্রশ্নোত্তর মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }
    db.faqList = db.faqList.filter((f) => String(f.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('faq_delete');
    res.json({ success: true, faqList: db.faqList });
  });

  // Lucky Scratch-Off Coupon System (1 Active Coupon, Strict 1 Winner Only, Live Sync)
  app.get('/api/lucky-coupon', (_req: Request, res: Response) => {
    res.json({ luckyCoupon: stripLuckySecretFields(db.luckyCoupon) });
  });

  app.get('/api/admin/lucky-coupon', checkAdminToken, (_req: Request, res: Response) => {
    res.json({ luckyCoupon: db.luckyCoupon || null });
  });

  app.post('/api/lucky-coupon/claim', async (req: Request, res: Response) => {
    const { claimerName, claimerPhone } = req.body || {};
    const trimmedName = String(claimerName || '').trim();
    const trimmedPhone = String(claimerPhone || '').trim();

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({ won: false, error: 'কুপন পেতে আপনার নাম লিখুন।' });
    }

    if (!db.luckyCoupon || !db.luckyCoupon.active) {
      return res.status(404).json({
        won: false,
        error: 'এই মুহূর্তে কোনো ভাগ্য কুপন চালু নেই।',
        luckyCoupon: stripLuckySecretFields(db.luckyCoupon),
      });
    }

    // Synchronous atomic check & lock in single-threaded Node event loop before any await!
    if (db.luckyCoupon.isClaimed) {
      return res.status(409).json({
        won: false,
        alreadyClaimed: true,
        error: `দুঃখিত! আজকের একমাত্র কুপনটি ইতিমধ্যেই "${db.luckyCoupon.claimedByName || 'অন্য একজন ক্রেতা'}" জিতে নিয়েছেন!`,
        luckyCoupon: stripLuckySecretFields(db.luckyCoupon),
      });
    }

    const now = new Date().toISOString();
    const claimToken = `lck-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;

    // Claim lock immediately before awaiting disk/cloud writes
    db.luckyCoupon = {
      ...db.luckyCoupon,
      isClaimed: true,
      claimedByName: trimmedName,
      claimedByPhone: trimmedPhone,
      claimedAt: now,
      claimToken,
      updatedAt: now,
    };
    saveDatabase(db);

    if (firestoreDb) {
      try {
        await setDoc(
          doc(firestoreDb, 'lucky_coupons', 'current'),
          sanitizeForFirestore(stripLuckySecretFields(db.luckyCoupon))
        );
        await setDoc(
          doc(firestoreDb, 'admin_lucky_secrets', 'current'),
          sanitizeForFirestore({
            id: db.luckyCoupon.id,
            code: db.luckyCoupon.code,
            claimToken,
            claimedByPhone: trimmedPhone,
          })
        );
        await setDoc(doc(firestoreDb, 'settings', 'general'), { luckySeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.warn('Firestore lucky claim sync notice:', e);
      }
    }
    await bumpSyncMeta('lucky_claim');

    return res.json({
      won: true,
      code: db.luckyCoupon.code,
      claimToken,
      luckyCoupon: stripLuckySecretFields(db.luckyCoupon),
    });
  });

  app.post('/api/admin/lucky-coupon', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const {
      title,
      subtitle,
      code,
      discountType,
      discountValue,
      minOrder,
      active,
      resetRound,
    } = req.body || {};

    if (!code || !String(code).trim()) {
      return res.status(400).json({ error: 'কুপন কোড লিখুন।' });
    }
    const cleanCode = String(code).trim().toUpperCase();
    const now = new Date().toISOString();
    const shouldReset = resetRound !== false || !db.luckyCoupon;

    const nextLucky: LuckyCouponServerRecord = {
      id: shouldReset ? `lucky-${Date.now()}` : db.luckyCoupon!.id,
      title: String(title || '🎁 আজকের ভাগ্য কুপন — শুধু ১ জন বিজয়ী!').trim(),
      subtitle: String(
        subtitle || 'আঙুল দিয়ে ঘষে দেখুন! সবার আগে যিনি ঘষবেন একমাত্র তিনিই কুপনটি পাবেন।'
      ).trim(),
      code: cleanCode,
      discountType: discountType === 'percentage' ? 'percentage' : 'fixed',
      discountValue: Math.max(1, Number(discountValue) || 50),
      minOrder: Math.max(0, Number(minOrder) || 0),
      active: active !== false,
      isClaimed: shouldReset ? false : Boolean(db.luckyCoupon?.isClaimed),
      claimedByName: shouldReset ? '' : db.luckyCoupon?.claimedByName || '',
      claimedByPhone: shouldReset ? '' : db.luckyCoupon?.claimedByPhone || '',
      claimedAt: shouldReset ? '' : db.luckyCoupon?.claimedAt || '',
      claimToken: shouldReset ? '' : db.luckyCoupon?.claimToken || '',
      isRedeemed: shouldReset ? false : Boolean(db.luckyCoupon?.isRedeemed),
      redeemedOrderId: shouldReset ? '' : db.luckyCoupon?.redeemedOrderId || '',
      createdAt: shouldReset ? now : db.luckyCoupon?.createdAt || now,
      updatedAt: now,
    };

    db.luckyCoupon = nextLucky;
    saveDatabase(db);

    if (firestoreDb) {
      try {
        await setDoc(
          doc(firestoreDb, 'lucky_coupons', 'current'),
          sanitizeForFirestore(stripLuckySecretFields(nextLucky))
        );
        await setDoc(
          doc(firestoreDb, 'admin_lucky_secrets', 'current'),
          sanitizeForFirestore({
            id: nextLucky.id,
            code: nextLucky.code,
            claimToken: nextLucky.claimToken || '',
            claimedByPhone: nextLucky.claimedByPhone || '',
          })
        );
        await setDoc(doc(firestoreDb, 'settings', 'general'), { luckySeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore lucky save err:', e);
        return res.status(500).json({ error: 'ভাগ্য কুপন ক্লাউড ডাটাবেজে সংরক্ষণ করা যায়নি।' });
      }
    }
    await bumpSyncMeta('lucky_save');

    res.json({ luckyCoupon: nextLucky });
  });

  app.delete('/api/admin/lucky-coupon', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'lucky_coupons', 'current'));
        await deleteDoc(doc(firestoreDb, 'admin_lucky_secrets', 'current')).catch(() => {});
        await setDoc(doc(firestoreDb, 'settings', 'general'), { luckySeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore lucky delete err:', e);
        return res.status(500).json({ error: 'ভাগ্য কুপন ক্লাউড ডাটাবেজ থেকে মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }
    db.luckyCoupon = null;
    saveDatabase(db);
    await bumpSyncMeta('lucky_delete');
    res.json({ success: true, luckyCoupon: null });
  });

  // Future Multi-Vendor Seller System
  app.get('/api/sellers', (_req: Request, res: Response) => {
    res.json(db.sellers);
  });

  app.post('/api/sellers/register', async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { shopName, ownerName, phone, address, logoUrl } = req.body;
    if (!shopName || !phone) {
      return res.status(400).json({ error: 'Shop name and phone are required' });
    }
    const newSeller = {
      id: `seller-${Date.now()}`,
      shopName,
      ownerName: ownerName || shopName,
      phone,
      address: address || 'পাইকগাছা, খুলনা',
      logoUrl: logoUrl || '',
      status: 'pending',
      commissionRate: 5,
      createdAt: new Date().toISOString(),
    };
    if (firestoreDb) {
      await setDoc(doc(firestoreDb, 'sellers', newSeller.id), sanitizeForFirestore(newSeller)).catch(() => {});
    }
    db.sellers.push(newSeller);
    saveDatabase(db);
    await bumpSyncMeta('seller_register');
    res.status(201).json(newSeller);
  });

  app.put('/api/sellers/:id/status', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    const { status } = req.body;
    const seller = db.sellers.find((s) => String(s.id).trim() === id);
    if (!seller) {
      return res.status(404).json({ error: 'Seller not found' });
    }
    seller.status = status;
    if (firestoreDb) {
      await setDoc(doc(firestoreDb, 'sellers', id), sanitizeForFirestore(seller), { merge: true }).catch(() => {});
    }
    saveDatabase(db);
    await bumpSyncMeta('seller_status');
    res.json(seller);
  });

  app.delete('/api/sellers/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'sellers', id));
      } catch (e) {
        console.error('Firestore seller delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে সেলার মুছে ফেলতে ব্যর্থ হয়েছে।' });
      }
    }
    db.sellers = (db.sellers || []).filter((s) => String(s.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('seller_delete');
    res.json({ success: true, sellers: db.sellers });
  });

  // Banner Management System (CRUD + Order Control)
  app.get('/api/offer-banners', (_req: Request, res: Response) => {
    res.json(db.offerBanners || []);
  });

  app.post('/api/offer-banners', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const b = req.body || {};
    if (!b.imageUrl || typeof b.imageUrl !== 'string') {
      return res.status(400).json({ error: 'ব্যানারের ছবি অবশ্যই দিতে হবে।' });
    }
    const now = new Date().toISOString();
    const newBanner = {
      id: b.id || `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: String(b.title || '').trim(),
      subtitle: String(b.subtitle || '').trim(),
      imageUrl: b.imageUrl.trim(),
      ctaText: String(b.ctaText || 'অফার দেখুন').trim(),
      linkedOfferId: b.linkedOfferId ? String(b.linkedOfferId).trim() : '',
      targetCategory: b.targetCategory ? String(b.targetCategory).trim() : '',
      sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : (db.offerBanners?.length || 0) + 1,
      active: b.active !== false,
      autoSlideSec: Math.max(2, Number(b.autoSlideSec) || 5),
      createdAt: b.createdAt || now,
      updatedAt: now,
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'offer_banners', newBanner.id), sanitizeForFirestore(newBanner));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { offerBannersSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore banner create err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে ব্যানার সেভ করা যায়নি।' });
      }
    }
    db.offerBanners = [...(db.offerBanners || []).filter((x) => x.id !== newBanner.id), newBanner]
      .sort((a, b2) => (Number(a.sortOrder) || 0) - (Number(b2.sortOrder) || 0));
    saveDatabase(db);
    await bumpSyncMeta('banner_create');
    res.status(201).json(newBanner);
  });

  app.put('/api/offer-banners/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    const index = (db.offerBanners || []).findIndex((x) => String(x.id).trim() === id);
    if (index === -1) {
      return res.status(404).json({ error: 'ব্যানার পাওয়া যায়নি।' });
    }
    const updatedBanner = {
      ...db.offerBanners[index],
      ...(req.body || {}),
      id,
      updatedAt: new Date().toISOString(),
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'offer_banners', id), sanitizeForFirestore(updatedBanner), { merge: true });
      } catch (e) {
        console.error('Firestore banner update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে ব্যানার আপডেট করা যায়নি।' });
      }
    }
    db.offerBanners[index] = updatedBanner;
    db.offerBanners.sort((a, b2) => (Number(a.sortOrder) || 0) - (Number(b2.sortOrder) || 0));
    saveDatabase(db);
    await bumpSyncMeta('banner_update');
    res.json(updatedBanner);
  });

  app.delete('/api/offer-banners/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Banner ID is required' });
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'offer_banners', id));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { offerBannersSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore banner delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে ব্যানার মুছে ফেলা যায়নি।' });
      }
    }
    db.offerBanners = (db.offerBanners || []).filter((x) => String(x.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('banner_delete');
    res.json({ success: true, offerBanners: db.offerBanners });
  });

  // Offer Management System (Multiple Promotional Offers + ON/OFF Live Switch)
  app.get('/api/offers', (_req: Request, res: Response) => {
    res.json(db.offers || []);
  });

  app.post('/api/offers', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const o = req.body || {};
    if (!o.title || !String(o.title).trim()) {
      return res.status(400).json({ error: 'অফারের নাম লিখুন।' });
    }
    const now = new Date().toISOString();
    const newOffer = {
      id: o.id || `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: String(o.title).trim(),
      subtitle: String(o.subtitle || '').trim(),
      description: String(o.description || '').trim(),
      badgeText: String(o.badgeText || 'বিশেষ অফার').trim(),
      imageUrl: String(o.imageUrl || '').trim(),
      offerPrice: o.offerPrice !== undefined && o.offerPrice !== '' ? Number(o.offerPrice) : undefined,
      regularPrice: o.regularPrice !== undefined && o.regularPrice !== '' ? Number(o.regularPrice) : undefined,
      discountPercent: o.discountPercent !== undefined && o.discountPercent !== '' ? Number(o.discountPercent) : undefined,
      productIds: Array.isArray(o.productIds) ? o.productIds.map((pid: any) => String(pid).trim()).filter(Boolean) : [],
      active: o.active !== false,
      sortOrder: Number.isFinite(Number(o.sortOrder)) ? Number(o.sortOrder) : (db.offers?.length || 0) + 1,
      validUntil: o.validUntil || '',
      createdAt: o.createdAt || now,
      updatedAt: now,
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'offers', newOffer.id), sanitizeForFirestore(newOffer));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { offersSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore offer create err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে অফার সেভ করা যায়নি।' });
      }
    }
    db.offers = [...(db.offers || []).filter((x) => x.id !== newOffer.id), newOffer]
      .sort((a, b2) => (Number(a.sortOrder) || 0) - (Number(b2.sortOrder) || 0));
    saveDatabase(db);
    await bumpSyncMeta('offer_create');
    res.status(201).json(newOffer);
  });

  app.put('/api/offers/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    const index = (db.offers || []).findIndex((x) => String(x.id).trim() === id);
    if (index === -1) {
      return res.status(404).json({ error: 'অফার পাওয়া যায়নি।' });
    }
    const body = req.body || {};
    const updatedOffer = {
      ...db.offers[index],
      ...body,
      id,
      ...(Array.isArray(body.productIds) ? { productIds: body.productIds.map((pid: any) => String(pid).trim()).filter(Boolean) } : {}),
      updatedAt: new Date().toISOString(),
    };
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'offers', id), sanitizeForFirestore(updatedOffer), { merge: true });
      } catch (e) {
        console.error('Firestore offer update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে অফার আপডেট করা যায়নি।' });
      }
    }
    db.offers[index] = updatedOffer;
    db.offers.sort((a, b2) => (Number(a.sortOrder) || 0) - (Number(b2.sortOrder) || 0));
    saveDatabase(db);
    await bumpSyncMeta('offer_update');
    res.json(updatedOffer);
  });

  app.delete('/api/offers/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Offer ID is required' });
    if (firestoreDb) {
      try {
        await deleteDoc(doc(firestoreDb, 'offers', id));
        await setDoc(doc(firestoreDb, 'settings', 'general'), { offersSeeded: true }, { merge: true }).catch(() => {});
      } catch (e) {
        console.error('Firestore offer delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে অফার মুছে ফেলা যায়নি।' });
      }
    }
    db.offers = (db.offers || []).filter((x) => String(x.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('offer_delete');
    res.json({ success: true, offers: db.offers });
  });

  // Admin Notification Center Endpoints
  app.get('/api/notifications', (_req: Request, res: Response) => {
    res.json(db.adminNotifications || []);
  });

  app.put('/api/notifications/read-all', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    for (const n of db.adminNotifications || []) {
      if (!n.read) {
        n.read = true;
        if (firestoreDb) {
          setDoc(doc(firestoreDb, 'admin_notifications', n.id), { read: true }, { merge: true }).catch(() => {});
        }
      }
    }
    saveDatabase(db);
    await bumpSyncMeta('notifications_read_all');
    res.json({ success: true, notifications: db.adminNotifications || [] });
  });

  app.put('/api/notifications/:id/read', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    const target = (db.adminNotifications || []).find((n) => String(n.id).trim() === id);
    if (!target) return res.status(404).json({ error: 'নোটিফিকেশন পাওয়া যায়নি।' });
    target.read = true;
    if (firestoreDb) {
      await setDoc(doc(firestoreDb, 'admin_notifications', id), { read: true }, { merge: true }).catch(() => {});
    }
    saveDatabase(db);
    await bumpSyncMeta('notification_read');
    res.json(target);
  });

  app.delete('/api/notifications/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim();
    if (firestoreDb) {
      await deleteDoc(doc(firestoreDb, 'admin_notifications', id)).catch(() => {});
    }
    db.adminNotifications = (db.adminNotifications || []).filter((n) => String(n.id).trim() !== id);
    saveDatabase(db);
    await bumpSyncMeta('notification_delete');
    res.json({ success: true });
  });

  app.delete('/api/notifications', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'admin_notifications'));
        for (const d of snap.docs) {
          await deleteDoc(doc(firestoreDb, 'admin_notifications', d.id)).catch(() => {});
        }
      } catch {}
    }
    db.adminNotifications = [];
    saveDatabase(db);
    await bumpSyncMeta('notifications_clear');
    res.json({ success: true });
  });

  // ===================== DYNAMIC SERVICES CRUD (NO CODE NEEDED) =====================
  app.get('/api/services', (_req: Request, res: Response) => {
    res.json(db.services || []);
  });

  const persistServiceRegistry = async () => {
    if (!firestoreDb) return;
    const ids = (db.services || []).map((s) => String(s.id || '').trim()).filter(Boolean);
    await setDoc(
      doc(firestoreDb, 'settings', 'svc_registry'),
      { ids, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  };

  app.post('/api/services', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const s = req.body || {};
    const title = String(s.title || '').trim().slice(0, 180);
    if (!title) {
      return res.status(400).json({ error: 'সার্ভিসের নাম লিখুন।' });
    }
    const cleanImages = Array.isArray(s.images)
      ? s.images.map((img: any) => sanitizeServiceUrl(img)).filter(Boolean).slice(0, 6)
      : [];
    const now = new Date().toISOString();
    const safeId = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const newService = {
      id: safeId,
      title,
      description: String(s.description || '').trim().slice(0, 2000),
      priceNote: String(s.priceNote || '').trim().slice(0, 120),
      images: cleanImages,
      whatsappNumber: String(s.whatsappNumber || '').trim().slice(0, 40),
      whatsappMessage: String(s.whatsappMessage || '').trim().slice(0, 400),
      phoneNumber: String(s.phoneNumber || '').trim().slice(0, 40),
      facebookUrl: sanitizeServiceLink(s.facebookUrl).slice(0, 400),
      whatsappLabel: String(s.whatsappLabel || '').trim().slice(0, 60),
      callLabel: String(s.callLabel || '').trim().slice(0, 60),
      facebookLabel: String(s.facebookLabel || '').trim().slice(0, 60),
      active: s.active !== false,
      sortOrder: Number.isFinite(Number(s.sortOrder))
        ? Number(s.sortOrder)
        : (db.services?.length || 0) + 1,
      createdAt: now,
      updatedAt: now,
    };

    if (firestoreDb) {
      try {
        await setDoc(
          doc(firestoreDb, 'settings', `svc_${safeId}`),
          sanitizeForFirestore({ ...newService, deleted: false })
        );
      } catch (e) {
        console.error('Firestore service create err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে সার্ভিস সেভ করা যায়নি।' });
      }
    }

    db.services = [...(db.services || []).filter((x) => x.id !== safeId), newService].sort(
      (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)
    );
    await persistServiceRegistry().catch(() => {});
    saveDatabase(db);
    await bumpSyncMeta('service_create');
    res.status(201).json(newService);
  });

  app.put('/api/services/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const index = (db.services || []).findIndex((x) => String(x.id).trim() === id);
    if (index === -1) {
      return res.status(404).json({ error: 'সার্ভিস পাওয়া যায়নি।' });
    }
    const prev = db.services[index];
    const body = req.body || {};
    const nextTitle =
      body.title !== undefined ? String(body.title).trim().slice(0, 180) : prev.title;
    if (!nextTitle) {
      return res.status(400).json({ error: 'সার্ভিসের নাম খালি রাখা যাবে না।' });
    }
    const nextImages = Array.isArray(body.images)
      ? body.images.map((img: any) => sanitizeServiceUrl(img)).filter(Boolean).slice(0, 6)
      : prev.images || [];
    const updated = {
      ...prev,
      title: nextTitle,
      description:
        body.description !== undefined
          ? String(body.description).trim().slice(0, 2000)
          : prev.description,
      priceNote:
        body.priceNote !== undefined
          ? String(body.priceNote).trim().slice(0, 120)
          : prev.priceNote,
      images: nextImages,
      whatsappNumber:
        body.whatsappNumber !== undefined
          ? String(body.whatsappNumber).trim().slice(0, 40)
          : prev.whatsappNumber,
      whatsappMessage:
        body.whatsappMessage !== undefined
          ? String(body.whatsappMessage).trim().slice(0, 400)
          : prev.whatsappMessage,
      phoneNumber:
        body.phoneNumber !== undefined
          ? String(body.phoneNumber).trim().slice(0, 40)
          : prev.phoneNumber,
      facebookUrl:
        body.facebookUrl !== undefined
          ? sanitizeServiceLink(body.facebookUrl).slice(0, 400)
          : prev.facebookUrl,
      whatsappLabel:
        body.whatsappLabel !== undefined
          ? String(body.whatsappLabel).trim().slice(0, 60)
          : prev.whatsappLabel,
      callLabel:
        body.callLabel !== undefined
          ? String(body.callLabel).trim().slice(0, 60)
          : prev.callLabel,
      facebookLabel:
        body.facebookLabel !== undefined
          ? String(body.facebookLabel).trim().slice(0, 60)
          : prev.facebookLabel,
      active: typeof body.active === 'boolean' ? body.active : prev.active !== false,
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : prev.sortOrder,
      id,
      updatedAt: new Date().toISOString(),
    };

    if (firestoreDb) {
      try {
        await setDoc(
          doc(firestoreDb, 'settings', `svc_${id}`),
          sanitizeForFirestore({ ...updated, deleted: false })
        );
      } catch (e) {
        console.error('Firestore service update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে সার্ভিস আপডেট করা যায়নি।' });
      }
    }

    db.services[index] = updated;
    db.services.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    await persistServiceRegistry().catch(() => {});
    saveDatabase(db);
    await bumpSyncMeta('service_update');
    res.json(updated);
  });

  app.delete('/api/services/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const id = decodeURIComponent(req.params.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id) return res.status(400).json({ error: 'Service ID required' });
    db.services = (db.services || []).filter((x) => String(x.id).trim() !== id);
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'settings', `svc_${id}`), {
          id,
          deleted: true,
          images: [],
          updatedAt: new Date().toISOString(),
        });
        await persistServiceRegistry();
      } catch (e) {
        console.error('Firestore service delete err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজ থেকে সার্ভিস মুছে ফেলা যায়নি।' });
      }
    }
    saveDatabase(db);
    await bumpSyncMeta('service_delete');
    res.json({ success: true, services: db.services });
  });

  // ===================== RIDER DELIVERY PANEL ROUTES (ISOLATED ROLE) =====================
  const getActiveRiderPassword = (): string => {
    const envPw = (process.env.RIDER_PASSWORD || '').trim();
    const stored = String((db.settings as any)?.riderPassword || '').trim();
    if (stored) return stored;
    if (envPw) return envPw;
    return 'rider2026';
  };

  const buildRiderSettingsSummary = (req: Request) => {
    const baseUrl = getCanonicalSeoBaseUrl(req);
    const now = Date.now();
    const sessions = Object.values(db.riderSessions || {}).filter(
      (s) => s && typeof s.createdAt === 'number' && now - s.createdAt <= RIDER_SESSION_TTL_MS
    );
    const accounts = getStoredRiderAccounts().map((r: any) => ({
      id: r.id,
      name: r.name,
      phone: r.phone || '',
      active: r.active !== false,
      createdAt: r.createdAt || '',
      passwordUpdatedAt: r.passwordUpdatedAt || '',
      activeSessionsCount: sessions.filter((s) => s.riderId === r.id).length,
    }));
    return {
      enabled: (db.settings as any)?.riderEnabled !== false,
      hasCustomPassword: Boolean((db.settings as any)?.riderPassword),
      updatedAt: (db.settings as any)?.riderPasswordUpdatedAt || '',
      riderUrl: `${baseUrl}/rider`,
      activeSessionsCount: sessions.length,
      riders: accounts,
    };
  };

  const purgeRiderSessions = (riderId: string, exceptToken?: string) => {
    if (!db.riderSessions) return;
    for (const [tok, sess] of Object.entries(db.riderSessions)) {
      if (sess?.riderId === riderId && tok !== exceptToken) {
        delete db.riderSessions[tok];
      }
    }
  };

  const persistRiderAccounts = async (nextAccounts: any[]) => {
    const nowIso = new Date().toISOString();
    (db.settings as any).riderAccounts = nextAccounts;
    (db.settings as any).updatedAt = nowIso;
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        sanitizeForFirestore({ riderAccounts: nextAccounts, updatedAt: nowIso }),
        { merge: true }
      );
    }
    saveDatabase(db);
    await bumpSyncMeta('rider_accounts_update');
  };

  app.post('/api/rider/login', async (req: Request, res: Response) => {
    if ((db.settings as any)?.riderEnabled === false) {
      return res.status(403).json({
        success: false,
        error: 'রাইডার প্যানেল বর্তমানে অ্যাডমিন কর্তৃক বন্ধ রাখা হয়েছে।',
      });
    }
    const { password, riderName, identifier } = req.body || {};
    const rawPassword = typeof password === 'string' ? password.trim() : '';
    const rawIdentifier = String(identifier || riderName || '').trim().slice(0, 80);
    const clientIp = getClientIp(req);
    const now = Date.now();

    const attempt = failedRiderLoginAttempts.get(clientIp);
    if (attempt && attempt.lockedUntil > now) {
      const remainingSec = Math.ceil((attempt.lockedUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        error: `অনেকবার ভুল পাসওয়ার্ড দেওয়ায় ${remainingSec} সেকেন্ডের জন্য লগইন লক করা হয়েছে।`,
        isLocked: true,
        remainingSec,
      });
    }

    const accounts = getStoredRiderAccounts();
    const recordFailedAttempt = (msg?: string) => {
      const newCount = (attempt?.count || 0) + 1;
      const lockedUntil = newCount >= 5 ? now + 5 * 60 * 1000 : 0;
      failedRiderLoginAttempts.set(clientIp, { count: newCount, lockedUntil });
      return res.status(401).json({
        success: false,
        error:
          newCount >= 5
            ? 'পরপর ৫ বার ভুল পাসওয়ার্ড প্রবেশ করায় ৫ মিনিটের জন্য লগইন লক করা হয়েছে।'
            : `${msg || 'ভুল নাম/নম্বর বা পাসওয়ার্ড!'} (বাকি সুযোগ: ${5 - newCount} বার)`,
        remainingAttempts: Math.max(0, 5 - newCount),
      });
    };

    if (accounts.length > 0) {
      if (!rawIdentifier || !rawPassword) {
        return res.status(400).json({
          success: false,
          error: 'আপনার রাইডার নাম বা মোবাইল নম্বর এবং পাসওয়ার্ড দিন।',
        });
      }
      const normPhone = normalizeRiderPhone(rawIdentifier);
      const normName = rawIdentifier.toLowerCase();
      const matched = accounts.find((r: any) => {
        const rPhone = normalizeRiderPhone(r.phone);
        const rName = String(r.name || '').trim().toLowerCase();
        if (normPhone.length >= 6 && rPhone && rPhone === normPhone) return true;
        if (rName && rName === normName) return true;
        return false;
      });
      if (!matched) {
        return recordFailedAttempt('নাম/মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়!');
      }
      const check = verifyAdminPassword(rawPassword, matched.passwordHash);
      if (!check.ok) {
        return recordFailedAttempt('নাম/মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়!');
      }
      if (matched.active === false) {
        return res.status(403).json({
          success: false,
          error: 'আপনার রাইডার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক বন্ধ রাখা হয়েছে।',
        });
      }

      failedRiderLoginAttempts.delete(clientIp);
      const token = `sundarban-rdr-${crypto.randomBytes(32).toString('hex')}`;
      db.riderSessions = db.riderSessions || {};
      db.riderSessions[token] = { createdAt: now, name: matched.name, riderId: matched.id };
      saveDatabase(db);
      if (firestoreDb) {
        await setDoc(doc(firestoreDb, 'admin_sessions', token), {
          token,
          role: 'rider',
          riderId: matched.id,
          riderName: matched.name,
          createdAt: now,
          expiresAt: now + RIDER_SESSION_TTL_MS,
        }).catch(() => {});
      }
      return res.json({
        success: true,
        token,
        riderId: matched.id,
        riderName: matched.name,
        brandName: (db.settings as any)?.brandName || 'SUNDARBAN BD',
      });
    }

    // Legacy shared password fallback (used only when no individual rider accounts exist)
    const cleanName = rawIdentifier || 'রাইডার';
    const storedRiderPw = getActiveRiderPassword();
    const check = verifyAdminPassword(rawPassword, storedRiderPw);
    if (check.ok && check.needsUpgrade) {
      const hashed = hashAdminPassword(rawPassword);
      (db.settings as any).riderPassword = hashed;
      saveDatabase(db);
      if (firestoreDb) {
        await setDoc(doc(firestoreDb, 'settings', 'general'), { riderPassword: hashed }, { merge: true }).catch(() => {});
      }
    }

    if (!check.ok) {
      return recordFailedAttempt('ভুল রাইডার পাসওয়ার্ড!');
    }

    failedRiderLoginAttempts.delete(clientIp);
    const token = `sundarban-rdr-${crypto.randomBytes(32).toString('hex')}`;
    db.riderSessions = db.riderSessions || {};
    db.riderSessions[token] = { createdAt: now, name: cleanName };
    saveDatabase(db);
    if (firestoreDb) {
      await setDoc(doc(firestoreDb, 'admin_sessions', token), {
        token,
        role: 'rider',
        riderName: cleanName,
        createdAt: now,
        expiresAt: now + RIDER_SESSION_TTL_MS,
      }).catch(() => {});
    }
    return res.json({
      success: true,
      token,
      riderName: cleanName,
      brandName: (db.settings as any)?.brandName || 'SUNDARBAN BD',
    });
  });

  app.post('/api/rider/verify', async (req: Request, res: Response) => {
    const token = String(req.body?.token || '').trim();
    const resCheck = await verifyRiderSessionToken(token);
    return res.json({
      valid: resCheck.valid,
      riderName: resCheck.riderName || '',
      riderId: resCheck.riderId || '',
      role: resCheck.role || 'rider',
    });
  });

  app.post('/api/rider/logout', async (req: Request, res: Response) => {
    const token = req.headers.authorization?.replace('Bearer ', '').trim() || String(req.body?.token || '').trim();
    if (token && db.riderSessions?.[token]) {
      delete db.riderSessions[token];
      saveDatabase(db);
    }
    if (token && token.startsWith('sundarban-rdr-') && firestoreDb) {
      await deleteDoc(doc(firestoreDb, 'admin_sessions', token)).catch(() => {});
    }
    res.json({ success: true });
  });

  app.post('/api/rider/change-password', checkRiderToken, async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body || {};
    const cur = typeof currentPassword === 'string' ? currentPassword.trim() : '';
    const nextPw = typeof newPassword === 'string' ? newPassword.trim() : '';
    if (nextPw.length < 4 || nextPw.length > 128) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
    }
    const callerToken = req.headers.authorization?.replace('Bearer ', '').trim() || '';
    const riderId = String((req as any).riderId || '');
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    if (riderId) {
      const accounts = getStoredRiderAccounts();
      const idx = accounts.findIndex((r: any) => r.id === riderId);
      if (idx === -1 || accounts[idx].active === false) {
        return res.status(401).json({ error: 'রাইডার অ্যাকাউন্টটি পাওয়া যায়নি।' });
      }
      if (!verifyAdminPassword(cur, accounts[idx].passwordHash).ok) {
        return res.status(401).json({ error: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' });
      }
      const nextAccounts = [...accounts];
      nextAccounts[idx] = {
        ...nextAccounts[idx],
        passwordHash: hashAdminPassword(nextPw),
        passwordUpdatedAt: nowIso,
        sessionsInvalidatedBefore: nowMs,
      };
      // Keep the caller's active session valid while revoking all older sessions for this rider
      purgeRiderSessions(riderId, callerToken);
      if (callerToken && db.riderSessions?.[callerToken]) {
        db.riderSessions[callerToken].createdAt = nowMs;
      }
      if (callerToken && callerToken.startsWith('sundarban-rdr-') && firestoreDb) {
        await setDoc(
          doc(firestoreDb, 'admin_sessions', callerToken),
          { createdAt: nowMs },
          { merge: true }
        ).catch(() => {});
      }
      try {
        await persistRiderAccounts(nextAccounts);
      } catch (e) {
        console.error('Firestore rider self pw update err:', e);
        return res.status(500).json({ error: 'পাসওয়ার্ড সংরক্ষণ করা যায়নি।' });
      }
      return res.json({ success: true, message: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!' });
    }

    const storedRiderPw = getActiveRiderPassword();
    if (!verifyAdminPassword(cur, storedRiderPw).ok) {
      return res.status(401).json({ error: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' });
    }
    const hashed = hashAdminPassword(nextPw);
    (db.settings as any).riderPassword = hashed;
    (db.settings as any).riderPasswordUpdatedAt = nowIso;
    saveDatabase(db);
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        { riderPassword: hashed, riderPasswordUpdatedAt: nowIso },
        { merge: true }
      ).catch(() => {});
    }
    return res.json({ success: true, message: 'রাইডার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!' });
  });

  app.get('/api/rider/orders', checkRiderToken, async (_req: Request, res: Response) => {
    const sorted = [...(db.orders || [])]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 150)
      .map(toRiderOrderView);
    res.json({ orders: sorted, serverTime: new Date().toISOString() });
  });

  app.put('/api/rider/orders/:id/status', checkRiderToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const rawId = decodeURIComponent(req.params.id || '').trim();
    const normalizedId = rawId.replace(/^#/, '');
    const orderIndex = (db.orders || []).findIndex(
      (o) => String(o.id || '').trim() === rawId || String(o.id || '').trim().replace(/^#/, '') === normalizedId
    );
    if (orderIndex === -1) {
      return res.status(404).json({ error: 'অর্ডারটি পাওয়া যায়নি।' });
    }

    const { status, note, codCollected } = req.body || {};
    const ALLOWED_RIDER_STATUSES = new Set(['Out for Delivery', 'Delivered', 'Cancelled']);
    if (!ALLOWED_RIDER_STATUSES.has(String(status))) {
      return res.status(400).json({ error: 'রাইডার কেবল পথে আছে, সম্পন্ন বা বাতিল স্ট্যাটাস দিতে পারবে।' });
    }

    const riderName = String((req as any).riderName || 'রাইডার');
    const order = db.orders[orderIndex];
    const nowIso = new Date().toISOString();
    const cleanNote = String(note || '').trim().slice(0, 300);
    const historyNote = cleanNote
      ? `রাইডার (${riderName}): ${cleanNote}`
      : `রাইডার (${riderName}) স্ট্যাটাস আপডেট করেছেন`;

    const updatedPaymentStatus =
      status === 'Delivered' && order.paymentMethod === 'Cash on Delivery' && codCollected !== false
        ? 'Paid'
        : order.paymentStatus;

    const updatedOrder = {
      ...order,
      status,
      paymentStatus: updatedPaymentStatus,
      updatedAt: nowIso,
      statusHistory: [
        ...(Array.isArray(order.statusHistory) ? order.statusHistory : []),
        { status, timestamp: nowIso, note: historyNote },
      ],
    };

    db.orders[orderIndex] = updatedOrder;

    // Notify Admin Panel in real time
    const statusLabelBn =
      status === 'Delivered'
        ? 'ডেলিভারি সম্পন্ন ✅'
        : status === 'Out for Delivery'
        ? 'ডেলিভারির পথে 🛵'
        : 'বাতিল / পাওয়া যায়নি ❌';
    const notif = {
      id: `notif-rdr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      type: 'order' as const,
      title: `রাইডার আপডেট: ${order.id} — ${statusLabelBn}`,
      message: `${riderName} • ${order.customerName} (৳${order.grandTotal})${cleanNote ? ` • ${cleanNote}` : ''}`,
      orderId: order.id,
      read: false,
      createdAt: nowIso,
    };
    db.adminNotifications = [notif, ...(db.adminNotifications || [])].slice(0, 150);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'orders', order.id), sanitizeForFirestore(updatedOrder), { merge: true });
        await setDoc(doc(firestoreDb, 'admin_notifications', notif.id), sanitizeForFirestore(notif)).catch(() => {});
      } catch (e) {
        console.error('Firestore rider order update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে অর্ডার আপডেট করা যায়নি।' });
      }
    }

    saveDatabase(db);
    await bumpSyncMeta('rider_order_status');
    res.json({ success: true, order: toRiderOrderView(updatedOrder) });
  });

  app.get('/api/admin/rider-settings', checkAdminToken, (req: Request, res: Response) => {
    res.json(buildRiderSettingsSummary(req));
  });

  app.put('/api/admin/rider-settings', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { enabled, newPassword } = req.body || {};
    const updates: Record<string, any> = {};
    const nowMs = Date.now();
    const nowIso = new Date().toISOString();

    if (typeof enabled === 'boolean') {
      (db.settings as any).riderEnabled = enabled;
      updates.riderEnabled = enabled;
    }

    if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      const cleanPw = newPassword.trim();
      if (cleanPw.length < 4 || cleanPw.length > 128) {
        return res.status(400).json({ error: 'রাইডার পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
      }
      const hashed = hashAdminPassword(cleanPw);
      (db.settings as any).riderPassword = hashed;
      (db.settings as any).riderPasswordUpdatedAt = nowIso;
      (db.settings as any).riderSessionsInvalidatedBefore = nowMs;
      updates.riderPassword = hashed;
      updates.riderPasswordUpdatedAt = nowIso;
      updates.riderSessionsInvalidatedBefore = nowMs;
      // Clear active legacy rider sessions on shared password reset
      if (db.riderSessions) {
        for (const [tok, sess] of Object.entries(db.riderSessions)) {
          if (!sess?.riderId) delete db.riderSessions[tok];
        }
      }
    }

    (db.settings as any).updatedAt = nowIso;
    updates.updatedAt = nowIso;

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'settings', 'general'), sanitizeForFirestore(updates), { merge: true });
      } catch (e) {
        console.error('Firestore rider settings update err:', e);
        return res.status(500).json({ error: 'ক্লাউড ডাটাবেজে রাইডার সেটিংস সেভ করা যায়নি।' });
      }
    }

    saveDatabase(db);
    await bumpSyncMeta('rider_settings_update');
    res.json({ success: true, ...buildRiderSettingsSummary(req) });
  });

  app.post('/api/admin/riders', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const name = String(req.body?.name || '').trim().slice(0, 60);
    const phone = String(req.body?.phone || '').trim().slice(0, 30);
    const password = String(req.body?.password || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'রাইডারের নাম লিখুন।' });
    }
    if (password.length < 4 || password.length > 128) {
      return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
    }
    const accounts = getStoredRiderAccounts();
    const normName = name.toLowerCase();
    const normPhone = normalizeRiderPhone(phone);
    if (accounts.some((r: any) => String(r.name || '').trim().toLowerCase() === normName)) {
      return res.status(409).json({ error: 'এই নামে আগে থেকেই একজন রাইডার আছেন। আলাদা নাম দিন।' });
    }
    if (normPhone.length >= 6 && accounts.some((r: any) => normalizeRiderPhone(r.phone) === normPhone)) {
      return res.status(409).json({ error: 'এই মোবাইল নম্বরে আগে থেকেই একজন রাইডার আছেন।' });
    }

    const nowIso = new Date().toISOString();
    const newRider = {
      id: `rdr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      phone: phone || '',
      passwordHash: hashAdminPassword(password),
      active: true,
      createdAt: nowIso,
      passwordUpdatedAt: nowIso,
      sessionsInvalidatedBefore: 0,
    };
    try {
      await persistRiderAccounts([...accounts, newRider]);
    } catch (e) {
      console.error('Firestore add rider err:', e);
      return res.status(500).json({ error: 'নতুন রাইডার সেভ করা যায়নি।' });
    }
    res.json({ success: true, ...buildRiderSettingsSummary(req) });
  });

  app.put('/api/admin/riders/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const riderId = String(req.params.id || '').trim();
    const accounts = getStoredRiderAccounts();
    const idx = accounts.findIndex((r: any) => r.id === riderId);
    if (idx === -1) {
      return res.status(404).json({ error: 'রাইডারটি পাওয়া যায়নি।' });
    }

    const next = { ...accounts[idx] };
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    let shouldRevoke = false;

    if (typeof req.body?.name === 'string') {
      const cleanName = req.body.name.trim().slice(0, 60);
      if (!cleanName) return res.status(400).json({ error: 'রাইডারের নাম খালি রাখা যাবে না।' });
      if (
        accounts.some(
          (r: any) => r.id !== riderId && String(r.name || '').trim().toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        return res.status(409).json({ error: 'এই নামে অন্য একজন রাইডার আছেন।' });
      }
      next.name = cleanName;
    }

    if (typeof req.body?.phone === 'string') {
      const cleanPhone = req.body.phone.trim().slice(0, 30);
      const normPhone = normalizeRiderPhone(cleanPhone);
      if (
        normPhone.length >= 6 &&
        accounts.some((r: any) => r.id !== riderId && normalizeRiderPhone(r.phone) === normPhone)
      ) {
        return res.status(409).json({ error: 'এই মোবাইল নম্বরে অন্য একজন রাইডার আছেন।' });
      }
      next.phone = cleanPhone;
    }

    if (typeof req.body?.active === 'boolean') {
      next.active = req.body.active;
      if (req.body.active === false) {
        shouldRevoke = true;
      }
    }

    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length > 0) {
      const cleanPw = req.body.newPassword.trim();
      if (cleanPw.length < 4 || cleanPw.length > 128) {
        return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
      }
      next.passwordHash = hashAdminPassword(cleanPw);
      next.passwordUpdatedAt = nowIso;
      shouldRevoke = true;
    }

    if (shouldRevoke) {
      next.sessionsInvalidatedBefore = nowMs;
      purgeRiderSessions(riderId);
    }

    const nextAccounts = [...accounts];
    nextAccounts[idx] = next;
    try {
      await persistRiderAccounts(nextAccounts);
    } catch (e) {
      console.error('Firestore update rider err:', e);
      return res.status(500).json({ error: 'রাইডার তথ্য আপডেট করা যায়নি।' });
    }
    res.json({ success: true, ...buildRiderSettingsSummary(req) });
  });

  app.delete('/api/admin/riders/:id', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const riderId = String(req.params.id || '').trim();
    const accounts = getStoredRiderAccounts();
    if (!accounts.some((r: any) => r.id === riderId)) {
      return res.status(404).json({ error: 'রাইডারটি পাওয়া যায়নি।' });
    }
    purgeRiderSessions(riderId);
    const nextAccounts = accounts.filter((r: any) => r.id !== riderId);
    try {
      await persistRiderAccounts(nextAccounts);
    } catch (e) {
      console.error('Firestore delete rider err:', e);
      return res.status(500).json({ error: 'রাইডার মুছে ফেলা যায়নি।' });
    }
    res.json({ success: true, ...buildRiderSettingsSummary(req) });
  });

  // Backup & Restore (Admin-Only Protected)
  app.get('/api/backup/export', checkAdminToken, async (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=sundarban-bd-backup-${Date.now()}.json`);
    const { adminSessions: _s, riderSessions: _rs, ...rest } = db;
    const safeSettings = stripSecretSettings(rest.settings);
    return res.send(JSON.stringify({ ...rest, settings: safeSettings }, null, 2));
  });

  app.post('/api/backup/restore', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const importedData = req.body;
    if (!importedData || typeof importedData !== 'object') {
      return res.status(400).json({ error: 'Invalid backup JSON file' });
    }
    db = {
      products: Array.isArray(importedData.products) ? importedData.products.map(stripCostFields) : db.products,
      categories: Array.isArray(importedData.categories) ? importedData.categories : db.categories,
      orders: Array.isArray(importedData.orders) ? importedData.orders : db.orders,
      messages: Array.isArray(importedData.messages) ? importedData.messages : db.messages,
      faqList: Array.isArray(importedData.faqList) ? importedData.faqList : db.faqList,
      settings: importedData.settings
        ? {
            ...db.settings,
            ...stripSecretSettings(importedData.settings),
          }
        : db.settings,
      sellers: Array.isArray(importedData.sellers) ? importedData.sellers : db.sellers,
      reviews: Array.isArray(importedData.reviews) ? importedData.reviews : (db.reviews || initialReviews),
      loginHistory: Array.isArray(importedData.loginHistory) ? importedData.loginHistory : (db.loginHistory || []),
      adminSessions: db.adminSessions,
      riderSessions: db.riderSessions,
      orderSequence: typeof importedData.orderSequence === 'number' ? importedData.orderSequence : db.orderSequence,
      productCosts: importedData.productCosts && typeof importedData.productCosts === 'object' ? importedData.productCosts : db.productCosts,
      orderCosts: importedData.orderCosts && typeof importedData.orderCosts === 'object' ? importedData.orderCosts : db.orderCosts,
      luckyCoupon: importedData.luckyCoupon !== undefined ? importedData.luckyCoupon : db.luckyCoupon,
      offerBanners: Array.isArray(importedData.offerBanners) ? importedData.offerBanners : db.offerBanners,
      offers: Array.isArray(importedData.offers) ? importedData.offers : db.offers,
      services: Array.isArray(importedData.services) ? importedData.services : db.services,
      adminNotifications: Array.isArray(importedData.adminNotifications) ? importedData.adminNotifications : db.adminNotifications,
    };
    saveDatabase(db);
    await bumpSyncMeta('backup_restore');
    res.json({ success: true, message: 'Database restored successfully' });
  });

  // Smart AI Assistant Endpoint (Enhanced: products, combos, services, seller msg, delivery, APK/PC, Gemini)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const rawQuery = String(req.body?.query || '').trim();
    if (!rawQuery) {
      return res.status(400).json({ reply: 'দয়া করে আপনার প্রশ্নটি লিখুন।' });
    }

    const lowerQuery = rawQuery.toLowerCase();
    const s = (db.settings || {}) as Record<string, any>;
    const hotline = String(s.officialPhone || '01932-813616').trim();
    const secHotline = String(s.secondaryPhone || '01913-178633').trim();
    const nearCharge = Number(s.deliveryCharges?.paikgachaNear ?? 20);
    const medCharge = Number(s.deliveryCharges?.paikgachaMedium ?? 50);
    const freeMin = Number(s.deliveryCharges?.freeDeliveryMin ?? 1500);
    const activeProducts = (db.products || []).filter((p: any) => p && p.status !== 'draft' && !p.isHidden);
    const activeOffers = (db.offers || []).filter((o: any) => o && o.active);
    const activeServices = (db.services || []).filter((sv: any) => sv && sv.active);

    const toCard = (p: any) => ({
      id: p.id,
      nameBn: p.nameBn,
      salePrice: p.salePrice,
      regularPrice: p.regularPrice,
      unit: p.unit || 'পিস',
      stockQuantity: Number(p.stockQuantity ?? 0),
      image: p.images?.[0] || '',
    });

    // Helper: quick keyword test
    const hasAny = (words: string[]) => words.some((w) => lowerQuery.includes(w));

    // 0. Greetings
    if (hasAny(['সালাম', 'আসসালামু', 'assalamu', 'salam', 'হ্যালো', 'হাই', 'hello', 'hi ', 'hey']) && rawQuery.length < 30) {
      return res.json({
        reply: `ওয়ালাইকুম আসসালাম! SUNDARBAN BD-তে স্বাগতম। আজকে কী খুঁজছেন? আপনি যেকোনো পণ্যের দাম, কম্বো বাজার প্যাক, ডেলিভারি চার্জ, সার্ভিসসমূহ অথবা দোকানদার হিসেবে যুক্ত হওয়ার নিয়ম জানতে পারেন।`,
        source: 'assistant',
        actions: ['offers', 'services', 'whatsapp'],
      });
    }

    // 1. Seller / Shopkeeper Messaging Inquiry
    if (hasAny(['দোকানদার', 'সেলার', 'seller', 'vendor', 'মামা', 'বিক্রি করতে', 'বিক্রি করব', 'দোকান যুক্ত', 'মালিক', 'মেসেজ'])) {
      return res.json({
        reply: `অবশ্যই! যেকোনো দোকানদার, খামারি বা বিক্রেতা সরাসরি আমাদের ওয়েবসাইট থেকেই মালিক/মামার কাছে মেসেজ পাঠাতে পারবেন।\n\n• নিচের "দোকানদার মেসেজ" বাটনে চাপ দিয়ে **সেলার কর্নার → মালিকের কাছে মেসেজ** ট্যাবে গিয়ে নাম, মোবাইল নম্বর ও বার্তা লিখুন।\n• জরুরি কথা বলতে কল/WhatsApp করুন: ${hotline} / ${secHotline}`,
        source: 'assistant',
        actions: ['seller', 'whatsapp'],
      });
    }

    // 2. Combo Bazaar / Offers
    if (hasAny(['কম্বো', 'কম্ব', 'combo', 'প্যাকেজ', 'pack', 'অফার', 'offer', 'ডিসকাউন্ট', 'ছাড়', 'discount'])) {
      if (activeOffers.length > 0) {
        const lines = activeOffers
          .slice(0, 4)
          .map((o: any, idx: number) => {
            const priceStr = o.offerPrice ? ` — ৳${o.offerPrice}` : '';
            const discStr = o.discountPercent ? ` (${o.discountPercent}% ছাড়)` : '';
            return `${idx + 1}. ${o.title}${priceStr}${discStr}`;
          })
          .join('\n');
        return res.json({
          reply: `আমাদের চলমান কম্বো বাজার ও বিশেষ অফারসমূহ:\n${lines}\n\nহোমপেজের "কম্বো বাজার" অংশে বা নিচের "কম্বো অফার দেখুন" বাটনে চাপ দিয়ে ১-ক্লিকেই সব একসাথে কার্টে নিতে পারবেন!`,
          source: 'product_catalog',
          actions: ['offers', 'whatsapp'],
        });
      }
      return res.json({
        reply: `এই মুহূর্তে কোনো কম্বো প্যাক চালু নেই। তবে আপনি হোমপেজের ফ্ল্যাশ ডিল ও ছাড়কৃত পণ্য থেকে সরাসরি সাশ্রয়ী দামে অর্ডার করতে পারবেন!`,
        source: 'assistant',
        actions: ['offers'],
      });
    }

    // 3. Services Inquiry
    if (hasAny(['সার্ভিস', 'service', 'সেবা', 'বই', 'কেক', 'পার্টি'])) {
      if (activeServices.length > 0) {
        const lines = activeServices
          .slice(0, 5)
          .map((sv: any, idx: number) => `${idx + 1}. ${sv.title}${sv.priceNote ? ` (${sv.priceNote})` : ''}`)
          .join('\n');
        return res.json({
          reply: `আমাদের বিশেষ সার্ভিসসমূহ:\n${lines}\n\nযেকোনো সার্ভিস নিতে সরাসরি কল/WhatsApp করুন: ${hotline} বা নিচের বাটনে চাপ দিন।`,
          source: 'product_catalog',
          actions: ['services', 'whatsapp'],
        });
      }
    }

    // 4. App / APK / PC Shortcut Inquiry
    if (hasAny(['apk', 'app', 'অ্যাপ', 'কম্পিউটার', 'pc', 'laptop', 'শর্টকাট', 'shortcut', 'ডাউনলোড', 'download'])) {
      return res.json({
        reply: `আমাদের Android ও Computer দুই ধরনের সহজ অপশন আছে:\n\n• **Android ফোন:** উপরের **APK / PC** বাটনে চাপ দিয়ে সরাসরি APK ডাউনলোড করুন।\n• **Computer (PC):** **APK / PC → Computer (PC)** চাপলেই সহজ ৩-ধাপের শর্টকাট নিয়ম ও ১-ক্লিকে ডেস্কটপ শর্টকাট (.url) ফাইল পাবেন!`,
        source: 'assistant',
      });
    }

    // 5. Order Tracking / Hotline / QR
    if (hasAny(['ট্র্যাক', 'track', 'অর্ডার কোথায়', 'অর্ডার চেক', 'অবস্থা', 'নম্বর', 'হটলাইন', 'ফোন', 'contact', 'qr', 'স্ক্যান'])) {
      return res.json({
        reply: `📞 হটলাইন / WhatsApp: ${hotline}${secHotline && secHotline !== hotline ? ` / ${secHotline}` : ''}\n\n• অর্ডারের অবস্থান দেখতে নিচের **"অর্ডার ট্র্যাক"** বাটনে চাপ দিন।\n• বন্ধুদের সাথে শেয়ার করতে ব্যানারের নিচের **QR স্ক্যানার ও শেয়ার** অংশে যান।`,
        source: 'assistant',
        actions: ['track', 'whatsapp'],
      });
    }

    // 6. Delivery Info
    if (hasAny(['ডেলিভারি', 'delivery', 'চার্জ', 'charge', 'ভাড়া', 'কোথায়', 'গদাইপুর', 'কপিলমুনি', 'পৌরসভা', 'পাইকগাছা'])) {
      return res.json({
        reply: `🚚 পাইকগাছা উপজেলায় আমাদের দ্রুত হোম ডেলিভারি চালু রয়েছে:\n• ৭নং গদাইপুর / নিকটবর্তী: **৳${nearCharge}**\n• পৌরসভা ও ২নং কপিলমুনি: **৳${medCharge}**\n• অন্যান্য ইউনিয়ন: আলোচনা সাপেক্ষে\n• ৳${freeMin}+ অর্ডারে **ফ্রি ডেলিভারি!**`,
        source: 'assistant',
        actions: ['whatsapp'],
      });
    }

    // 7. Payment Info
    if (hasAny(['পেমেন্ট', 'payment', 'টাকা', 'বিকাশ', 'bkash', 'নগদ', 'nagad', 'ক্যাশ', 'cod'])) {
      const bkash = s.paymentMethods?.bkashNumber ? ` (${s.paymentMethods.bkashNumber})` : '';
      const nagad = s.paymentMethods?.nagadNumber ? ` (${s.paymentMethods.nagadNumber})` : '';
      return res.json({
        reply: `আপনি নিশ্চিন্তে ৩ভাবে মূল্য পরিশোধ করতে পারবেন:\n• **Cash on Delivery (COD):** পণ্য হাতে পেয়ে টাকা দিন\n• **bKash:** চালু${bkash}\n• **Nagad:** চালু${nagad}`,
        source: 'assistant',
        actions: ['whatsapp'],
      });
    }

    // 8. Budget / Price under X search (e.g., "৩০০ টাকার নিচে", "500 takar kom")
    const bnDigits = '০১২৩৪৫৬৭৮৯';
    const normalizedDigits = rawQuery.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
    const priceMatch = normalizedDigits.match(/(\d{2,5})/);
    if (priceMatch && hasAny(['নিচে', 'কম', 'ভেতর', 'মধ্যে', 'under', 'below', 'budget', 'বাজেট'])) {
      const limit = Number(priceMatch[1]);
      if (limit > 0) {
        const underProds = activeProducts
          .filter((p: any) => Number(p.salePrice) <= limit)
          .sort((a: any, b: any) => Number(a.salePrice) - Number(b.salePrice))
          .slice(0, 3);
        if (underProds.length > 0) {
          return res.json({
            reply: `৳${limit}-এর মধ্যে আমাদের জনপ্রিয় ${underProds.length}টি পণ্য নিচে দেওয়া হলো — ১-ক্লিকেই কার্টে যোগ করতে পারবেন:`,
            source: 'product_catalog',
            products: underProds.map(toCard),
          });
        }
      }
    }

    // 9. Admin Q&A Knowledge Base
    for (const faq of db.faqList || []) {
      const qTokens = String(faq.question || '').toLowerCase().split(/\s+/);
      const matchCount = qTokens.filter((token: string) => token.length > 2 && lowerQuery.includes(token)).length;
      if (matchCount >= 2 || (faq.question && lowerQuery.includes(String(faq.question).toLowerCase()))) {
        return res.json({ reply: faq.answer, source: 'knowledge_base' });
      }
    }

    // 10. Smart Live Product Matching (Bengali + English + common Banglish keywords)
    const banglishMap: Record<string, string[]> = {
      murgi: ['মুরগি', 'chicken', 'broiler', 'ব্রয়লার', 'দেশি'],
      mach: ['মাছ', 'fish', 'রুই', 'কাতলা', 'চিংড়ি', 'ইলিশ'],
      modhu: ['মধু', 'honey'],
      gorur: ['গরু', 'beef', 'মাংস'],
      dim: ['ডিম', 'egg'],
      cake: ['কেক', 'বেকারি', 'bakery', 'পিঠা', 'মিষ্টি'],
      boi: ['বই', 'book'],
      chal: ['চাল', 'rice', 'ডাল'],
      tel: ['তেল', 'oil'],
    };
    const expandedTokens = new Set<string>(
      lowerQuery
        .split(/[\s,।?!.]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    );
    for (const [key, synonyms] of Object.entries(banglishMap)) {
      if (lowerQuery.includes(key) || synonyms.some((syn) => lowerQuery.includes(syn))) {
        synonyms.forEach((syn) => expandedTokens.add(syn));
      }
    }

    const matchingProducts = activeProducts
      .map((p: any) => {
        const hay = `${p.nameBn || ''} ${p.nameEn || ''} ${p.category || ''} ${p.description || ''}`.toLowerCase();
        let score = 0;
        if (lowerQuery.includes(String(p.nameBn || '').toLowerCase()) && p.nameBn) score += 5;
        if (lowerQuery.includes(String(p.nameEn || '').toLowerCase()) && p.nameEn) score += 5;
        expandedTokens.forEach((tok) => {
          if (hay.includes(tok)) score += 2;
        });
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.p);

    if (matchingProducts.length > 0) {
      const top = matchingProducts[0];
      const stockMsg =
        Number(top.stockQuantity) > 0
          ? `বর্তমানে স্টকে আছে (${top.stockQuantity} ${top.unit || 'পিস'})।`
          : 'বর্তমানে স্টক শেষ হতে পারে, নিশ্চিত হতে WhatsApp করুন।';
      return res.json({
        reply:
          matchingProducts.length === 1
            ? `আমাদের কাছে "${top.nameBn}" পাওয়া যাচ্ছে — মূল্য ৳${top.salePrice}/${top.unit || 'পিস'}। ${stockMsg} নিচের কার্ড থেকে সরাসরি কার্টে যোগ করুন:`
            : `আপনার খোঁজার সাথে মিল থাকা ${matchingProducts.length}টি লাইভ পণ্য নিচে দেওয়া হলো — ১-ক্লিকেই কার্টে যোগ করতে পারবেন:`,
        source: 'product_catalog',
        products: matchingProducts.map(toCard),
        actions: ['whatsapp'],
      });
    }

    // 11. Gemini AI (when configured) with full live store context
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI();
        const availableProductsSummary = activeProducts
          .slice(0, 20)
          .map((p: any) => `${p.nameBn} (${p.category}): ৳${p.salePrice}/${p.unit}, স্টক: ${p.stockQuantity}`)
          .join('\n');
        const offersSummary = activeOffers
          .slice(0, 8)
          .map((o: any) => `${o.title}${o.offerPrice ? ` (৳${o.offerPrice})` : ''}`)
          .join(', ');
        const servicesSummary = activeServices.slice(0, 8).map((sv: any) => sv.title).join(', ');

        const systemInstruction = `You are the warm, smart, helpful AI Shopping Assistant for "SUNDARBAN BD" (সুন্দরবন বিডি - পাইকগাছার অনলাইন মার্কেটপ্লেস).
Rules:
1. Reply in clear, friendly, natural Bengali (or English if user asks strictly in English).
2. Delivery area: পাইকগাছা উপজেলা, খুলনা (Paikgacha Upazila).
3. Delivery charges: গদাইপুর/নিকটবর্তী ৳${nearCharge}, পৌরসভা/কপিলমুনি ৳${medCharge}, অন্যান্য ইউনিয়ন আলোচনা সাপেক্ষে। Free delivery over ৳${freeMin}.
4. Payment: Cash on Delivery (COD), bKash, Nagad.
5. Hotline/WhatsApp: ${hotline} / ${secHotline}.
6. Shopkeepers/vendors can message the owner directly from "সেলার কর্নার → মালিকের কাছে মেসেজ".
7. Only the Admin confirms/cancels orders.
8. Live products:\n${availableProductsSummary || 'কোনো পণ্য এখনো যুক্ত হয়নি।'}
9. Active combo packs/offers: ${offersSummary || 'নেই'}
10. Active services: ${servicesSummary || 'নেই'}
11. Keep answers concise, structured, and helpful.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: rawQuery,
          config: {
            systemInstruction,
            maxOutputTokens: 420,
          },
        });

        const reply =
          response.text ||
          `ধন্যবাদ! বিস্তারিত জানতে আমাদের WhatsApp (${hotline}) অথবা সরাসরি মেসেজ অপশনে যোগাযোগ করুন।`;
        return res.json({ reply, source: 'gemini', actions: ['whatsapp'] });
      } catch (err) {
        console.warn('Gemini API call failed, falling back to smart assistant:', err);
      }
    }

    // 12. Smart Contextual Fallback with quick guidance
    return res.json({
      reply: `আমি পাইকগাছার SUNDARBAN BD AI সহকারী! আপনি নিচের বিষয়গুলো জিজ্ঞাসা করতে পারেন:\n• যেকোনো পণ্যের নাম বা দাম (যেমন: "দেশি মুরগি", "৫০০ টাকার নিচে")\n• কম্বো বাজার প্যাক ও সার্ভিসসমূহ\n• ডেলিভারি চার্জ ও পেমেন্ট নিয়ম\n• দোকানদার হিসেবে মালিক/মামার কাছে মেসেজ পাঠানোর নিয়ম`,
      source: 'fallback',
      actions: ['offers', 'services', 'seller', 'whatsapp'],
    });
  });

  // ===================== SEO DIAGNOSTICS & SHORTCUT DOWNLOAD SYSTEM =====================
  app.get('/api/seo/status', (req: Request, res: Response) => {
    const baseUrl = getCanonicalSeoBaseUrl(req);
    const seo = getSeoConfigSnapshot();
    const entries = buildDynamicSitemapEntries(baseUrl);
    const visibleProductsCount = (db.products || []).filter((p: any) => p && p.status !== 'draft' && !p.isHidden).length;
    res.json({
      baseUrl,
      sitemapUrl: `${baseUrl}/sitemap.xml`,
      robotsUrl: `${baseUrl}/robots.txt`,
      sitemapUrlCount: entries.length,
      visibleProductsCount,
      categoriesCount: (db.categories || []).length,
      hasGoogleVerificationMeta: Boolean(seo.googleVerificationCode),
      hasGoogleVerificationFile: Boolean(seo.googleHtmlFileName),
      seoSettings: seo,
    });
  });

  const SHORTCUT_ALLOWED_EXTENSIONS: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.zip': 'application/zip',
    '.apk': 'application/vnd.android.package-archive',
  };
  const MAX_SHORTCUT_BYTES = 15 * 1024 * 1024; // 15 MB
  // 600,000 base64 chars (~450 KB binary) per Firestore doc: safely below 920,000 rule cap and 1 MiB doc limit
  const SHORTCUT_CHUNK_CHARS = 600000;
  const MAX_SHORTCUT_CHUNKS = Math.ceil((MAX_SHORTCUT_BYTES * 4) / 3 / SHORTCUT_CHUNK_CHARS) + 4;

  let shortcutRestoreInFlight: { key: string; promise: Promise<Buffer | null> } | null = null;

  const deleteShortcutFirestoreDocs = async (chunkCount: number, startIndex = 0) => {
    if (!firestoreDb) return;
    const ids: string[] = [];
    if (startIndex === 0) ids.push('active');
    const safeCount = Math.min(Math.max(0, Number(chunkCount) || 0), MAX_SHORTCUT_CHUNKS);
    for (let i = Math.max(0, startIndex); i < safeCount; i++) {
      ids.push(`chunk_${i}`);
    }
    for (let i = 0; i < ids.length; i += 5) {
      const batch = ids.slice(i, i + 5);
      await Promise.all(
        batch.map((id) => deleteDoc(doc(firestoreDb, 'shortcut_files', id)).catch(() => {}))
      );
    }
  };

  const writeChunkWithRetry = async (docId: string, payload: Record<string, any>) => {
    if (!firestoreDb) return;
    try {
      await setDoc(doc(firestoreDb, 'shortcut_files', docId), payload);
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 350));
      await setDoc(doc(firestoreDb, 'shortcut_files', docId), payload).catch(() => {
        throw firstErr;
      });
    }
  };

  const restoreShortcutChunksFromFirestore = async (
    shortcut: Record<string, any>
  ): Promise<Buffer | null> => {
    if (!firestoreDb) return null;
    const chunkCount = Number(shortcut.chunkCount) || 0;
    if (chunkCount <= 0 || chunkCount > MAX_SHORTCUT_CHUNKS) return null;

    const key = `${String(shortcut.storedFileName || '')}:${String(shortcut.updatedAt || '')}:${chunkCount}`;
    if (shortcutRestoreInFlight && shortcutRestoreInFlight.key === key) {
      return shortcutRestoreInFlight.promise;
    }

    const promise = (async (): Promise<Buffer | null> => {
      try {
        const parts = new Array<string>(chunkCount);
        for (let i = 0; i < chunkCount; i += 6) {
          const end = Math.min(i + 6, chunkCount);
          const snaps = await Promise.all(
            Array.from({ length: end - i }, (_, offset) =>
              getDoc(doc(firestoreDb, 'shortcut_files', `chunk_${i + offset}`))
            )
          );
          for (let offset = 0; offset < snaps.length; offset++) {
            const snap = snaps[offset];
            if (!snap.exists()) {
              console.warn(`Shortcut chunk missing: chunk_${i + offset}`);
              return null;
            }
            const data = snap.data() || {};
            if (typeof data.dataBase64 !== 'string' || data.dataBase64.length === 0) {
              console.warn(`Shortcut chunk empty: chunk_${i + offset}`);
              return null;
            }
            parts[i + offset] = data.dataBase64;
          }
        }

        const buf = Buffer.from(parts.join(''), 'base64');
        const expectedSize = Number(shortcut.fileSize) || 0;
        if (!buf.length) return null;
        if (expectedSize > 0 && buf.length !== expectedSize) {
          console.warn(
            `Shortcut restored size mismatch: expected ${expectedSize}, got ${buf.length}`
          );
          return null;
        }

        // Cache reassembled file atomically back to local disk so subsequent downloads need 0 Firestore reads
        if (shortcut.storedFileName) {
          const cachePath = path.join(DOWNLOADS_DIR, path.basename(shortcut.storedFileName));
          const tmpPath = `${cachePath}.tmp-${Date.now()}`;
          try {
            await fs.promises.writeFile(tmpPath, buf);
            await fs.promises.rename(tmpPath, cachePath);
          } catch {
            fs.promises.unlink(tmpPath).catch(() => {});
          }
        }
        return buf;
      } catch (err) {
        console.warn('Shortcut chunk restore error:', err);
        return null;
      } finally {
        if (shortcutRestoreInFlight?.key === key) {
          shortcutRestoreInFlight = null;
        }
      }
    })();

    shortcutRestoreInFlight = { key, promise };
    return promise;
  };

  const sanitizeShortcutFileName = (rawName: string): { displayFileName: string; ext: string; asciiName: string } => {
    const base = path.basename(String(rawName || 'file').replace(/[\\/\0]/g, '_')).trim();
    const ext = path.extname(base).toLowerCase();
    const stem = (base.slice(0, ext ? base.length - ext.length : base.length) || 'sundarban-bd-file')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
      .replace(/\s+/g, '-')
      .slice(0, 80);
    const displayFileName = `${stem || 'sundarban-bd-file'}${ext}`;
    const asciiStem = (stem.replace(/[^a-zA-Z0-9._-]/g, '_') || 'sundarban-bd-file').slice(0, 60);
    const asciiName = `${asciiStem}${ext}`;
    return { displayFileName, ext, asciiName };
  };

  app.post('/api/admin/shortcut-download/upload', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    try {
      const { fileName, dataBase64, buttonLabel, enabled, externalStorageUrl } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'ফাইলের নাম পাওয়া যায়নি।' });
      }
      if (!dataBase64 || typeof dataBase64 !== 'string') {
        return res.status(400).json({ error: 'ফাইলের ডেটা পাওয়া যায়নি।' });
      }

      const { displayFileName, ext, asciiName } = sanitizeShortcutFileName(fileName);
      const safeMime = SHORTCUT_ALLOWED_EXTENSIONS[ext];
      if (!safeMime) {
        return res.status(400).json({
          error: `এই ফাইল ফরম্যাট (${ext || 'অজানা'}) অনুমোদিত নয়। অনুমোদিত: PDF, JPG, PNG, WEBP, SVG, DOC/DOCX, XLS/XLSX, TXT, CSV, ZIP, APK।`,
        });
      }

      const rawBase64 = dataBase64.includes(',') ? dataBase64.split(',').slice(1).join(',') : dataBase64;
      const cleanBase64 = rawBase64.replace(/\s+/g, '');
      const fileBuffer = Buffer.from(cleanBase64, 'base64');
      if (!fileBuffer.length) {
        return res.status(400).json({ error: 'ফাইলটি খালি বা পড়া যাচ্ছে না।' });
      }
      if (fileBuffer.length > MAX_SHORTCUT_BYTES) {
        return res.status(400).json({ error: 'সর্বোচ্চ ১৫ মেগাবাইট (15MB) পর্যন্ত ফাইল আপলোড করা যাবে।' });
      }

      const prevShortcut = ((db.settings as any)?.shortcutDownload || {}) as Record<string, any>;
      const prevStoredName = String(prevShortcut.storedFileName || '').trim();
      const prevChunkCount = Number(prevShortcut.chunkCount) || 0;
      const storedFileName = `shortcut-${Date.now()}-${asciiName}`;
      const targetPath = path.join(DOWNLOADS_DIR, storedFileName);
      await fs.promises.writeFile(targetPath, fileBuffer);

      if (prevStoredName && prevStoredName !== storedFileName) {
        const oldPath = path.join(DOWNLOADS_DIR, path.basename(prevStoredName));
        fs.promises.unlink(oldPath).catch(() => {});
      }

      const now = new Date().toISOString();
      const validExternal =
        typeof externalStorageUrl === 'string' && /^https?:\/\//i.test(externalStorageUrl.trim())
          ? externalStorageUrl.trim()
          : '';

      let savedChunkCount = 0;
      let backupWarning = '';
      if (firestoreDb) {
        const chunks: string[] = [];
        for (let offset = 0; offset < cleanBase64.length; offset += SHORTCUT_CHUNK_CHARS) {
          chunks.push(cleanBase64.slice(offset, offset + SHORTCUT_CHUNK_CHARS));
        }

        try {
          for (let i = 0; i < chunks.length; i += 4) {
            const batch = chunks.slice(i, i + 4);
            await Promise.all(
              batch.map((chunkData, offset) =>
                writeChunkWithRetry(
                  `chunk_${i + offset}`,
                  sanitizeForFirestore({
                    fileName: displayFileName,
                    mimeType: safeMime,
                    fileSize: fileBuffer.length,
                    dataBase64: chunkData,
                    chunkIndex: i + offset,
                    totalChunks: chunks.length,
                    updatedAt: now,
                  })
                )
              )
            );
          }
          savedChunkCount = chunks.length;

          // Remove legacy single-doc backup and any excess chunks from a previously larger file
          await deleteDoc(doc(firestoreDb, 'shortcut_files', 'active')).catch(() => {});
          if (prevChunkCount > savedChunkCount) {
            await deleteShortcutFirestoreDocs(prevChunkCount, savedChunkCount);
          }
        } catch (chunkErr) {
          console.warn('Shortcut chunked firestore backup warning:', chunkErr);
          savedChunkCount = 0;
          backupWarning =
            'ফাইলটি সার্ভারে সেভ হয়েছে, কিন্তু স্থায়ী ক্লাউড ব্যাকআপ তৈরি করা যায়নি। সার্ভার রিস্টার্টের আগে আবার আপলোড করে নিন।';
          if (chunks.length > 0) {
            await deleteShortcutFirestoreDocs(Math.max(chunks.length, prevChunkCount), 0).catch(() => {});
          }
        }
      }

      shortcutRestoreInFlight = null;

      const nextShortcut = {
        enabled: enabled !== false,
        buttonLabel: String(buttonLabel || prevShortcut.buttonLabel || 'ডাউনলোড করুন').trim() || 'ডাউনলোড করুন',
        fileName: displayFileName,
        mimeType: safeMime,
        fileSize: fileBuffer.length,
        storageType: validExternal ? ('storage' as const) : ('server' as const),
        downloadUrl: validExternal || '/api/shortcut-download/file',
        storedFileName,
        chunkCount: savedChunkCount,
        updatedAt: now,
        downloadCount: Number(prevShortcut.downloadCount) || 0,
      };

      (db.settings as any).shortcutDownload = nextShortcut;
      (db.settings as any).updatedAt = now;

      if (firestoreDb) {
        await setDoc(
          doc(firestoreDb, 'settings', 'general'),
          sanitizeForFirestore({ shortcutDownload: nextShortcut, updatedAt: now }),
          { merge: true }
        );
      }
      saveDatabase(db);
      await bumpSyncMeta('shortcut_download_upload');
      res.json({
        success: true,
        shortcutDownload: nextShortcut,
        cloudBackedUp: savedChunkCount > 0 || Boolean(validExternal),
        ...(backupWarning ? { warning: backupWarning } : {}),
      });
    } catch (err) {
      console.error('Shortcut download upload err:', err);
      res.status(500).json({ error: 'ফাইল আপলোড করতে সার্ভার সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/admin/shortcut-download', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { enabled, buttonLabel, fileName, externalUrl } = req.body || {};
    const prev = ((db.settings as any)?.shortcutDownload || {}) as Record<string, any>;
    const now = new Date().toISOString();

    let nextDownloadUrl = String(prev.downloadUrl || '');
    let nextStorageType = (prev.storageType || 'server') as 'server' | 'storage' | 'url';
    let nextFileName = String(fileName || prev.fileName || '').trim();
    let nextMime = String(prev.mimeType || 'application/octet-stream');
    let nextSize = Number(prev.fileSize || 0);
    let nextStoredFile = String(prev.storedFileName || '');
    let nextChunkCount = Number(prev.chunkCount) || 0;

    if (typeof externalUrl === 'string' && externalUrl.trim()) {
      const cleanedUrl = externalUrl.trim();
      if (!/^https?:\/\//i.test(cleanedUrl) && cleanedUrl !== '/api/shortcut-download/file') {
        return res.status(400).json({ error: 'সঠিক http:// বা https:// ডাউনলোড লিংক দিন।' });
      }
      nextDownloadUrl = cleanedUrl;
      if (cleanedUrl !== '/api/shortcut-download/file') {
        if (prev.storedFileName) {
          const oldPath = path.join(DOWNLOADS_DIR, path.basename(prev.storedFileName));
          fs.promises.unlink(oldPath).catch(() => {});
        }
        if (firestoreDb && nextChunkCount > 0) {
          await deleteShortcutFirestoreDocs(nextChunkCount, 0).catch(() => {});
        }
        shortcutRestoreInFlight = null;
        nextStorageType = 'url';
        nextStoredFile = '';
        nextChunkCount = 0;
        if (!nextFileName) {
          try {
            const urlPath = new URL(cleanedUrl).pathname;
            nextFileName = path.basename(urlPath) || 'sundarban-bd-download';
          } catch {
            nextFileName = 'sundarban-bd-download';
          }
        }
        const ext = path.extname(nextFileName).toLowerCase();
        nextMime = SHORTCUT_ALLOWED_EXTENSIONS[ext] || 'application/octet-stream';
        nextSize = 0;
      }
    }

    const nextShortcut = {
      enabled: typeof enabled === 'boolean' ? enabled : Boolean(prev.enabled),
      buttonLabel: String(buttonLabel ?? prev.buttonLabel ?? 'ডাউনলোড করুন').trim() || 'ডাউনলোড করুন',
      fileName: nextFileName,
      mimeType: nextMime,
      fileSize: nextSize,
      storageType: nextStorageType,
      downloadUrl: nextDownloadUrl,
      storedFileName: nextStoredFile,
      chunkCount: nextChunkCount,
      updatedAt: now,
      downloadCount: Number(prev.downloadCount) || 0,
    };

    (db.settings as any).shortcutDownload = nextShortcut;
    (db.settings as any).updatedAt = now;
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        sanitizeForFirestore({ shortcutDownload: nextShortcut, updatedAt: now }),
        { merge: true }
      ).catch(() => {});
    }
    saveDatabase(db);
    await bumpSyncMeta('shortcut_download_update');
    res.json({ success: true, shortcutDownload: nextShortcut });
  });

  app.delete('/api/admin/shortcut-download', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    const prev = ((db.settings as any)?.shortcutDownload || {}) as Record<string, any>;
    const prevChunkCount = Number(prev.chunkCount) || 0;
    if (prev.storedFileName) {
      const target = path.join(DOWNLOADS_DIR, path.basename(prev.storedFileName));
      fs.promises.unlink(target).catch(() => {});
    }
    if (firestoreDb) {
      await deleteShortcutFirestoreDocs(prevChunkCount, 0).catch(() => {});
    }
    shortcutRestoreInFlight = null;
    const now = new Date().toISOString();
    const cleared = {
      enabled: false,
      buttonLabel: 'ডাউনলোড করুন',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      storageType: 'server' as const,
      downloadUrl: '',
      storedFileName: '',
      chunkCount: 0,
      updatedAt: now,
      downloadCount: 0,
    };
    (db.settings as any).shortcutDownload = cleared;
    (db.settings as any).updatedAt = now;
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        sanitizeForFirestore({ shortcutDownload: cleared, updatedAt: now }),
        { merge: true }
      ).catch(() => {});
    }
    saveDatabase(db);
    await bumpSyncMeta('shortcut_download_delete');
    res.json({ success: true, shortcutDownload: cleared });
  });

  const toPdfAscii = (input: string) =>
    String(input || '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const buildDefaultCatalogPdfBuffer = (): Buffer => {
    const activeProds = (db.products || []).filter((p: any) => !p.isHidden);
    const shareLink = String((db.settings as any)?.customDomainUrl || '').trim() || 'https://tinyurl.com/Sundarbanbd';
    const hotline = String((db.settings as any)?.officialPhone || '01932-813616').trim();
    const secPhone = String((db.settings as any)?.secondaryPhone || '01913178633').trim();

    const lines: Array<{ text: string; bold?: boolean; size?: number }> = [
      { text: 'SUNDARBAN BD - Official Online Marketplace', bold: true, size: 16 },
      { text: `Order Online: ${toPdfAscii(shareLink)}`, size: 11 },
      { text: `Hotline / WhatsApp: ${toPdfAscii(hotline)} / ${toPdfAscii(secPhone)}`, size: 10 },
      { text: 'Location: Paikgacha Bazar, Paikgacha, Khulna, Bangladesh', size: 10 },
      { text: '--------------------------------------------------------------------------', size: 10 },
      { text: `Live Product Price List (${activeProds.length} Items):`, bold: true, size: 12 },
    ];

    activeProds.slice(0, 60).forEach((p: any, idx: number) => {
      const enTitle = toPdfAscii(p.nameEn || '') || `Product ${idx + 1}`;
      const unitTxt = toPdfAscii(p.unit || 'Piece') || 'Piece';
      const priceTxt = Number(p.salePrice || 0).toLocaleString('en-US');
      const line = `${idx + 1}. ${enTitle.slice(0, 48)}  -  BDT ${priceTxt} / ${unitTxt}`;
      lines.push({ text: line, size: 10 });
    });

    lines.push({ text: '--------------------------------------------------------------------------', size: 10 });
    lines.push({ text: 'Thank you for shopping with SUNDARBAN BD!', bold: true, size: 11 });

    // Split into pages of up to 38 lines
    const pagesLines: typeof lines[] = [];
    for (let i = 0; i < lines.length; i += 38) {
      pagesLines.push(lines.slice(i, i + 38));
    }

    const objects: string[] = [];
    // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
    objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    const pageObjNums: number[] = [];
    const contentObjNums: number[] = [];
    let nextObj = 5;

    for (let pIdx = 0; pIdx < pagesLines.length; pIdx++) {
      pageObjNums.push(nextObj++);
      contentObjNums.push(nextObj++);
    }

    objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`);
    objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
    objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

    for (let pIdx = 0; pIdx < pagesLines.length; pIdx++) {
      const pNum = pageObjNums[pIdx];
      const cNum = contentObjNums[pIdx];
      objects.push(
        `${pNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cNum} 0 R >>\nendobj\n`
      );
      let stream = 'BT\n';
      let y = 790;
      for (const item of pagesLines[pIdx]) {
        const font = item.bold ? '/F2' : '/F1';
        const size = item.size || 10;
        stream += `${font} ${size} Tf\n1 0 0 1 48 ${y} Tm\n(${toPdfAscii(item.text)}) Tj\n`;
        y -= size + 7;
      }
      stream += 'ET\n';
      objects.push(`${cNum} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`);
    }

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += obj;
    }
    const xrefStart = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    return Buffer.from(pdf, 'utf8');
  };

  app.get('/api/shortcut-download/file', async (_req: Request, res: Response) => {
    const shortcut = ((db.settings as any)?.shortcutDownload || {}) as Record<string, any>;
    const chunkCount = Number(shortcut.chunkCount) || 0;
    const hasCustomFile = Boolean(
      shortcut.storedFileName ||
        chunkCount > 0 ||
        (shortcut.downloadUrl && shortcut.downloadUrl !== '/api/shortcut-download/file')
    );

    const { displayFileName, ext, asciiName } = sanitizeShortcutFileName(
      shortcut.fileName || shortcut.storedFileName || 'SUNDARBAN-BD-Catalog.pdf'
    );
    const safeMime = SHORTCUT_ALLOWED_EXTENSIONS[ext] || shortcut.mimeType || 'application/octet-stream';

    const sendAttachmentHeaders = (byteLength?: number, overrideName?: string, overrideMime?: string) => {
      const outName = overrideName || displayFileName;
      const outAscii = overrideName || asciiName;
      res.setHeader('Content-Type', overrideMime || safeMime);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${outAscii}"; filename*=UTF-8''${encodeURIComponent(outName)}`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', 'sandbox');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      if (typeof byteLength === 'number' && byteLength > 0) {
        res.setHeader('Content-Length', String(byteLength));
      }
    };

    const bumpCount = () => {
      try {
        if (!(db.settings as any).shortcutDownload) {
          (db.settings as any).shortcutDownload = { ...initialSettings.shortcutDownload };
        }
        (db.settings as any).shortcutDownload.downloadCount =
          (Number((db.settings as any).shortcutDownload?.downloadCount) || 0) + 1;
        saveDatabase(db);
      } catch {}
    };

    if (hasCustomFile) {
      const expectedSize = Number(shortcut.fileSize) || 0;

      // 1. Fast local disk check
      if (shortcut.storedFileName) {
        const localPath = path.join(DOWNLOADS_DIR, path.basename(shortcut.storedFileName));
        if (fs.existsSync(localPath)) {
          try {
            const stat = fs.statSync(localPath);
            if (stat.size > 0 && (expectedSize <= 0 || stat.size === expectedSize)) {
              bumpCount();
              sendAttachmentHeaders(stat.size);
              return fs.createReadStream(localPath).pipe(res);
            }
          } catch {}
        }
      }

      // 2. Restore chunked backup from Firestore (supports files up to 15 MB across server restarts)
      if (firestoreDb && chunkCount > 0) {
        const restored = await restoreShortcutChunksFromFirestore(shortcut);
        if (restored && restored.length > 0) {
          bumpCount();
          sendAttachmentHeaders(restored.length);
          return res.status(200).send(restored);
        }
      }

      // 3. Legacy single-doc Firestore backup fallback (only when file matches configured name)
      if (firestoreDb && chunkCount === 0) {
        try {
          const snap = await getDoc(doc(firestoreDb, 'shortcut_files', 'active'));
          if (snap.exists()) {
            const data = snap.data() || {};
            const legacyMatches =
              !shortcut.fileName ||
              String(data.fileName || '').trim().toLowerCase() === displayFileName.trim().toLowerCase();
            if (legacyMatches && typeof data.dataBase64 === 'string' && data.dataBase64.length > 0) {
              const buf = Buffer.from(data.dataBase64, 'base64');
              if (buf.length > 0 && (expectedSize <= 0 || buf.length === expectedSize)) {
                if (shortcut.storedFileName) {
                  const cachePath = path.join(DOWNLOADS_DIR, path.basename(shortcut.storedFileName));
                  fs.promises.writeFile(cachePath, buf).catch(() => {});
                }
                bumpCount();
                sendAttachmentHeaders(buf.length);
                return res.status(200).send(buf);
              }
            }
          }
        } catch {}
      }

      // 4. Proxy remote Storage/external URL cleanly as same-origin attachment so <a download> never fails CORS
      if (shortcut.downloadUrl && /^https?:\/\//i.test(shortcut.downloadUrl)) {
        try {
          const upstream = await fetch(shortcut.downloadUrl);
          if (upstream.ok) {
            const arrBuf = await upstream.arrayBuffer();
            const buf = Buffer.from(arrBuf);
            if (buf.length > 0) {
              if (shortcut.storedFileName && (expectedSize <= 0 || buf.length === expectedSize)) {
                const cachePath = path.join(DOWNLOADS_DIR, path.basename(shortcut.storedFileName));
                fs.promises.writeFile(cachePath, buf).catch(() => {});
              }
              bumpCount();
              sendAttachmentHeaders(buf.length);
              return res.status(200).send(buf);
            }
          }
        } catch {}
      }

      // Never silently substitute SUNDARBAN-BD-Catalog.pdf when a custom file (e.g. APK) is configured!
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.status(503).json({
        error:
          'ডাউনলোড ফাইলটি সাময়িকভাবে পাওয়া যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন অথবা অ্যাডমিন প্যানেল থেকে ফাইলটি পুনরায় আপলোড করুন।',
        fileName: displayFileName,
      });
    }

    // 5. Built-in instant direct download fallback ONLY when no custom file is configured
    const pdfBuf = buildDefaultCatalogPdfBuffer();
    bumpCount();
    sendAttachmentHeaders(pdfBuf.length, 'SUNDARBAN-BD-Catalog.pdf', 'application/pdf');
    return res.status(200).send(pdfBuf);
  });

  // ===================== COMPUTER (PC / MAC) APP DOWNLOAD SYSTEM =====================
  const PC_ALLOWED_EXTENSIONS: Record<string, string> = {
    '.exe': 'application/vnd.microsoft.portable-executable',
    '.msi': 'application/x-msi',
    '.msix': 'application/msix',
    '.msixbundle': 'application/msixbundle',
    '.dmg': 'application/x-apple-diskimage',
    '.pkg': 'application/octet-stream',
    '.zip': 'application/zip',
    '.appimage': 'application/octet-stream',
    '.deb': 'application/vnd.debian.binary-package',
    '.bat': 'application/octet-stream',
    '.shortcut': 'application/octet-stream',
  };

  let pcRestoreInFlight: { key: string; promise: Promise<Buffer | null> } | null = null;

  const deletePcFirestoreDocs = async (chunkCount: number, startIndex = 0) => {
    if (!firestoreDb) return;
    const ids: string[] = [];
    const safeCount = Math.min(Math.max(0, Number(chunkCount) || 0), MAX_SHORTCUT_CHUNKS);
    for (let i = Math.max(0, startIndex); i < safeCount; i++) {
      ids.push(`pc_chunk_${i}`);
    }
    for (let i = 0; i < ids.length; i += 5) {
      const batch = ids.slice(i, i + 5);
      await Promise.all(
        batch.map((id) => deleteDoc(doc(firestoreDb, 'shortcut_files', id)).catch(() => {}))
      );
    }
  };

  const restorePcChunksFromFirestore = async (
    pcCfg: Record<string, any>
  ): Promise<Buffer | null> => {
    if (!firestoreDb) return null;
    const chunkCount = Number(pcCfg.chunkCount) || 0;
    if (chunkCount <= 0 || chunkCount > MAX_SHORTCUT_CHUNKS) return null;

    const key = `pc:${String(pcCfg.storedFileName || '')}:${String(pcCfg.updatedAt || '')}:${chunkCount}`;
    if (pcRestoreInFlight && pcRestoreInFlight.key === key) {
      return pcRestoreInFlight.promise;
    }

    const promise = (async (): Promise<Buffer | null> => {
      try {
        const parts = new Array<string>(chunkCount);
        for (let i = 0; i < chunkCount; i += 6) {
          const end = Math.min(i + 6, chunkCount);
          const snaps = await Promise.all(
            Array.from({ length: end - i }, (_, offset) =>
              getDoc(doc(firestoreDb, 'shortcut_files', `pc_chunk_${i + offset}`))
            )
          );
          for (let offset = 0; offset < snaps.length; offset++) {
            const snap = snaps[offset];
            if (!snap.exists()) return null;
            const data = snap.data() || {};
            if (typeof data.dataBase64 !== 'string' || data.dataBase64.length === 0) return null;
            parts[i + offset] = data.dataBase64;
          }
        }
        const buf = Buffer.from(parts.join(''), 'base64');
        const expectedSize = Number(pcCfg.fileSize) || 0;
        if (!buf.length) return null;
        if (expectedSize > 0 && buf.length !== expectedSize) return null;

        if (pcCfg.storedFileName) {
          const cachePath = path.join(DOWNLOADS_DIR, path.basename(pcCfg.storedFileName));
          const tmpPath = `${cachePath}.tmp-${Date.now()}`;
          try {
            await fs.promises.writeFile(tmpPath, buf);
            await fs.promises.rename(tmpPath, cachePath);
          } catch {
            fs.promises.unlink(tmpPath).catch(() => {});
          }
        }
        return buf;
      } catch (err) {
        console.warn('PC chunk restore error:', err);
        return null;
      } finally {
        if (pcRestoreInFlight?.key === key) {
          pcRestoreInFlight = null;
        }
      }
    })();

    pcRestoreInFlight = { key, promise };
    return promise;
  };

  app.post('/api/admin/pc-download/upload', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    try {
      const { fileName, dataBase64, buttonLabel, enabled, externalStorageUrl } = req.body || {};
      if (!fileName || typeof fileName !== 'string') {
        return res.status(400).json({ error: 'ফাইলের নাম পাওয়া যায়নি।' });
      }
      if (!dataBase64 || typeof dataBase64 !== 'string') {
        return res.status(400).json({ error: 'ফাইলের ডেটা পাওয়া যায়নি।' });
      }

      const { displayFileName, ext, asciiName } = sanitizeShortcutFileName(fileName);
      const safeMime = PC_ALLOWED_EXTENSIONS[ext];
      if (!safeMime) {
        return res.status(400).json({
          error: `এই ফাইল ফরম্যাট (${ext || 'অজানা'}) কম্পিউটার অ্যাপের জন্য অনুমোদিত নয়। অনুমোদিত: .exe, .msi, .msix, .msixbundle, .dmg, .pkg, .zip, .appimage, .deb।`,
        });
      }

      const rawBase64 = dataBase64.includes(',') ? dataBase64.split(',').slice(1).join(',') : dataBase64;
      const cleanBase64 = rawBase64.replace(/\s+/g, '');
      const fileBuffer = Buffer.from(cleanBase64, 'base64');
      if (!fileBuffer.length) {
        return res.status(400).json({ error: 'ফাইলটি খালি বা পড়া যাচ্ছে না।' });
      }
      if (fileBuffer.length > MAX_SHORTCUT_BYTES) {
        return res.status(400).json({
          error: 'সর্বোচ্চ ১৫ মেগাবাইট (15MB) পর্যন্ত সরাসরি আপলোড করা যাবে। বড় ফাইলের জন্য নিচের "ডাইরেক্ট ডাউনলোড URL লিংক" ব্যবহার করুন।',
        });
      }

      const prevPc = ((db.settings as any)?.pcDownload || {}) as Record<string, any>;
      const prevStoredName = String(prevPc.storedFileName || '').trim();
      const prevChunkCount = Number(prevPc.chunkCount) || 0;
      const storedFileName = `pc-${Date.now()}-${asciiName}`;
      const targetPath = path.join(DOWNLOADS_DIR, storedFileName);
      await fs.promises.writeFile(targetPath, fileBuffer);

      if (prevStoredName && prevStoredName !== storedFileName) {
        const oldPath = path.join(DOWNLOADS_DIR, path.basename(prevStoredName));
        fs.promises.unlink(oldPath).catch(() => {});
      }

      const now = new Date().toISOString();
      const validExternal =
        typeof externalStorageUrl === 'string' && /^https?:\/\//i.test(externalStorageUrl.trim())
          ? externalStorageUrl.trim()
          : '';

      let savedChunkCount = 0;
      let backupWarning = '';
      if (firestoreDb) {
        const chunks: string[] = [];
        for (let offset = 0; offset < cleanBase64.length; offset += SHORTCUT_CHUNK_CHARS) {
          chunks.push(cleanBase64.slice(offset, offset + SHORTCUT_CHUNK_CHARS));
        }

        try {
          for (let i = 0; i < chunks.length; i += 4) {
            const batch = chunks.slice(i, i + 4);
            await Promise.all(
              batch.map((chunkData, offset) =>
                writeChunkWithRetry(
                  `pc_chunk_${i + offset}`,
                  sanitizeForFirestore({
                    fileName: displayFileName,
                    mimeType: safeMime,
                    fileSize: fileBuffer.length,
                    dataBase64: chunkData,
                    chunkIndex: i + offset,
                    totalChunks: chunks.length,
                    updatedAt: now,
                  })
                )
              )
            );
          }
          savedChunkCount = chunks.length;
          if (prevChunkCount > savedChunkCount) {
            await deletePcFirestoreDocs(prevChunkCount, savedChunkCount);
          }
        } catch (chunkErr) {
          console.warn('PC download chunked firestore backup warning:', chunkErr);
          savedChunkCount = 0;
          backupWarning =
            'ফাইলটি সার্ভারে সেভ হয়েছে, কিন্তু স্থায়ী ক্লাউড ব্যাকআপ তৈরি করা যায়নি। বড় ফাইলের জন্য লিংক ব্যবহার করা ভালো।';
          if (chunks.length > 0) {
            await deletePcFirestoreDocs(Math.max(chunks.length, prevChunkCount), 0).catch(() => {});
          }
        }
      }

      pcRestoreInFlight = null;

      const nextPc = {
        enabled: enabled !== false,
        buttonLabel: String(buttonLabel || prevPc.buttonLabel || 'PC অ্যাপ ডাউনলোড').trim() || 'PC অ্যাপ ডাউনলোড',
        fileName: displayFileName,
        mimeType: safeMime,
        fileSize: fileBuffer.length,
        storageType: validExternal ? ('storage' as const) : ('server' as const),
        downloadUrl: validExternal || '/api/pc-download/file',
        storedFileName,
        chunkCount: savedChunkCount,
        updatedAt: now,
        downloadCount: Number(prevPc.downloadCount) || 0,
      };

      (db.settings as any).pcDownload = nextPc;
      (db.settings as any).updatedAt = now;
      if (firestoreDb) {
        await setDoc(
          doc(firestoreDb, 'settings', 'general'),
          sanitizeForFirestore({ pcDownload: nextPc, updatedAt: now }),
          { merge: true }
        );
      }
      saveDatabase(db);
      bumpSyncMeta('pc_download_upload').catch(() => {});
      res.json({
        success: true,
        pcDownload: nextPc,
        cloudBackedUp: savedChunkCount > 0 || Boolean(validExternal),
        ...(backupWarning ? { warning: backupWarning } : {}),
      });
    } catch (err) {
      console.error('PC download upload err:', err);
      res.status(500).json({ error: 'কম্পিউটার ফাইল আপলোড করতে সার্ভার সমস্যা হয়েছে।' });
    }
  });

  app.put('/api/admin/pc-download', checkAdminToken, async (req: Request, res: Response) => {
    mutationEpoch += 1;
    const { enabled, buttonLabel, fileName, externalUrl } = req.body || {};
    const prev = ((db.settings as any)?.pcDownload || {}) as Record<string, any>;
    const now = new Date().toISOString();

    let nextDownloadUrl = String(prev.downloadUrl || '');
    let nextStorageType = (prev.storageType || 'server') as 'server' | 'storage' | 'url';
    let nextFileName = String(fileName || prev.fileName || '').trim();
    let nextMime = String(prev.mimeType || 'application/octet-stream');
    let nextSize = Number(prev.fileSize || 0);
    let nextStoredFile = String(prev.storedFileName || '');
    let nextChunkCount = Number(prev.chunkCount) || 0;

    if (typeof externalUrl === 'string' && externalUrl.trim()) {
      const cleanedUrl = externalUrl.trim();
      if (!/^https?:\/\//i.test(cleanedUrl) && cleanedUrl !== '/api/pc-download/file') {
        return res.status(400).json({ error: 'সঠিক http:// বা https:// ডাউনলোড লিংক দিন।' });
      }
      nextDownloadUrl = cleanedUrl;
      if (cleanedUrl !== '/api/pc-download/file') {
        if (prev.storedFileName) {
          const oldPath = path.join(DOWNLOADS_DIR, path.basename(prev.storedFileName));
          fs.promises.unlink(oldPath).catch(() => {});
        }
        if (firestoreDb && nextChunkCount > 0) {
          await deletePcFirestoreDocs(nextChunkCount, 0).catch(() => {});
        }
        pcRestoreInFlight = null;
        nextStorageType = 'url';
        nextStoredFile = '';
        nextChunkCount = 0;
        if (!nextFileName) {
          try {
            const urlPath = new URL(cleanedUrl).pathname;
            nextFileName = path.basename(urlPath) || 'SUNDARBAN-BD-Setup.exe';
          } catch {
            nextFileName = 'SUNDARBAN-BD-Setup.exe';
          }
        }
        const ext = path.extname(nextFileName).toLowerCase();
        nextMime = PC_ALLOWED_EXTENSIONS[ext] || 'application/octet-stream';
        nextSize = 0;
      }
    }

    const nextPc = {
      enabled: typeof enabled === 'boolean' ? enabled : Boolean(prev.enabled),
      buttonLabel: String(buttonLabel ?? prev.buttonLabel ?? 'PC অ্যাপ ডাউনলোড').trim() || 'PC অ্যাপ ডাউনলোড',
      fileName: nextFileName,
      mimeType: nextMime,
      fileSize: nextSize,
      storageType: nextStorageType,
      downloadUrl: nextDownloadUrl,
      storedFileName: nextStoredFile,
      chunkCount: nextChunkCount,
      updatedAt: now,
      downloadCount: Number(prev.downloadCount) || 0,
    };

    (db.settings as any).pcDownload = nextPc;
    (db.settings as any).updatedAt = now;
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        sanitizeForFirestore({ pcDownload: nextPc, updatedAt: now }),
        { merge: true }
      ).catch(() => {});
    }
    saveDatabase(db);
    bumpSyncMeta('pc_download_update').catch(() => {});
    res.json({ success: true, pcDownload: nextPc });
  });

  app.delete('/api/admin/pc-download', checkAdminToken, async (_req: Request, res: Response) => {
    mutationEpoch += 1;
    const prev = ((db.settings as any)?.pcDownload || {}) as Record<string, any>;
    const prevChunkCount = Number(prev.chunkCount) || 0;
    if (prev.storedFileName) {
      const target = path.join(DOWNLOADS_DIR, path.basename(prev.storedFileName));
      fs.promises.unlink(target).catch(() => {});
    }
    if (firestoreDb && prevChunkCount > 0) {
      await deletePcFirestoreDocs(prevChunkCount, 0).catch(() => {});
    }
    pcRestoreInFlight = null;
    const now = new Date().toISOString();
    const cleared = {
      enabled: false,
      buttonLabel: 'PC অ্যাপ ডাউনলোড',
      fileName: '',
      mimeType: '',
      fileSize: 0,
      storageType: 'server' as const,
      downloadUrl: '',
      storedFileName: '',
      chunkCount: 0,
      updatedAt: now,
      downloadCount: 0,
    };
    (db.settings as any).pcDownload = cleared;
    (db.settings as any).updatedAt = now;
    if (firestoreDb) {
      await setDoc(
        doc(firestoreDb, 'settings', 'general'),
        sanitizeForFirestore({ pcDownload: cleared, updatedAt: now }),
        { merge: true }
      ).catch(() => {});
    }
    saveDatabase(db);
    bumpSyncMeta('pc_download_delete').catch(() => {});
    res.json({ success: true, pcDownload: cleared });
  });

  app.get('/api/pc-download/file', async (_req: Request, res: Response) => {
    const pcCfg = ((db.settings as any)?.pcDownload || {}) as Record<string, any>;
    const chunkCount = Number(pcCfg.chunkCount) || 0;
    const hasCustomFile = Boolean(
      pcCfg.storedFileName ||
        chunkCount > 0 ||
        (pcCfg.downloadUrl && pcCfg.downloadUrl !== '/api/pc-download/file')
    );

    if (!hasCustomFile) {
      return res.status(404).json({
        error: 'এখনো কোনো কম্পিউটার (PC) ইনস্টলার ফাইল যুক্ত করা হয়নি। ব্রাউজার থেকে ১-ক্লিকে ডেস্কটপ অ্যাপ ইনস্টল করুন।',
      });
    }

    const { displayFileName, ext, asciiName } = sanitizeShortcutFileName(
      pcCfg.fileName || pcCfg.storedFileName || 'SUNDARBAN-BD-Setup.exe'
    );
    const safeMime = PC_ALLOWED_EXTENSIONS[ext] || pcCfg.mimeType || 'application/octet-stream';

    const sendAttachmentHeaders = (byteLength?: number) => {
      res.setHeader('Content-Type', safeMime);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(displayFileName)}`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', 'sandbox');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      if (typeof byteLength === 'number' && byteLength > 0) {
        res.setHeader('Content-Length', String(byteLength));
      }
    };

    const bumpCount = () => {
      try {
        if (!(db.settings as any).pcDownload) {
          (db.settings as any).pcDownload = { ...initialSettings.pcDownload };
        }
        (db.settings as any).pcDownload.downloadCount =
          (Number((db.settings as any).pcDownload?.downloadCount) || 0) + 1;
        saveDatabase(db);
      } catch {}
    };

    // For external URLs (Google Drive / GitHub Releases / MediaFire / Dropbox), redirect directly to avoid proxying huge 50-100MB installers
    if (
      pcCfg.storageType === 'url' &&
      pcCfg.downloadUrl &&
      /^https?:\/\//i.test(String(pcCfg.downloadUrl))
    ) {
      bumpCount();
      return res.redirect(302, String(pcCfg.downloadUrl));
    }

    const expectedSize = Number(pcCfg.fileSize) || 0;

    if (pcCfg.storedFileName) {
      const localPath = path.join(DOWNLOADS_DIR, path.basename(pcCfg.storedFileName));
      if (fs.existsSync(localPath)) {
        try {
          const stat = fs.statSync(localPath);
          if (stat.size > 0 && (expectedSize <= 0 || stat.size === expectedSize)) {
            bumpCount();
            sendAttachmentHeaders(stat.size);
            return fs.createReadStream(localPath).pipe(res);
          }
        } catch {}
      }
    }

    if (firestoreDb && chunkCount > 0) {
      const restored = await restorePcChunksFromFirestore(pcCfg);
      if (restored && restored.length > 0) {
        bumpCount();
        sendAttachmentHeaders(restored.length);
        return res.status(200).send(restored);
      }
    }

    if (pcCfg.downloadUrl && /^https?:\/\//i.test(String(pcCfg.downloadUrl))) {
      bumpCount();
      return res.redirect(302, String(pcCfg.downloadUrl));
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.status(503).json({
      error: 'কম্পিউটার ইনস্টলার ফাইলটি সাময়িকভাবে পাওয়া যাচ্ছে না। অ্যাডমিন প্যানেল থেকে পুনরায় আপলোড বা লিংক দিন।',
      fileName: displayFileName,
    });
  });

  // ===================== STATIC / VITE INTEGRATION =====================

  if (process.env.NODE_ENV !== 'production') {
    // In dev: inject dynamic SEO tags into HTML entry first, then mount Vite middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req: Request, res: Response, next) => {
      const accept = String(req.headers.accept || '');
      const isDocumentRoot =
        req.method === 'GET' &&
        (req.path === '/' ||
          req.path === '/index.html' ||
          req.path === '/admin' ||
          (req.path.startsWith('/admin/') && !path.extname(req.path)) ||
          req.path === '/rider' ||
          (req.path.startsWith('/rider/') && !path.extname(req.path)) ||
          req.path === '/greeting' ||
          (req.path.startsWith('/greeting/') && !path.extname(req.path)) ||
          req.path === '/wish' ||
          (req.path.startsWith('/wish/') && !path.extname(req.path))) &&
        accept.includes('text/html');
      if (!isDocumentRoot) return next();
      try {
        const indexPath = path.join(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoHtml = injectDynamicSeoHtml(transformedHtml, req);
        res.status(200).set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        }).end(seoHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);

    // SPA fallback in development mode
    app.get('*', async (req: Request, res: Response, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      try {
        const indexPath = path.join(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoHtml = injectDynamicSeoHtml(transformedHtml, req);
        res.status(200).set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        }).end(seoHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    // In production: serve built assets with index:false so HTML routes receive dynamic SEO injection
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      }
    }));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      try {
        const rawDistHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
        const seoHtml = injectDynamicSeoHtml(rawDistHtml, req);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').end(seoHtml);
      } catch {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SUNDARBAN BD server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
