export type MeasurementUnit =
  | 'KG'
  | 'G'
  | 'L'
  | 'ML'
  | 'Piece'
  | 'Packet'
  | 'Dozen'
  | 'Hali'
  | 'Bundle'
  | 'Custom';

export interface Product {
  id: string;
  nameBn: string;
  nameEn: string;
  description: string;
  regularPrice: number;
  salePrice: number;
  purchasePrice?: number; // Admin-only purchase/cost price (never exposed to customers or public endpoints)
  discountPercent?: number;
  customPriceLabel?: string; // Optional custom text or phone number to display in place of price
  category: string;
  stockQuantity: number;
  sku?: string;
  brandName?: string;
  weight?: string;
  size?: string;
  color?: string;
  sizes?: string[]; // Selectable variant sizes (e.g. ["S", "M", "L", "XL"])
  colors?: string[]; // Selectable variant colors (e.g. ["লাল", "কালো"])
  unit: MeasurementUnit;
  images: string[];
  isAvailable: boolean;
  isHidden?: boolean; // Temporarily hide from storefront without deleting
  isFeatured?: boolean;
  isNewArrival?: boolean;
  status: 'published' | 'draft';
  sellerId?: string;
  shopName?: string;
  isComboBundle?: boolean;
  comboOfferId?: string;
  comboSummary?: string;
  freeDelivery?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  nameBn: string;
  nameEn: string;
  icon?: string;
  description?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export interface OrderItem {
  productId: string;
  productNameBn: string;
  productNameEn: string;
  quantity: number;
  unit: MeasurementUnit;
  price: number;
  image?: string;
  selectedSize?: string;
  selectedColor?: string;
}

export interface Order {
  id: string; // e.g. #SB1025
  customerName: string;
  mobileNumber: string;
  district: string;
  upazila: string;
  union: string;
  village: string;
  houseRoadAddress: string;
  items: OrderItem[];
  itemTotal: number;
  deliveryCharge: number;
  deliveryChargeType?: 'fixed' | 'negotiable';
  discountAmount: number;
  couponCode?: string;
  grandTotal: number;
  notes?: string;
  paymentMethod: 'Cash on Delivery' | 'bKash' | 'Nagad';
  paymentStatus: 'Pending' | 'Paid' | 'Failed';
  transactionId?: string;
  paymentSenderNumber?: string;
  paymentVerifiedAt?: string;
  status: OrderStatus;
  viewedByAdmin?: boolean;
  idempotencyKey?: string;
  cancellationReason?: string;
  cancellationNotes?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }[];
}

export interface Message {
  id: string;
  sender: 'customer' | 'admin';
  customerName: string;
  customerPhone?: string;
  text: string;
  timestamp: string;
  read: boolean;
  replyTo?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  priority?: number;
}

export interface Seller {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  logoUrl?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  commissionRate: number; // e.g. 5%
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrder: number;
  active: boolean;
}

export interface SmsSettings {
  enabled: boolean;
  senderId: string;
  orderConfirmationTemplate: string;
}

export interface ShopDetails {
  email: string;
  address: string;
  openingHours: string;
}

export interface WebsiteSettings {
  brandName: string;
  tagline: string;
  logoUrl?: string;
  officialPhone: string;
  secondaryPhone?: string;
  whatsappNumber: string;
  facebookPageUrl: string;
  facebookPageName: string;
  deliveryZone: 'paikgacha' | 'khulna' | 'bangladesh';
  deliveryCharges: {
    paikgacha: number; // default base (৳20)
    paikgachaNear: number; // ৳20 (৭নং গদাইপুর)
    paikgachaMedium: number; // ৳50 (২নং কপিলমুনি ও পৌরসভা)
    paikgachaRemote: number; // আলোচনা সাপেক্ষে
    khulna: number;
    bangladesh: number;
    freeDeliveryMin: number;
    freeDeliveryEnabled?: boolean;
    freeDeliveryNote?: string;
  };
  paymentMethods: {
    cod: boolean;
    bkash: boolean;
    nagad: boolean;
    bkashNumber: string;
    nagadNumber: string;
  };
  welcomeNoticeEnabled: boolean;
  welcomeNoticeText: string;
  multiVendorEnabled: boolean;
  currencySymbol: string;
  coupons?: Coupon[];
  smsSettings?: SmsSettings;
  shopDetails?: ShopDetails;
  adminPassword?: string;
  flashSale?: FlashSaleSettings;
  offerBannerEnabled?: boolean;
  customDomainUrl?: string;
  seoSettings?: SeoSettings;
  shortcutDownload?: ShortcutDownloadConfig;
  pcDownload?: ShortcutDownloadConfig;
  servicesSection?: ServicesSectionConfig;
  riderEnabled?: boolean;
  requireCustomerLogin?: boolean;
  festivalGreeting?: FestivalGreetingConfig;
  homeLayout?: HomeLayoutConfig;
}

export type HomeSectionKey =
  | 'festivalRibbon'
  | 'mainBanner'
  | 'quickServices'
  | 'luckyCoupon'
  | 'trendingSearch'
  | 'flashDeals'
  | 'categoryStrip'
  | 'products'
  | 'services'
  | 'reviews'
  | 'facebookCard'
  | 'trustBadges';

export interface HomeSectionConfigItem {
  key: HomeSectionKey;
  enabled: boolean;
}

export interface HomeLayoutConfig {
  sections: HomeSectionConfigItem[];
  flashDealsTitle?: string;
  flashDealsSubtitle?: string;
  productsTitle?: string;
}

export type FestivalOccasion =
  | 'eid'
  | 'ramadan'
  | 'boishakh'
  | 'victory'
  | 'independence'
  | 'language'
  | 'jumma'
  | 'shab_e_barat'
  | 'thanks'
  | 'custom';

export type FestivalTheme = 'emerald' | 'gold' | 'rose' | 'crimson' | 'indigo' | 'teal';

export type FestivalStickerKey =
  | 'crescent_star'
  | 'lantern'
  | 'gift_box'
  | 'boishakh_sun'
  | 'flag_bd'
  | 'flower_garland'
  | 'mosque'
  | 'sparkle_heart';

export interface FestivalGreetingConfig {
  enabled: boolean;
  occasion: FestivalOccasion;
  buttonLabel: string;
  title: string;
  message: string;
  senderName: string;
  stickers: FestivalStickerKey[];
  customImageUrl?: string;
  theme: FestivalTheme;
  autoOpenOnce: boolean;
  showConfetti: boolean;
  greetingId?: string;
  updatedAt?: string;
}

export interface ServicesSectionConfig {
  enabled: boolean;
  sectionTitle: string;
  sectionSubtitle: string;
  layoutMode?: 'compact' | 'banner' | 'full';
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  priceNote?: string;
  images: string[];
  whatsappNumber?: string;
  whatsappMessage?: string;
  phoneNumber?: string;
  facebookUrl?: string;
  whatsappLabel?: string;
  callLabel?: string;
  facebookLabel?: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface RiderOrder {
  id: string;
  customerName: string;
  mobileNumber: string;
  district: string;
  upazila: string;
  union: string;
  village: string;
  houseRoadAddress: string;
  items: OrderItem[];
  itemTotal: number;
  deliveryCharge: number;
  deliveryChargeType?: 'fixed' | 'negotiable';
  discountAmount: number;
  grandTotal: number;
  notes?: string;
  paymentMethod: 'Cash on Delivery' | 'bKash' | 'Nagad';
  paymentStatus: 'Pending' | 'Paid' | 'Failed';
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }[];
}

export interface RiderAccountSummary {
  id: string;
  name: string;
  phone?: string;
  active: boolean;
  createdAt: string;
  passwordUpdatedAt?: string;
  activeSessionsCount?: number;
}

export interface RiderSettingsSummary {
  enabled: boolean;
  hasCustomPassword: boolean;
  updatedAt?: string;
  riderUrl: string;
  activeSessionsCount: number;
  riders?: RiderAccountSummary[];
}

export interface SeoSettings {
  title?: string;
  description?: string;
  keywords?: string;
  googleVerificationCode?: string;
  googleHtmlFileName?: string;
  googleHtmlFileContent?: string;
  indexable?: boolean;
}

export interface ShortcutDownloadConfig {
  enabled: boolean;
  buttonLabel: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageType: 'server' | 'storage' | 'url';
  downloadUrl: string;
  storedFileName?: string;
  chunkCount?: number;
  updatedAt: string;
  downloadCount?: number;
}

export interface OfferBanner {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  ctaText?: string;
  imageUrl: string;
  linkedOfferId?: string;
  linkedServiceId?: string;
  targetCategory?: string;
  productIds?: string[];
  active: boolean;
  sortOrder: number;
  autoSlideSec?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  description: string;
  imageUrl: string;
  offerPrice?: number;
  regularPrice?: number;
  discountPercent?: number;
  productIds: string[];
  comboItems?: { productId: string; quantity: number; customPrice?: number }[];
  customItems?: {
    id: string;
    name: string;
    unitLabel?: string;
    quantity: number;
    price: number;
    imageUrl?: string;
  }[];
  freeDelivery?: boolean;
  stockLimit?: number;
  validUntil?: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotification {
  id: string;
  type: 'order' | 'stock' | 'system';
  title: string;
  message: string;
  orderId?: string;
  read: boolean;
  createdAt: string;
}

export interface FlashSaleSettings {
  enabled: boolean;
  title: string;
  subtitle?: string;
  discountText?: string;
  endTime: string;
  targetCategory?: string;
}

export interface Review {
  id: string;
  productId: string;
  productNameBn?: string;
  customerName: string;
  customerPhone?: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
  status: 'approved' | 'pending' | 'spam';
}

export interface LoginHistoryEntry {
  id: string;
  timestamp: string;
  success: boolean;
  ip?: string;
  userAgent?: string;
  reason?: string;
}

export interface LuckyCoupon {
  id: string;
  title: string;
  subtitle?: string;
  code?: string; // Only returned to winner upon claim or to authenticated admin
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrder: number;
  active: boolean;
  isClaimed: boolean;
  claimedByName?: string;
  claimedByPhone?: string;
  claimedAt?: string;
  isRedeemed?: boolean;
  redeemedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}
