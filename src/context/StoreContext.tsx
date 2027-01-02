import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Product,
  Category,
  Order,
  Message,
  FAQItem,
  WebsiteSettings,
  Seller,
  CartItem,
  OrderStatus,
  Review,
  LoginHistoryEntry,
  LuckyCoupon,
  OfferBanner,
  Offer,
  ServiceItem,
  AdminNotification,
} from '../types';

export interface MyLuckyClaim {
  id: string;
  code: string;
  claimToken: string;
  title: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrder: number;
}
import { DEFAULT_PRODUCTS } from '../data/defaultProducts';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  getDocFromServer,
  getDocsFromServer,
} from 'firebase/firestore';
import { db as firestoreDb, auth as firebaseAuth, googleProvider } from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { compressImage } from '../utils/imageCompressor';
import { createSmallOrderThumb } from '../utils/mediaStorage';
import {
  sanitizeFirestoreData,
  handleFirestoreError,
  OperationType,
} from '../utils/firestoreSanitizer';
import { playOrderAlertSound, showBrowserNotification } from '../utils/notificationSound';
import { cleanBdPhoneNumber } from '../utils/phoneUtils';

export interface PhoneCustomerSession {
  uid: string;
  displayName: string;
  phone: string;
  method: 'phone';
  token: string;
}

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  photoURL?: string;
  method: 'google' | 'phone';
}

interface StoreContextType {
  products: Product[];
  categories: Category[];
  orders: Order[];
  messages: Message[];
  faqList: FAQItem[];
  settings: WebsiteSettings;
  sellers: Seller[];
  offerBanners: OfferBanner[];
  offers: Offer[];
  services: ServiceItem[];
  notifications: AdminNotification[];
  customerUser: FirebaseUser | null;
  phoneCustomer: PhoneCustomerSession | null;
  activeCustomerProfile: CustomerProfile | null;
  isCustomerLoggedIn: boolean;
  customerAuthLoading: boolean;
  loginModalOpen: boolean;
  openLoginModal: (onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  signInCustomerWithGoogle: () => Promise<FirebaseUser>;
  signInCustomerWithPhone: (name: string, phone: string) => Promise<PhoneCustomerSession>;
  getCustomerAuthToken: () => Promise<string>;
  signOutCustomer: () => Promise<void>;
  unreadNotificationCount: number;
  connectionStatus: 'live' | 'reconnecting' | 'offline';
  cart: CartItem[];
  reviews: Review[];
  loginHistory: LoginHistoryEntry[];
  wishlistIds: string[];
  wishlistProducts: Product[];
  recentOrderIds: string[];
  luckyCoupon: LuckyCoupon | null;
  myLuckyClaim: MyLuckyClaim | null;
  productCosts: Record<string, number>;
  orderCosts: Record<string, { totalCost: number; itemCosts: Record<string, number> }>;
  isLoading: boolean;
  isSyncing: boolean;
  isAdmin: boolean;
  searchQuery: string;
  selectedCategory: string;
  latestOrderAlert: Order | null;
  productSyncNotification: string | null;
  clearOrderAlert: () => void;
  clearProductSyncNotification: () => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (catId: string) => void;
  refreshData: () => Promise<void>;
  fetchAdminFinanceData: () => Promise<void>;
  addProduct: (product: Partial<Product>) => Promise<Product>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<boolean>;
  addCategory: (nameBn: string, nameEn: string, icon?: string) => Promise<Category>;
  deleteCategory: (id: string) => Promise<boolean>;
  addOfferBanner: (banner: Partial<OfferBanner>) => Promise<OfferBanner>;
  updateOfferBanner: (id: string, banner: Partial<OfferBanner>) => Promise<OfferBanner>;
  deleteOfferBanner: (id: string) => Promise<boolean>;
  addOffer: (offer: Partial<Offer>) => Promise<Offer>;
  updateOffer: (id: string, offer: Partial<Offer>) => Promise<Offer>;
  deleteOffer: (id: string) => Promise<boolean>;
  addService: (service: Partial<ServiceItem>) => Promise<ServiceItem>;
  updateService: (id: string, service: Partial<ServiceItem>) => Promise<ServiceItem>;
  deleteService: (id: string) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
  markOrderViewed: (orderId: string) => Promise<void>;
  submitOrder: (orderData: Partial<Order> & { luckyClaimToken?: string }) => Promise<Order>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    reason?: string,
    notes?: string
  ) => Promise<Order>;
  verifyOrderPayment: (
    orderId: string,
    paymentStatus: 'Pending' | 'Paid' | 'Failed',
    note?: string
  ) => Promise<Order>;
  deleteOrder: (orderId: string) => Promise<boolean>;
  clearCompletedOrders: () => Promise<number>;
  sendMessage: (
    text: string,
    customerName?: string,
    customerPhone?: string,
    sender?: 'customer' | 'admin'
  ) => Promise<Message>;
  deleteMessage: (id: string) => Promise<boolean>;
  clearAllMessages: () => Promise<boolean>;
  updateSettings: (newSettings: Partial<WebsiteSettings>) => Promise<WebsiteSettings>;
  addFaq: (question: string, answer: string, category?: string) => Promise<FAQItem>;
  updateFaq: (id: string, faq: Partial<FAQItem>) => Promise<FAQItem>;
  deleteFaq: (id: string) => Promise<boolean>;
  registerSeller: (seller: Partial<Seller>) => Promise<Seller>;
  updateSellerStatus: (id: string, status: 'approved' | 'rejected' | 'suspended') => Promise<Seller>;
  deleteSeller: (id: string) => Promise<boolean>;
  claimLuckyCoupon: (
    claimerName: string,
    claimerPhone?: string
  ) => Promise<{
    won: boolean;
    code?: string;
    error?: string;
    alreadyClaimed?: boolean;
    luckyCoupon?: LuckyCoupon | null;
  }>;
  fetchAdminLuckyCoupon: () => Promise<LuckyCoupon | null>;
  saveLuckyCouponConfig: (
    config: Partial<LuckyCoupon> & { code: string; resetRound?: boolean }
  ) => Promise<LuckyCoupon>;
  deleteLuckyCoupon: () => Promise<boolean>;
  loginAdmin: (password: string) => Promise<{ success: boolean; error?: string; isLocked?: boolean; remainingSec?: number }>;
  logoutAdmin: () => void;
  updateAdminPassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  addReview: (review: { productId: string; productNameBn?: string; customerName: string; customerPhone?: string; rating: number; comment: string }) => Promise<Review>;
  deleteReview: (reviewId: string) => Promise<boolean>;
  getProductReviews: (productId: string) => Review[];
  getProductRating: (productId: string) => { average: number; count: number };
  fetchLoginHistory: () => Promise<LoginHistoryEntry[]>;
  addToCart: (product: Product, quantity?: number, selectedSize?: string, selectedColor?: string) => void;
  removeFromCart: (productId: string, selectedSize?: string, selectedColor?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, selectedSize?: string, selectedColor?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
  reorderFromOrder: (order: Order) => { addedCount: number; skippedOutOfStock: string[] };
  cartTotal: number;
  cartCount: number;
}

const defaultSettings: WebsiteSettings = {
  brandName: 'SUNDARBAN BD',
  tagline: 'বাংলাদেশের অনলাইন মার্কেটপ্লেস',
  logoUrl: '',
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
    storageType: 'server',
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
    storageType: 'server',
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
  requireCustomerLogin: true,
};

const StoreContext = createContext<StoreContextType | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasInitialProductsCache] = useState<boolean>(() => {
    try {
      const version = localStorage.getItem('sundarban_products_version');
      const saved = localStorage.getItem('sundarban_products_cache');
      if (version === 'v6_live_cloud_first' && saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed);
      }
    } catch {}
    return false;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const version = localStorage.getItem('sundarban_products_version');
      if (version !== 'v6_live_cloud_first') {
        localStorage.removeItem('sundarban_products_cache');
        localStorage.removeItem('sundarban_orders_cache');
        localStorage.setItem('sundarban_products_version', 'v6_live_cloud_first');
        return [];
      }
      const saved = localStorage.getItem('sundarban_products_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Could not read cached products:', e);
    }
    return [];
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [faqList, setFaqList] = useState<FAQItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings>(() => {
    try {
      const v = localStorage.getItem('sundarban_settings_v_clean');
      if (v !== 'v5_security_flash') {
        localStorage.removeItem('sundarban_settings_cache');
        localStorage.removeItem('sundarban_settings');
        localStorage.setItem('sundarban_settings_v_clean', 'v5_security_flash');
        return defaultSettings;
      }
      const saved = localStorage.getItem('sundarban_settings_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaultSettings,
          ...parsed,
        };
      }
    } catch {
      // ignore
    }
    return defaultSettings;
  });
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [offerBanners, setOfferBanners] = useState<OfferBanner[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [customerUser, setCustomerUser] = useState<FirebaseUser | null>(null);
  const [phoneCustomer, setPhoneCustomer] = useState<PhoneCustomerSession | null>(() => {
    try {
      const saved = localStorage.getItem('sundarban_phone_customer_v1');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed && parsed.token && parsed.phone && parsed.displayName && parsed.uid) {
        return parsed as PhoneCustomerSession;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [customerAuthLoading, setCustomerAuthLoading] = useState(true);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const afterLoginCallbackRef = useRef<(() => void) | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'live' | 'reconnecting' | 'offline'>(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'live'
  );
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('sundarban_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [adminToken, setAdminToken] = useState<string | null>(() => {
    return localStorage.getItem('sundarban_admin_token') || null;
  });
  const adminTokenRef = useRef<string | null>(adminToken);
  useEffect(() => {
    adminTokenRef.current = adminToken;
    if (!adminToken) {
      setLatestOrderAlert(null);
      setNotifications([]);
    }
  }, [adminToken]);

  const triggerAdminOrderAlert = useCallback((order: Order, titleText = '🔔 নতুন অর্ডার এসেছে!') => {
    if (!adminTokenRef.current) return;
    setLatestOrderAlert(order);
    playOrderAlertSound();
    showBrowserNotification(titleText, {
      body: `${order.customerName} - ৳${order.grandTotal} (${order.union || 'পাইকগাছা'})`,
    });
  }, []);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sundarban_wishlist_ids');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [recentOrderIds, setRecentOrderIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sundarban_recent_orders');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [luckyCoupon, setLuckyCoupon] = useState<LuckyCoupon | null>(null);
  const [myLuckyClaim, setMyLuckyClaim] = useState<MyLuckyClaim | null>(() => {
    try {
      const saved = localStorage.getItem('sundarban_my_lucky_claim');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [productCosts, setProductCosts] = useState<Record<string, number>>({});
  const [orderCosts, setOrderCosts] = useState<Record<string, { totalCost: number; itemCosts: Record<string, number> }>>({});

  const [isLoading, setIsLoading] = useState(!hasInitialProductsCache);
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Real-time notification states
  const [latestOrderAlert, setLatestOrderAlert] = useState<Order | null>(null);
  const [productSyncNotification, setProductSyncNotification] = useState<string | null>(null);

  const clearOrderAlert = useCallback(() => setLatestOrderAlert(null), []);
  const clearProductSyncNotification = useCallback(() => setProductSyncNotification(null), []);

  const hasInitializedOrdersRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  const hasInitializedProductsRef = useRef(false);
  const knownProductMapRef = useRef<Map<string, string>>(new Map());
  const hasLoadedLiveSettingsRef = useRef(false);
  const productsSeededRef = useRef(false);
  const categoriesSeededRef = useRef(false);
  const faqSeededRef = useRef(false);
  const luckySeededRef = useRef(false);
  const offerBannersSeededRef = useRef(false);
  const offersSeededRef = useRef(false);
  const inFlightSubmitRef = useRef(false);
  const isRefreshingRef = useRef(false);
  const lastRefreshAtRef = useRef(0);
  const lastServerSigsRef = useRef<Record<string, string> | null>(null);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const withTimeout = useCallback(<T,>(promise: Promise<T>, ms: number, label = 'Timeout'): Promise<T> => {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(label)), ms);
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });
  }, []);

  const reinforceFirestoreWrite = useCallback((promise: Promise<unknown>, maxWaitMs = 1500) => {
    return Promise.race([
      promise.catch((e) => {
        console.warn('Client Firestore reinforce notice:', e);
      }),
      new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs)),
    ]);
  }, []);

  // Offload localStorage writes off the synchronous UI/scroll path; always evict stale entries when oversized or quota exceeded
  const scheduleSafeLocalCache = useCallback((key: string, value: unknown, maxBytes = 1800000) => {
    const run = () => {
      try {
        const serialized = JSON.stringify(value);
        if (serialized.length <= maxBytes) {
          localStorage.setItem(key, serialized);
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        try {
          localStorage.removeItem(key);
        } catch {}
      }
    };
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(run, { timeout: 1000 });
    } else {
      setTimeout(run, 0);
    }
  }, []);

  const getAuthHeaders = useCallback(
    (extra?: Record<string, string>): Record<string, string> => ({
      ...(extra || {}),
      ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    }),
    [adminToken]
  );

  const handleAdminApiResponse = useCallback(async (res: Response) => {
    if (res.status === 401) {
      setAdminToken(null);
      setProductCosts({});
      setOrderCosts({});
      localStorage.removeItem('sundarban_admin_token');
      throw new Error('অ্যাডমিন সেশন মেয়াদ শেষ বা অনুমোদিত নয়। অনুগ্রহ করে পুনরায় অ্যাডমিন লগইন করুন।');
    }
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) {
      let msg = 'সার্ভারে অনুরোধটি সম্পন্ন করা যায়নি।';
      if (ct.includes('application/json')) {
        try {
          const errData = await res.json();
          if (errData?.error) msg = errData.error;
        } catch {}
      }
      throw new Error(msg);
    }
    if (!ct.includes('application/json')) {
      throw new Error('সার্ভার থেকে সঠিক তথ্য পাওয়া যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।');
    }
    return res;
  }, []);

  const fetchAdminFinanceData = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/finance-data?_t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.productCosts) setProductCosts(data.productCosts);
        if (data?.orderCosts) setOrderCosts(data.orderCosts);
      } else if (res.status === 401) {
        setProductCosts({});
        setOrderCosts({});
      }
    } catch (e) {
      console.warn('Admin finance fetch notice:', e);
    }
  }, [adminToken]);

  // Verify saved admin session token on mount (do not clear on transient network errors)
  useEffect(() => {
    if (!adminToken) return;
    let cancelled = false;
    fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: adminToken }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.valid === false) {
          setAdminToken(null);
          localStorage.removeItem('sundarban_admin_token');
        }
      })
      .catch(() => {
        // Ignore network errors on mount verification
      });
    return () => {
      cancelled = true;
    };
  }, [adminToken]);

  // Sync cart, wishlist & recent orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sundarban_cart', JSON.stringify(cart));
    } catch (e) {
      console.warn('Could not persist cart locally:', e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('sundarban_wishlist_ids', JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem('sundarban_recent_orders', JSON.stringify(recentOrderIds));
    } catch {}
  }, [recentOrderIds]);

  // Fetch admin-only profit/cost data ONLY when admin is authenticated
  useEffect(() => {
    if (adminToken) {
      fetchAdminFinanceData();
    } else {
      setProductCosts({});
      setOrderCosts({});
    }
  }, [adminToken, orders.length, fetchAdminFinanceData]);

  // Central refresh data: runs /api/data IN PARALLEL with strict server-only Firestore reads (5s timeout, never masks stale cache)
  const refreshData = useCallback(async () => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    lastRefreshAtRef.current = Date.now();
    try {
      setIsSyncing(true);

      const serverOnlyDoc = (ref: ReturnType<typeof doc>) => withTimeout(getDocFromServer(ref), 5000, 'Firestore doc timeout');
      const serverOnlyCol = (colRef: ReturnType<typeof collection>) => withTimeout(getDocsFromServer(colRef), 5000, 'Firestore col timeout');

      // Run HTTP /api/data + Cloud Firestore server reads concurrently so neither can stall the other
      const apiDataPromise = withTimeout(
        fetch(`/api/data?_t=${Date.now()}`, {
          cache: 'no-store',
          headers: adminTokenRef.current ? { Authorization: `Bearer ${adminTokenRef.current}` } : undefined,
        }).then(async (res) => {
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            return await res.json();
          }
          return null;
        }),
        10000,
        'API data timeout'
      ).catch(() => null);

      const [
        settingsRes,
        luckyRes,
        prodsRes,
        revsRes,
        catsRes,
        faqRes,
        msgsRes,
        ordersRes,
        bannersRes,
        offersRes,
        notifsRes,
        apiData,
      ] = await Promise.allSettled([
        serverOnlyDoc(doc(firestoreDb, 'settings', 'general')),
        serverOnlyDoc(doc(firestoreDb, 'lucky_coupons', 'current')),
        serverOnlyCol(collection(firestoreDb, 'products')),
        serverOnlyCol(collection(firestoreDb, 'reviews')),
        serverOnlyCol(collection(firestoreDb, 'categories')),
        serverOnlyCol(collection(firestoreDb, 'faq')),
        serverOnlyCol(collection(firestoreDb, 'messages')),
        serverOnlyCol(collection(firestoreDb, 'orders')),
        serverOnlyCol(collection(firestoreDb, 'offer_banners')),
        serverOnlyCol(collection(firestoreDb, 'offers')),
        serverOnlyCol(collection(firestoreDb, 'admin_notifications')),
        apiDataPromise,
      ]);

      if (apiData.status === 'fulfilled' && apiData.value?.sigs) {
        lastServerSigsRef.current = apiData.value.sigs as Record<string, string>;
      }

      let firestoreProdsOk = false;
      let firestoreRevsOk = false;
      let firestoreOrdersOk = false;
      let firestoreCatsOk = false;
      let firestoreFaqOk = false;
      let firestoreMsgsOk = false;
      let firestoreLuckyOk = false;
      let firestoreSettingsOk = false;
      let firestoreBannersOk = false;
      let firestoreOffersOk = false;
      let firestoreNotifsOk = false;

      if (settingsRes.status === 'fulfilled' && settingsRes.value.exists() && !settingsRes.value.metadata.fromCache) {
        const liveSettings = settingsRes.value.data() as WebsiteSettings & {
          productsSeeded?: boolean;
          categoriesSeeded?: boolean;
          faqSeeded?: boolean;
          luckySeeded?: boolean;
          offerBannersSeeded?: boolean;
          offersSeeded?: boolean;
        };
        if (liveSettings) {
          productsSeededRef.current = Boolean(liveSettings.productsSeeded);
          categoriesSeededRef.current = Boolean(liveSettings.categoriesSeeded);
          faqSeededRef.current = Boolean(liveSettings.faqSeeded);
          luckySeededRef.current = Boolean(liveSettings.luckySeeded);
          offerBannersSeededRef.current = Boolean(liveSettings.offerBannersSeeded);
          offersSeededRef.current = Boolean(liveSettings.offersSeeded);
          hasLoadedLiveSettingsRef.current = true;
          firestoreSettingsOk = true;
          setSettings((prev) => ({ ...prev, ...liveSettings }));
          scheduleSafeLocalCache('sundarban_settings_cache', liveSettings);
        }
      }

      if (luckyRes.status === 'fulfilled' && !luckyRes.value.metadata.fromCache) {
        if (luckyRes.value.exists()) {
          setLuckyCoupon(luckyRes.value.data() as LuckyCoupon);
          firestoreLuckyOk = true;
        } else if (luckySeededRef.current) {
          setLuckyCoupon(null);
          firestoreLuckyOk = true;
        }
      }

      if (bannersRes.status === 'fulfilled' && !bannersRes.value.metadata.fromCache) {
        const liveBanners: OfferBanner[] = [];
        bannersRes.value.forEach((d) => {
          const data = d.data() as OfferBanner;
          if (data && data.imageUrl) liveBanners.push({ ...data, id: d.id });
        });
        liveBanners.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
        if (liveBanners.length > 0 || offerBannersSeededRef.current) {
          setOfferBanners(liveBanners);
          firestoreBannersOk = true;
        }
      }

      if (offersRes.status === 'fulfilled' && !offersRes.value.metadata.fromCache) {
        const liveOffers: Offer[] = [];
        offersRes.value.forEach((d) => {
          const data = d.data() as Offer;
          if (data && data.title) liveOffers.push({ ...data, id: d.id });
        });
        liveOffers.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
        if (liveOffers.length > 0 || offersSeededRef.current) {
          setOffers(liveOffers);
          firestoreOffersOk = true;
        }
      }

      if (notifsRes.status === 'fulfilled' && !notifsRes.value.metadata.fromCache) {
        if (adminTokenRef.current) {
          const liveNotifs: AdminNotification[] = [];
          notifsRes.value.forEach((d) => {
            const data = d.data() as AdminNotification;
            if (data && data.title) liveNotifs.push({ ...data, id: d.id });
          });
          liveNotifs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setNotifications(liveNotifs.slice(0, 150));
        } else {
          setNotifications([]);
        }
        firestoreNotifsOk = true;
      }

      if (prodsRes.status === 'fulfilled' && !prodsRes.value.metadata.fromCache) {
        const liveProds: Product[] = [];
        prodsRes.value.forEach((d) => {
          const data = d.data() as Product;
          if (data && data.nameBn) {
            liveProds.push({ ...data, id: d.id });
          }
        });
        liveProds.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        if (liveProds.length > 0 || productsSeededRef.current) {
          if (hasInitializedProductsRef.current) {
            const hasAddedOrUpdated = liveProds.some(
              (p) =>
                !knownProductMapRef.current.has(p.id) ||
                (p.updatedAt && p.updatedAt > (knownProductMapRef.current.get(p.id) || ''))
            );
            const hasDeleted = liveProds.length < knownProductMapRef.current.size;
            if (hasAddedOrUpdated || hasDeleted) {
              setProductSyncNotification('পণ্য তালিকা লাইভ আপডেট হয়েছে!');
            }
          }
          knownProductMapRef.current.clear();
          liveProds.forEach((p) => {
            knownProductMapRef.current.set(p.id, p.updatedAt || p.createdAt || '');
          });
          hasInitializedProductsRef.current = true;
          setProducts(liveProds);
          scheduleSafeLocalCache('sundarban_products_cache', liveProds);
          firestoreProdsOk = true;
        }
      }

      if (revsRes.status === 'fulfilled' && !revsRes.value.metadata.fromCache) {
        const liveRevs: Review[] = [];
        revsRes.value.forEach((d) => {
          const data = d.data() as Review;
          if (data && data.customerName) {
            liveRevs.push({ ...data, id: d.id });
          }
        });
        liveRevs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setReviews(liveRevs);
        firestoreRevsOk = true;
      }

      if (catsRes.status === 'fulfilled' && !catsRes.value.metadata.fromCache && (!catsRes.value.empty || categoriesSeededRef.current)) {
        const liveCats: Category[] = [];
        catsRes.value.forEach((d) => {
          const data = d.data() as Category;
          if (data && data.nameBn) liveCats.push({ ...data, id: d.id });
        });
        setCategories(liveCats);
        firestoreCatsOk = true;
      }

      if (faqRes.status === 'fulfilled' && !faqRes.value.metadata.fromCache && (!faqRes.value.empty || faqSeededRef.current)) {
        const liveFaq: FAQItem[] = [];
        faqRes.value.forEach((d) => {
          const data = d.data() as FAQItem;
          if (data && data.question) liveFaq.push({ ...data, id: d.id });
        });
        liveFaq.sort((a, b) => (a.priority || 0) - (b.priority || 0));
        setFaqList(liveFaq);
        firestoreFaqOk = true;
      }

      if (msgsRes.status === 'fulfilled' && !msgsRes.value.metadata.fromCache) {
        const liveMsgs: Message[] = [];
        msgsRes.value.forEach((d) => {
          const data = d.data() as Message;
          if (data && data.text) liveMsgs.push({ ...data, id: d.id });
        });
        liveMsgs.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
        setMessages(liveMsgs);
        firestoreMsgsOk = true;
      }

      if (ordersRes.status === 'fulfilled' && !ordersRes.value.metadata.fromCache) {
        const firestoreOrders: Order[] = [];
        ordersRes.value.forEach((d) => {
          const ordData = d.data() as Order;
          if (ordData && (ordData.customerName || ordData.id)) {
            firestoreOrders.push({
              ...ordData,
              id: ordData.id || `#${d.id}`,
            });
          }
        });
        firestoreOrders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

        if (hasInitializedOrdersRef.current) {
          const brandNewOrders = firestoreOrders.filter(
            (ord) =>
              ord.status === 'Pending' &&
              !knownOrderIdsRef.current.has(ord.id) &&
              !knownOrderIdsRef.current.has(ord.id.replace(/^#/, ''))
          );
          if (brandNewOrders.length > 0 && adminTokenRef.current) {
            triggerAdminOrderAlert(brandNewOrders[0]);
          }
        }

        setOrders(firestoreOrders);
        firestoreOrders.forEach((o) => {
          knownOrderIdsRef.current.add(o.id);
          knownOrderIdsRef.current.add(o.id.replace(/^#/, ''));
        });
        hasInitializedOrdersRef.current = true;
        scheduleSafeLocalCache('sundarban_orders_cache', firestoreOrders);
        firestoreOrdersOk = true;
      }

      // Apply HTTP /api/data seamlessly for sellers and any collection where Firestore server read failed or timed out
      const data = apiData.status === 'fulfilled' ? apiData.value : null;
      if (data) {
        if (data.sellers) setSellers(data.sellers);
        if (!firestoreCatsOk && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
        if (!firestoreFaqOk && Array.isArray(data.faqList)) {
          setFaqList(data.faqList);
        }
        if (!firestoreLuckyOk && 'luckyCoupon' in data) {
          setLuckyCoupon(data.luckyCoupon || null);
        }
        if (!firestoreMsgsOk && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
        if (!firestoreProdsOk && Array.isArray(data.products)) {
          const freshList = [...data.products];
          freshList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          if (hasInitializedProductsRef.current) {
            const hasAddedOrUpdated = freshList.some(
              (p: Product) =>
                !knownProductMapRef.current.has(p.id) ||
                (p.updatedAt && p.updatedAt > (knownProductMapRef.current.get(p.id) || ''))
            );
            const hasDeleted = freshList.length < knownProductMapRef.current.size;
            if (hasAddedOrUpdated || hasDeleted) {
              setProductSyncNotification('পণ্য তালিকা লাইভ আপডেট হয়েছে!');
            }
          }
          knownProductMapRef.current.clear();
          freshList.forEach((p: Product) => {
            knownProductMapRef.current.set(p.id, p.updatedAt || p.createdAt || '');
          });
          hasInitializedProductsRef.current = true;
          setProducts(freshList);
          scheduleSafeLocalCache('sundarban_products_cache', freshList);
        }
        if (!firestoreRevsOk && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
        if (!firestoreOrdersOk && Array.isArray(data.orders)) {
          const freshOrders = [...data.orders];
          freshOrders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          if (hasInitializedOrdersRef.current) {
            const brandNewOrders = freshOrders.filter(
              (ord) =>
                ord.status === 'Pending' &&
                !knownOrderIdsRef.current.has(ord.id) &&
                !knownOrderIdsRef.current.has(ord.id.replace(/^#/, ''))
            );
            if (brandNewOrders.length > 0 && adminTokenRef.current) {
              triggerAdminOrderAlert(brandNewOrders[0]);
            }
          }
          freshOrders.forEach((o: Order) => {
            knownOrderIdsRef.current.add(o.id);
            knownOrderIdsRef.current.add((o.id || '').replace(/^#/, ''));
          });
          hasInitializedOrdersRef.current = true;
          setOrders(freshOrders);
          scheduleSafeLocalCache('sundarban_orders_cache', freshOrders);
        }
        if ((!firestoreSettingsOk || !hasLoadedLiveSettingsRef.current) && data.settings) {
          hasLoadedLiveSettingsRef.current = true;
          setSettings((prev) => ({ ...prev, ...data.settings }));
          scheduleSafeLocalCache('sundarban_settings_cache', data.settings);
        }
        if (!firestoreBannersOk && Array.isArray(data.offerBanners)) {
          const sorted = [...data.offerBanners].sort((a: OfferBanner, b: OfferBanner) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          setOfferBanners(sorted);
        }
        if (!firestoreOffersOk && Array.isArray(data.offers)) {
          const sorted = [...data.offers].sort((a: Offer, b: Offer) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          setOffers(sorted);
        }
        if (!firestoreNotifsOk && Array.isArray(data.notifications) && adminTokenRef.current) {
          setNotifications(data.notifications);
        }
        if (Array.isArray(data.services)) {
          const sortedS = [...data.services].sort((a: ServiceItem, b: ServiceItem) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          setServices(sortedS);
        }
      }
    } catch (err) {
      console.warn('Sync notice:', err);
    } finally {
      isRefreshingRef.current = false;
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, [scheduleSafeLocalCache, withTimeout]);

  // Initial load
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Listen to Firebase Google Customer Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      setCustomerUser(user);
      setCustomerAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const openLoginModal = useCallback((onSuccess?: () => void) => {
    afterLoginCallbackRef.current = onSuccess || null;
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    afterLoginCallbackRef.current = null;
    setLoginModalOpen(false);
  }, []);

  const activeCustomerProfile = useMemo<CustomerProfile | null>(() => {
    if (customerUser) {
      return {
        uid: customerUser.uid,
        displayName: customerUser.displayName || customerUser.email?.split('@')[0] || 'ক্রেতা',
        email: customerUser.email || undefined,
        photoURL: customerUser.photoURL || undefined,
        method: 'google',
      };
    }
    if (phoneCustomer) {
      return {
        uid: phoneCustomer.uid,
        displayName: phoneCustomer.displayName,
        phone: phoneCustomer.phone,
        method: 'phone',
      };
    }
    return null;
  }, [customerUser, phoneCustomer]);

  const isCustomerLoggedIn = Boolean(customerUser || phoneCustomer);

  const getCustomerAuthToken = useCallback(async (): Promise<string> => {
    if (customerUser) {
      const idTok = await customerUser.getIdToken().catch(() => '');
      if (idTok) return idTok;
    }
    if (phoneCustomer?.token) {
      return phoneCustomer.token;
    }
    return '';
  }, [customerUser, phoneCustomer]);

  const signInCustomerWithGoogle = useCallback(async (): Promise<FirebaseUser> => {
    const cred = await signInWithPopup(firebaseAuth, googleProvider);
    setCustomerUser(cred.user);
    setLoginModalOpen(false);
    const cb = afterLoginCallbackRef.current;
    afterLoginCallbackRef.current = null;
    if (cb) {
      setTimeout(() => cb(), 80);
    }
    return cred.user;
  }, []);

  const signInCustomerWithPhone = useCallback(
    async (name: string, phone: string): Promise<PhoneCustomerSession> => {
      const res = await fetch('/api/customer/phone-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token || !data?.user) {
        throw new Error(data?.error || 'নাম ও মোবাইল নম্বর দিয়ে লগইন করা যায়নি।');
      }
      const session: PhoneCustomerSession = {
        uid: String(data.user.uid),
        displayName: String(data.user.displayName),
        phone: String(data.user.phone),
        method: 'phone',
        token: String(data.token),
      };
      setPhoneCustomer(session);
      try {
        localStorage.setItem('sundarban_phone_customer_v1', JSON.stringify(session));
      } catch {
        // ignore storage quota errors
      }
      setLoginModalOpen(false);
      const cb = afterLoginCallbackRef.current;
      afterLoginCallbackRef.current = null;
      if (cb) {
        setTimeout(() => cb(), 80);
      }
      return session;
    },
    []
  );

  const signOutCustomer = useCallback(async (): Promise<void> => {
    if (customerUser) {
      await signOut(firebaseAuth).catch(() => {});
    }
    setCustomerUser(null);
    setPhoneCustomer(null);
    try {
      localStorage.removeItem('sundarban_phone_customer_v1');
    } catch {
      // ignore
    }
  }, [customerUser]);

  // Live Cloud Firestore Real-Time Sync across all phones & devices (Products, Orders, Reviews, Settings, Categories, Messages, FAQ, Sellers, Lucky Coupon)
  useEffect(() => {
    let unsubscribeProducts: (() => void) | undefined;
    let unsubscribeOrders: (() => void) | undefined;
    let unsubscribeSettings: (() => void) | undefined;
    let unsubscribeReviews: (() => void) | undefined;
    let unsubscribeCategories: (() => void) | undefined;
    let unsubscribeMessages: (() => void) | undefined;
    let unsubscribeFaq: (() => void) | undefined;
    let unsubscribeLuckyCoupon: (() => void) | undefined;
    let unsubscribeSellers: (() => void) | undefined;
    let unsubscribeOfferBanners: (() => void) | undefined;
    let unsubscribeOffers: (() => void) | undefined;
    let unsubscribeNotifications: (() => void) | undefined;

    const logSnapshotError = (error: unknown, path: string) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error already logged in structured JSON format by handleFirestoreError
      }
    };

    try {
      getDocFromServer(doc(firestoreDb, 'test', 'connection')).catch((e) => {
        console.warn('Firestore initial check:', e?.message);
      });

      // 1. Live Products Subscription
      const productsCol = collection(firestoreDb, 'products');
      unsubscribeProducts = onSnapshot(
        productsCol,
        async (snapshot) => {
          if (!snapshot.empty) {
            const liveProducts: Product[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data() as Product;
              if (data && data.nameBn) {
                liveProducts.push({
                  ...data,
                  id: docSnap.id,
                });
              }
            });
            liveProducts.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

            if (hasInitializedProductsRef.current) {
              const hasAddedOrUpdated = liveProducts.some(
                (p) =>
                  !knownProductMapRef.current.has(p.id) ||
                  (p.updatedAt && p.updatedAt > (knownProductMapRef.current.get(p.id) || ''))
              );
              const hasDeleted = liveProducts.length < knownProductMapRef.current.size;
              if (hasAddedOrUpdated || hasDeleted) {
                setProductSyncNotification('পণ্য তালিকা লাইভ আপডেট হয়েছে!');
              }
            }

            knownProductMapRef.current.clear();
            liveProducts.forEach((p) => {
              knownProductMapRef.current.set(p.id, p.updatedAt || p.createdAt || '');
            });
            hasInitializedProductsRef.current = true;

            setProducts(liveProducts);
            setIsLoading(false);
            scheduleSafeLocalCache('sundarban_products_cache', liveProducts);
          } else {
            // Check settings/productsSeeded before deciding whether empty means first-boot vs all-deleted
            let alreadySeeded = productsSeededRef.current;
            if (!alreadySeeded && !snapshot.metadata.fromCache) {
              try {
                const sSnap = await withTimeout(getDocFromServer(doc(firestoreDb, 'settings', 'general')), 3500);
                alreadySeeded = Boolean(sSnap.data()?.productsSeeded);
                productsSeededRef.current = alreadySeeded;
              } catch {}
            }

            if (alreadySeeded) {
              if (hasInitializedProductsRef.current && knownProductMapRef.current.size > 0) {
                setProductSyncNotification('পণ্য তালিকা লাইভ আপডেট হয়েছে!');
              }
              knownProductMapRef.current.clear();
              hasInitializedProductsRef.current = true;
              setProducts([]);
              setIsLoading(false);
              scheduleSafeLocalCache('sundarban_products_cache', []);
            } else if (!snapshot.metadata.fromCache) {
              // First time seed into Firestore only when confirmed from server (not cold cache)
              for (const p of DEFAULT_PRODUCTS) {
                try {
                  await setDoc(doc(firestoreDb, 'products', p.id), sanitizeFirestoreData(p));
                } catch (e) {}
              }
              setDoc(doc(firestoreDb, 'settings', 'general'), { productsSeeded: true }, { merge: true }).catch(() => {});
              productsSeededRef.current = true;
            }
          }
        },
        (error) => {
          logSnapshotError(error, 'products');
        }
      );

      // 2. Live Orders Subscription (Instant alert when buyer orders!)
      const ordersCol = collection(firestoreDb, 'orders');
      unsubscribeOrders = onSnapshot(
        ordersCol,
        (snapshot) => {
          if (!snapshot.empty) {
            const liveOrders: Order[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data() as Order;
              if (data && (data.customerName || data.id)) {
                liveOrders.push({
                  ...data,
                  id: data.id || `#${docSnap.id}`,
                });
              }
            });

            liveOrders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

            if (hasInitializedOrdersRef.current) {
              const brandNewOrders = liveOrders.filter(
                (ord) =>
                  ord.status === 'Pending' &&
                  !knownOrderIdsRef.current.has(ord.id) &&
                  !knownOrderIdsRef.current.has(ord.id.replace(/^#/, ''))
              );

              if (brandNewOrders.length > 0 && adminTokenRef.current) {
                triggerAdminOrderAlert(brandNewOrders[0]);
              }
            }

            liveOrders.forEach((o) => {
              knownOrderIdsRef.current.add(o.id);
              knownOrderIdsRef.current.add(o.id.replace(/^#/, ''));
            });
            hasInitializedOrdersRef.current = true;

            setOrders(liveOrders);
            scheduleSafeLocalCache('sundarban_orders_cache', liveOrders);
          } else {
            hasInitializedOrdersRef.current = true;
            setOrders([]);
            scheduleSafeLocalCache('sundarban_orders_cache', []);
          }
        },
        (error) => {
          logSnapshotError(error, 'orders');
        }
      );

      // 3. Live Settings Subscription
      const settingsDocRef = doc(firestoreDb, 'settings', 'general');
      unsubscribeSettings = onSnapshot(
        settingsDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            const liveSettings = docSnap.data() as WebsiteSettings & {
              productsSeeded?: boolean;
              categoriesSeeded?: boolean;
              faqSeeded?: boolean;
              luckySeeded?: boolean;
              offerBannersSeeded?: boolean;
              offersSeeded?: boolean;
            };
            if (liveSettings) {
              productsSeededRef.current = Boolean(liveSettings.productsSeeded);
              categoriesSeededRef.current = Boolean(liveSettings.categoriesSeeded);
              faqSeededRef.current = Boolean(liveSettings.faqSeeded);
              luckySeededRef.current = Boolean(liveSettings.luckySeeded);
              offerBannersSeededRef.current = Boolean(liveSettings.offerBannersSeeded);
              offersSeededRef.current = Boolean(liveSettings.offersSeeded);
            }
            if (liveSettings && (liveSettings.brandName || liveSettings.whatsappNumber)) {
              hasLoadedLiveSettingsRef.current = true;
              setSettings((prev) => ({
                ...prev,
                ...liveSettings,
              }));
              try {
                localStorage.setItem('sundarban_settings_cache', JSON.stringify(liveSettings));
              } catch (e) {}
            }
          } else if (!docSnap.metadata.fromCache) {
            setDoc(settingsDocRef, sanitizeFirestoreData(defaultSettings), { merge: true }).catch(() => {});
          }
        },
        (error) => {
          logSnapshotError(error, 'settings/general');
        }
      );

      // 4. Live Customer Reviews Subscription (Always update even when 0 reviews remain!)
      const reviewsCol = collection(firestoreDb, 'reviews');
      unsubscribeReviews = onSnapshot(
        reviewsCol,
        (snapshot) => {
          const liveRevs: Review[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Review;
            if (data && data.customerName) {
              liveRevs.push({
                ...data,
                id: docSnap.id,
              });
            }
          });
          liveRevs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setReviews(liveRevs);
        },
        (error) => {
          logSnapshotError(error, 'reviews');
        }
      );

      // 5. Live Categories Subscription (Respects categoriesSeeded so deleted categories never resurrect!)
      const categoriesCol = collection(firestoreDb, 'categories');
      unsubscribeCategories = onSnapshot(
        categoriesCol,
        async (snapshot) => {
          if (!snapshot.empty) {
            const liveCats: Category[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data() as Category;
              if (data && data.nameBn) {
                liveCats.push({ ...data, id: docSnap.id });
              }
            });
            setCategories(liveCats);
          } else {
            let seeded = categoriesSeededRef.current;
            if (!seeded && !snapshot.metadata.fromCache) {
              try {
                const sSnap = await withTimeout(getDocFromServer(doc(firestoreDb, 'settings', 'general')), 3500);
                seeded = Boolean(sSnap.data()?.categoriesSeeded);
                categoriesSeededRef.current = seeded;
              } catch {}
            }
            if (seeded) {
              setCategories([]);
            }
          }
        },
        (error) => {
          logSnapshotError(error, 'categories');
        }
      );

      // 6. Live Chat Messages Subscription
      const messagesCol = collection(firestoreDb, 'messages');
      unsubscribeMessages = onSnapshot(
        messagesCol,
        (snapshot) => {
          const liveMsgs: Message[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Message;
            if (data && data.text) {
              liveMsgs.push({ ...data, id: docSnap.id });
            }
          });
          liveMsgs.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
          setMessages(liveMsgs);
        },
        (error) => {
          logSnapshotError(error, 'messages');
        }
      );

      // 7. Live FAQ Subscription (Respects faqSeeded)
      const faqCol = collection(firestoreDb, 'faq');
      unsubscribeFaq = onSnapshot(
        faqCol,
        async (snapshot) => {
          if (!snapshot.empty) {
            const liveFaq: FAQItem[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data() as FAQItem;
              if (data && data.question) {
                liveFaq.push({ ...data, id: docSnap.id });
              }
            });
            liveFaq.sort((a, b) => (a.priority || 0) - (b.priority || 0));
            setFaqList(liveFaq);
          } else {
            let seeded = faqSeededRef.current;
            if (!seeded && !snapshot.metadata.fromCache) {
              try {
                const sSnap = await withTimeout(getDocFromServer(doc(firestoreDb, 'settings', 'general')), 3500);
                seeded = Boolean(sSnap.data()?.faqSeeded);
                faqSeededRef.current = seeded;
              } catch {}
            }
            if (seeded) {
              setFaqList([]);
            }
          }
        },
        (error) => {
          logSnapshotError(error, 'faq');
        }
      );

      // 8. Live Single-Winner Lucky Scratch Coupon Subscription (Real-time sync across all phones!)
      const luckyDocRef = doc(firestoreDb, 'lucky_coupons', 'current');
      unsubscribeLuckyCoupon = onSnapshot(
        luckyDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setLuckyCoupon(docSnap.data() as LuckyCoupon);
          } else if (luckySeededRef.current) {
            setLuckyCoupon(null);
          }
        },
        (error) => {
          logSnapshotError(error, 'lucky_coupons/current');
        }
      );
      // 9. Live Sellers Subscription
      const sellersCol = collection(firestoreDb, 'sellers');
      unsubscribeSellers = onSnapshot(
        sellersCol,
        (snapshot) => {
          const liveSellers: Seller[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Seller;
            if (data && data.shopName) {
              liveSellers.push({ ...data, id: docSnap.id });
            }
          });
          setSellers(liveSellers);
        },
        (error) => {
          logSnapshotError(error, 'sellers');
        }
      );

      // 10. Live Offer Banners Subscription
      unsubscribeOfferBanners = onSnapshot(
        collection(firestoreDb, 'offer_banners'),
        (snapshot) => {
          const liveBanners: OfferBanner[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as OfferBanner;
            if (data && data.imageUrl) {
              liveBanners.push({ ...data, id: docSnap.id });
            }
          });
          liveBanners.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          setOfferBanners(liveBanners);
        },
        (error) => {
          logSnapshotError(error, 'offer_banners');
        }
      );

      // 11. Live Offers Subscription
      unsubscribeOffers = onSnapshot(
        collection(firestoreDb, 'offers'),
        (snapshot) => {
          const liveOffers: Offer[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Offer;
            if (data && data.title) {
              liveOffers.push({ ...data, id: docSnap.id });
            }
          });
          liveOffers.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
          setOffers(liveOffers);
        },
        (error) => {
          logSnapshotError(error, 'offers');
        }
      );

      // 12. Live Admin Notifications Subscription
      unsubscribeNotifications = onSnapshot(
        collection(firestoreDb, 'admin_notifications'),
        (snapshot) => {
          if (!adminTokenRef.current) {
            setNotifications([]);
            return;
          }
          const liveNotifs: AdminNotification[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as AdminNotification;
            if (data && data.title) {
              liveNotifs.push({ ...data, id: docSnap.id });
            }
          });
          liveNotifs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setNotifications(liveNotifs.slice(0, 150));
        },
        (error) => {
          logSnapshotError(error, 'admin_notifications');
        }
      );
    } catch (err) {
      console.warn('Firestore live listener init error:', err);
    }

    return () => {
      if (unsubscribeProducts) unsubscribeProducts();
      if (unsubscribeOrders) unsubscribeOrders();
      if (unsubscribeSettings) unsubscribeSettings();
      if (unsubscribeReviews) unsubscribeReviews();
      if (unsubscribeCategories) unsubscribeCategories();
      if (unsubscribeMessages) unsubscribeMessages();
      if (unsubscribeFaq) unsubscribeFaq();
      if (unsubscribeLuckyCoupon) unsubscribeLuckyCoupon();
      if (unsubscribeSellers) unsubscribeSellers();
      if (unsubscribeOfferBanners) unsubscribeOfferBanners();
      if (unsubscribeOffers) unsubscribeOffers();
      if (unsubscribeNotifications) unsubscribeNotifications();
    };
  }, []);

  // Automatically clear stale local Lucky Claim when round resets, is redeemed, or deleted
  useEffect(() => {
    if (!myLuckyClaim) return;
    if (
      (luckyCoupon && (luckyCoupon.id !== myLuckyClaim.id || luckyCoupon.isRedeemed)) ||
      (luckyCoupon === null && luckySeededRef.current)
    ) {
      setMyLuckyClaim(null);
      try {
        localStorage.removeItem('sundarban_my_lucky_claim');
      } catch {}
    }
  }, [luckyCoupon, myLuckyClaim]);

  // Instant SSE live-events stream (<50ms) with auto-reconnect + 3s /api/sync-check + 45s full refresh + online/focus sync
  useEffect(() => {
    const syncKeys = [
      'productsSig',
      'ordersSig',
      'categoriesSig',
      'faqSig',
      'messagesSig',
      'reviewsSig',
      'bannersSig',
      'offersSig',
      'notificationsSig',
      'settingsSig',
      'luckySig',
    ];

    let isApplyingDelta = false;
    let queuedSigs: Record<string, string> | null = null;
    let disposed = false;

    const applySigsIfChanged = async (sigs: Record<string, string>) => {
      if (!sigs) return;
      if (isRefreshingRef.current || isApplyingDelta) {
        queuedSigs = sigs;
        return;
      }
      const prev = lastServerSigsRef.current;

      if (!prev) {
        lastServerSigsRef.current = sigs;
        if (sigs.ordersSig && sigs.ordersSig !== '0' && knownOrderIdsRef.current.size === 0) {
          refreshData();
        }
        return;
      }

      const changed = syncKeys.some((k) => sigs[k] && sigs[k] !== prev[k]);
      if (!changed) return;

      isApplyingDelta = true;
      try {
        const dataRes = await withTimeout(
          fetch(`/api/data?_t=${Date.now()}`, {
            cache: 'no-store',
            headers: adminTokenRef.current ? { Authorization: `Bearer ${adminTokenRef.current}` } : undefined,
          }),
          10000,
          'Sync data fetch timeout'
        );
        const dct = dataRes.headers.get('content-type') || '';
        if (dataRes.ok && dct.includes('application/json')) {
          const data = await dataRes.json();
          const effectiveSigs = (data.sigs as Record<string, string> | undefined) || sigs;
          if (effectiveSigs.productsSig !== prev.productsSig && Array.isArray(data.products)) {
            const freshProds = [...data.products];
            freshProds.sort((a: Product, b: Product) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setProducts(freshProds);
            setIsLoading(false);
            scheduleSafeLocalCache('sundarban_products_cache', freshProds);
            if (hasInitializedProductsRef.current) {
              setProductSyncNotification('পণ্য তালিকা লাইভ আপডেট হয়েছে!');
            }
            knownProductMapRef.current.clear();
            freshProds.forEach((p: Product) => knownProductMapRef.current.set(p.id, p.updatedAt || p.createdAt || ''));
            hasInitializedProductsRef.current = true;
          }
          if (effectiveSigs.ordersSig !== prev.ordersSig && Array.isArray(data.orders)) {
            const freshOrders = [...data.orders];
            freshOrders.sort((a: Order, b: Order) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            if (hasInitializedOrdersRef.current) {
              const brandNewOrders = freshOrders.filter(
                (ord: Order) =>
                  ord.status === 'Pending' &&
                  !knownOrderIdsRef.current.has(ord.id) &&
                  !knownOrderIdsRef.current.has((ord.id || '').replace(/^#/, ''))
              );
              if (brandNewOrders.length > 0 && adminTokenRef.current) {
                triggerAdminOrderAlert(brandNewOrders[0]);
              }
            }
            freshOrders.forEach((o: Order) => {
              knownOrderIdsRef.current.add(o.id);
              knownOrderIdsRef.current.add((o.id || '').replace(/^#/, ''));
            });
            hasInitializedOrdersRef.current = true;
            setOrders(freshOrders);
            scheduleSafeLocalCache('sundarban_orders_cache', freshOrders);
          }
          if (effectiveSigs.categoriesSig !== prev.categoriesSig && Array.isArray(data.categories)) {
            setCategories(data.categories);
          }
          if (effectiveSigs.faqSig !== prev.faqSig && Array.isArray(data.faqList)) {
            setFaqList(data.faqList);
          }
          if (effectiveSigs.messagesSig !== prev.messagesSig && Array.isArray(data.messages)) {
            setMessages(data.messages);
          }
          if (effectiveSigs.reviewsSig !== prev.reviewsSig && Array.isArray(data.reviews)) {
            setReviews(data.reviews);
          }
          if (effectiveSigs.bannersSig !== prev.bannersSig && Array.isArray(data.offerBanners)) {
            const sortedB = [...data.offerBanners].sort((a: OfferBanner, b: OfferBanner) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
            setOfferBanners(sortedB);
          }
          if (effectiveSigs.offersSig !== prev.offersSig && Array.isArray(data.offers)) {
            const sortedO = [...data.offers].sort((a: Offer, b: Offer) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
            setOffers(sortedO);
          }
          if (effectiveSigs.servicesSig !== prev.servicesSig && Array.isArray(data.services)) {
            const sortedS = [...data.services].sort((a: ServiceItem, b: ServiceItem) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
            setServices(sortedS);
          }
          if (effectiveSigs.notificationsSig !== prev.notificationsSig && Array.isArray(data.notifications) && adminTokenRef.current) {
            setNotifications(data.notifications);
          }
          if (effectiveSigs.settingsSig !== prev.settingsSig && data.settings) {
            hasLoadedLiveSettingsRef.current = true;
            setSettings((prevSet) => ({ ...prevSet, ...data.settings }));
            scheduleSafeLocalCache('sundarban_settings_cache', data.settings);
          }
          if (effectiveSigs.luckySig !== prev.luckySig && 'luckyCoupon' in data) {
            setLuckyCoupon(data.luckyCoupon || null);
          }
          if (Array.isArray(data.sellers)) {
            setSellers(data.sellers);
          }
          lastServerSigsRef.current = effectiveSigs;
        }
      } catch {
      } finally {
        isApplyingDelta = false;
        const pending = queuedSigs;
        queuedSigs = null;
        if (pending && !isRefreshingRef.current) {
          void applySigsIfChanged(pending);
        }
      }
    };

    const checkServerDelta = async () => {
      if (document.visibilityState !== 'visible' || isRefreshingRef.current || navigator.onLine === false) return;
      try {
        const res = await withTimeout(
          fetch(`/api/sync-check?_t=${Date.now()}`, { cache: 'no-store' }),
          6000,
          'Sync check timeout'
        );
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return;
        const sigs = (await res.json()) as Record<string, string>;
        setConnectionStatus('live');
        await applySigsIfChanged(sigs);
      } catch {}
    };

    let evtSource: EventSource | null = null;
    let sseReconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempt = 0;

    const connectSse = () => {
      if (disposed || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
      if (navigator.onLine === false) {
        setConnectionStatus('offline');
        return;
      }
      if (evtSource) {
        evtSource.close();
        evtSource = null;
      }
      try {
        evtSource = new EventSource('/api/live-events');
        evtSource.onopen = () => {
          reconnectAttempt = 0;
          setConnectionStatus('live');
        };
        evtSource.addEventListener('sync', (ev: MessageEvent) => {
          try {
            setConnectionStatus('live');
            const parsed = JSON.parse(ev.data) as Record<string, string>;
            void applySigsIfChanged(parsed);
          } catch {}
        });
        evtSource.onerror = () => {
          if (disposed) return;
          evtSource?.close();
          evtSource = null;
          setConnectionStatus(navigator.onLine === false ? 'offline' : 'reconnecting');
          const delay = Math.min(15000, 1500 * Math.pow(1.6, reconnectAttempt));
          reconnectAttempt += 1;
          if (sseReconnectTimer) clearTimeout(sseReconnectTimer);
          sseReconnectTimer = setTimeout(connectSse, delay);
        };
      } catch {}
    };

    connectSse();

    const deltaInterval = setInterval(checkServerDelta, 15000);
    const fullInterval = setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) refreshData();
    }, 5 * 60 * 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefreshAtRef.current > 15000) {
        refreshData();
        if (!evtSource) connectSse();
      }
    };

    const handleOnline = () => {
      setConnectionStatus('reconnecting');
      reconnectAttempt = 0;
      refreshData().finally(() => {
        connectSse();
      });
    };

    const handleOffline = () => {
      setConnectionStatus('offline');
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'sundarban_products_cache' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setProducts(parsed);
        } catch (err) {}
      }
    };

    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      disposed = true;
      if (sseReconnectTimer) clearTimeout(sseReconnectTimer);
      if (evtSource) evtSource.close();
      clearInterval(deltaInterval);
      clearInterval(fullInterval);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [refreshData, scheduleSafeLocalCache, withTimeout]);

  // Admin login check with brute force lock support
  const loginAdmin = async (
    password: string
  ): Promise<{ success: boolean; error?: string; isLocked?: boolean; remainingSec?: number }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        return { success: false, error: 'সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।' };
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminToken(data.token);
        localStorage.setItem('sundarban_admin_token', data.token);
        await refreshData();
        return { success: true };
      }
      return {
        success: false,
        error: data.error || 'ভুল পাসওয়ার্ড',
        isLocked: Boolean(data.isLocked),
        remainingSec: data.remainingSec,
      };
    } catch {
      return { success: false, error: 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।' };
    }
  };

  const logoutAdmin = () => {
    setAdminToken(null);
    setProductCosts({});
    setOrderCosts({});
    localStorage.removeItem('sundarban_admin_token');
  };

  const updateAdminPassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ password: newPassword }),
      });
      await handleAdminApiResponse(res);
      const data = await res.json();
      if (data.success) {
        return { success: true };
      }
      return { success: false, error: data.error || 'পাসওয়ার্ড আপডেট ব্যর্থ হয়েছে' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।' };
    }
  };

  // Customer Reviews Actions
  const addReview = async (reviewData: {
    productId: string;
    productNameBn?: string;
    customerName: string;
    customerPhone?: string;
    rating: number;
    comment: string;
  }): Promise<Review> => {
    const id = `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newRev: Review = {
      id,
      productId: reviewData.productId,
      productNameBn: reviewData.productNameBn || '',
      customerName: reviewData.customerName.trim(),
      customerPhone: reviewData.customerPhone ? reviewData.customerPhone.trim() : '',
      rating: reviewData.rating,
      comment: reviewData.comment.trim(),
      createdAt: new Date().toISOString(),
      status: 'approved',
    };

    // Server persists to Cloud Firestore (masked phone + validated) and db.json atomically
    let savedRev: Review | null = null;
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRev),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const parsed = await res.json();
        if (parsed && parsed.id) savedRev = parsed;
      } else if (!res.ok && ct.includes('application/json')) {
        const errData = await res.json().catch(() => null);
        if (errData?.error) throw new Error(errData.error);
      }
    } catch (err: any) {
      if (err?.message && !String(err.message).includes('fetch')) throw err;
    }

    if (!savedRev) {
      const publicRev: Review = { ...newRev, customerPhone: '' };
      await setDoc(doc(firestoreDb, 'reviews', publicRev.id), sanitizeFirestoreData(publicRev));
      setDoc(
        doc(firestoreDb, 'settings', 'sync_meta'),
        { nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, updatedAt: new Date().toISOString(), reason: 'client_review' },
        { merge: true }
      ).catch(() => {});
      savedRev = publicRev;
    }

    // Update local state immediately; onSnapshot also pushes to every other phone/computer in real-time
    setReviews((prev) => [savedRev as Review, ...prev.filter((r) => r.id !== savedRev!.id)]);
    return savedRev;
  };

  const deleteReview = async (reviewId: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('রিভিউ মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(reviewId).trim();
    const res = await fetch(`/api/reviews/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);

    // Reinforce direct Firestore deletion & immediate local UI removal
    try {
      await deleteDoc(doc(firestoreDb, 'reviews', cleanId));
    } catch (e) {
      console.warn('Client Firestore review delete reinforce notice:', e);
    }
    setReviews((prev) => prev.filter((r) => String(r.id).trim() !== cleanId));
    return true;
  };

  const productRatingsMap = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const r of reviews) {
      const existing = map.get(r.productId);
      if (existing) {
        existing.sum += r.rating || 5;
        existing.count += 1;
      } else {
        map.set(r.productId, { sum: r.rating || 5, count: 1 });
      }
    }
    const result = new Map<string, { average: number; count: number }>();
    map.forEach((val, key) => {
      result.set(key, {
        average: Number((val.sum / val.count).toFixed(1)),
        count: val.count,
      });
    });
    return result;
  }, [reviews]);

  const getProductReviews = useCallback(
    (productId: string) => {
      return reviews.filter((r) => r.productId === productId);
    },
    [reviews]
  );

  const getProductRating = useCallback(
    (productId: string) => {
      return productRatingsMap.get(productId) || { average: 5.0, count: 0 };
    },
    [productRatingsMap]
  );

  const fetchLoginHistory = async (): Promise<LoginHistoryEntry[]> => {
    try {
      const res = await fetch('/api/auth/login-history', {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setLoginHistory(data);
        return data;
      }
    } catch (e) {}
    return [];
  };

  // Product actions - Authenticated server + Cloud Firestore for instant live multi-device sync
  const addProduct = async (productData: Partial<Product>): Promise<Product> => {
    if (!adminToken) {
      throw new Error('পণ্য যুক্ত করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const id = productData.id || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    let rawImages =
      Array.isArray(productData.images) && productData.images.length > 0 && productData.images[0]
        ? productData.images
        : ['/images/white-biscuits.png'];

    const compressedImages = await Promise.all(
      rawImages.map(async (img) => {
        if (typeof img === 'string' && img.startsWith('data:image')) {
          try {
            return await compressImage(img, 640, 640, 0.68);
          } catch {
            return img;
          }
        }
        return img;
      })
    );

    const regPrice = Number(productData.regularPrice) || Number(productData.salePrice) || 0;
    const sPrice = Number(productData.salePrice) || regPrice;
    const discount =
      productData.discountPercent !== undefined && productData.discountPercent !== null
        ? Number(productData.discountPercent)
        : regPrice > sPrice && regPrice > 0
        ? Math.round(((regPrice - sPrice) / regPrice) * 100)
        : 0;

    const created: Product = {
      id,
      nameBn: productData.nameBn || '',
      nameEn: productData.nameEn || productData.nameBn || '',
      description: productData.description || '',
      regularPrice: regPrice,
      salePrice: sPrice,
      discountPercent: discount,
      customPriceLabel: productData.customPriceLabel || '',
      category: productData.category || 'অন্যান্য পণ্য',
      stockQuantity: Number(productData.stockQuantity) || 10,
      unit: productData.unit || 'KG',
      images: compressedImages,
      status: productData.status || 'published',
      isAvailable: productData.isAvailable !== false,
      isHidden: Boolean(productData.isHidden),
      sizes: Array.isArray(productData.sizes) ? productData.sizes : [],
      colors: Array.isArray(productData.colors) ? productData.colors : [],
      shopName: productData.shopName || 'SUNDARBAN BD',
      createdAt: productData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const payloadToServer: Partial<Product> = {
      ...created,
      ...(productData.purchasePrice !== undefined && productData.purchasePrice !== null
        ? { purchasePrice: Number(productData.purchasePrice) || 0 }
        : {}),
    };

    const res = await withTimeout(
      fetch('/api/products', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payloadToServer),
      }),
      15000,
      'সার্ভারে পণ্য আপলোড হতে বেশি সময় লাগছে। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    const savedProduct: Product = await res.json();
    productsSeededRef.current = true;

    // Reinforce direct Cloud Firestore sync (capped at 1.5s wait so UI never hangs if WebChannel is throttled)
    await reinforceFirestoreWrite(
      setDoc(doc(firestoreDb, 'products', savedProduct.id), sanitizeFirestoreData(savedProduct), { merge: true })
    );

    if (productData.purchasePrice !== undefined && productData.purchasePrice !== null) {
      setProductCosts((prev) => ({
        ...prev,
        [savedProduct.id]: Math.max(0, Number(productData.purchasePrice) || 0),
      }));
    }

    knownProductMapRef.current.set(savedProduct.id, savedProduct.updatedAt || savedProduct.createdAt || '');
    hasInitializedProductsRef.current = true;
    setProducts((prev) => {
      const next = [savedProduct, ...prev.filter((p) => p.id !== savedProduct.id)];
      scheduleSafeLocalCache('sundarban_products_cache', next);
      return next;
    });

    return savedProduct;
  };

  const updateProduct = async (id: string, productData: Partial<Product>): Promise<Product> => {
    if (!adminToken) {
      throw new Error('পণ্য আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const existing = products.find((p) => p.id === id);

    let updatedImages = productData.images;
    if (Array.isArray(updatedImages) && updatedImages.length > 0) {
      updatedImages = await Promise.all(
        updatedImages.map(async (img) => {
          if (typeof img === 'string' && img.startsWith('data:image')) {
            try {
              return await compressImage(img, 640, 640, 0.68);
            } catch {
              return img;
            }
          }
          return img;
        })
      );
    }

    const regPrice = Number(
      productData.regularPrice ?? existing?.regularPrice ?? productData.salePrice ?? 0
    );
    const sPrice = Number(
      productData.salePrice ?? existing?.salePrice ?? regPrice
    );
    const discount =
      productData.discountPercent !== undefined && productData.discountPercent !== null
        ? Number(productData.discountPercent)
        : existing?.discountPercent !== undefined && existing?.discountPercent !== null
        ? Number(existing.discountPercent)
        : regPrice > sPrice && regPrice > 0
        ? Math.round(((regPrice - sPrice) / regPrice) * 100)
        : 0;

    const updatedPayload: Partial<Product> = {
      ...productData,
      regularPrice: regPrice,
      salePrice: sPrice,
      discountPercent: discount,
      customPriceLabel:
        productData.customPriceLabel !== undefined
          ? productData.customPriceLabel
          : (existing?.customPriceLabel || ''),
      ...(updatedImages ? { images: updatedImages } : {}),
    };

    const res = await withTimeout(
      fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatedPayload),
      }),
      15000,
      'সার্ভারে পণ্য আপডেট হতে বেশি সময় লাগছে। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    const savedProduct: Product = await res.json();

    await reinforceFirestoreWrite(
      setDoc(doc(firestoreDb, 'products', id), sanitizeFirestoreData(savedProduct), { merge: true })
    );

    if (productData.purchasePrice !== undefined && productData.purchasePrice !== null) {
      setProductCosts((prev) => ({
        ...prev,
        [id]: Math.max(0, Number(productData.purchasePrice) || 0),
      }));
    }

    knownProductMapRef.current.set(id, savedProduct.updatedAt || savedProduct.createdAt || '');
    setProducts((prev) => {
      const next = prev.map((p) => (p.id === id ? savedProduct : p));
      scheduleSafeLocalCache('sundarban_products_cache', next);
      return next;
    });

    return savedProduct;
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('পণ্য মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(id).trim();

    const res = await withTimeout(
      fetch(`/api/products/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      }),
      15000,
      'পণ্য মুছে ফেলার সময় সার্ভার রেসপন্স করেনি। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    productsSeededRef.current = true;

    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'products', cleanId)));
    knownProductMapRef.current.delete(cleanId);

    setProductCosts((prev) => {
      const next = { ...prev };
      delete next[cleanId];
      return next;
    });

    setProducts((prev) => {
      const next = prev.filter((p) => String(p.id).trim() !== cleanId);
      scheduleSafeLocalCache('sundarban_products_cache', next);
      return next;
    });

    return true;
  };

  // Category actions
  const addCategory = async (nameBn: string, nameEn: string, icon = 'Box'): Promise<Category> => {
    if (!adminToken) {
      throw new Error('ক্যাটাগরি যুক্ত করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ nameBn, nameEn, icon }),
    });
    await handleAdminApiResponse(res);
    const created: Category = await res.json();
    categoriesSeededRef.current = true;
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'categories', created.id), sanitizeFirestoreData(created), { merge: true }));
    setCategories((prev) => [...prev.filter((c) => c.id !== created.id), created]);
    return created;
  };

  const deleteCategory = async (id: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('ক্যাটাগরি মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(id).trim();
    const res = await fetch(`/api/categories/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    categoriesSeededRef.current = true;
    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'categories', cleanId)));
    setCategories((prev) => prev.filter((c) => String(c.id).trim() !== cleanId));
    return true;
  };

  // Order actions - Race server (/api/orders) + direct Cloud Firestore so mobile networks never hang or fake success!
  const submitOrder = async (
    orderData: Partial<Order> & { luckyClaimToken?: string }
  ): Promise<Order> => {
    const mustLogin = settings.requireCustomerLogin !== false;
    if (mustLogin && !customerUser && !phoneCustomer && !adminToken) {
      throw new Error('অর্ডার করতে অনুগ্রহ করে নাম ও মোবাইল নম্বর অথবা Google দিয়ে লগইন করুন।');
    }

    if (inFlightSubmitRef.current) {
      throw new Error('আপনার অর্ডার ইতিমধ্যেই প্রক্রিয়াধীন আছে, অনুগ্রহ করে একটু অপেক্ষা করুন।');
    }
    inFlightSubmitRef.current = true;

    try {
      const customerIdToken = await getCustomerAuthToken();
      const { luckyClaimToken, ...publicFields } = orderData;
      const sequence = Math.floor(1000 + Math.random() * 9000);
      const orderId = publicFields.id || `SB${Date.now().toString().slice(-4)}${sequence.toString().slice(-2)}`;
      const displayId = orderId.startsWith('#') ? orderId : `#${orderId}`;
      const docId = orderId.replace(/^#/, '');
      const timestamp = new Date().toISOString();

      const safeItems = await Promise.all(
        (publicFields.items || []).map(async (item) => {
          const fallbackProdImg = products.find((p) => p.id === item.productId)?.images?.[0] || '';
          const thumb = await createSmallOrderThumb(item.image || fallbackProdImg);
          return {
            ...item,
            image: thumb,
            ...(item.selectedSize ? { selectedSize: item.selectedSize } : {}),
            ...(item.selectedColor ? { selectedColor: item.selectedColor } : {}),
          };
        })
      );

      const idempotencyKey =
        publicFields.idempotencyKey ||
        `idk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const newOrder: Order = {
        id: displayId,
        customerName: publicFields.customerName || 'সম্মানিত ক্রেতা',
        mobileNumber: publicFields.mobileNumber || '',
        district: publicFields.district || 'খুলনা',
        upazila: publicFields.upazila || 'পাইকগাছা',
        union: publicFields.union || '',
        village: publicFields.village || '',
        houseRoadAddress: publicFields.houseRoadAddress || '',
        items: safeItems,
        itemTotal: Number(publicFields.itemTotal) || 0,
        deliveryCharge: Number(publicFields.deliveryCharge) || 0,
        deliveryChargeType: publicFields.deliveryChargeType || (publicFields.deliveryCharge === 0 ? 'negotiable' : 'fixed'),
        discountAmount: Number(publicFields.discountAmount) || 0,
        ...(publicFields.couponCode ? { couponCode: publicFields.couponCode.trim().toUpperCase() } : {}),
        grandTotal: Number(publicFields.grandTotal) || 0,
        notes: publicFields.notes || '',
        paymentMethod: publicFields.paymentMethod || 'Cash on Delivery',
        paymentStatus: 'Pending',
        transactionId: publicFields.transactionId ? publicFields.transactionId.trim().toUpperCase() : '',
        paymentSenderNumber: publicFields.paymentSenderNumber ? publicFields.paymentSenderNumber.trim() : '',
        status: 'Pending',
        viewedByAdmin: false,
        idempotencyKey,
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

      let firestoreOk = false;
      let serverOk = false;
      let serverErrorMsg = '';
      let persistedOrder: Order = newOrder;

      // When login is required, skip unauthenticated direct Firestore write and use server-verified endpoint first
      const firestorePromise = mustLogin && !adminToken
        ? Promise.resolve(false)
        : withTimeout(
            setDoc(doc(firestoreDb, 'orders', docId), sanitizeFirestoreData(newOrder)).then(async () => {
              firestoreOk = true;
              const orderNotif: AdminNotification = {
                id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: 'order',
                title: `🔔 নতুন অর্ডার ${displayId}`,
                message: `${newOrder.customerName} (${newOrder.mobileNumber}) — ৳${newOrder.grandTotal}`,
                orderId: displayId,
                read: false,
                createdAt: timestamp,
              };
              setDoc(doc(firestoreDb, 'admin_notifications', orderNotif.id), sanitizeFirestoreData(orderNotif)).catch(() => {});
              setDoc(
                doc(firestoreDb, 'settings', 'sync_meta'),
                { nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, updatedAt: new Date().toISOString(), reason: 'client_order' },
                { merge: true }
              ).catch(() => {});
              return true;
            }),
            10000,
            'Firestore order write timeout'
          ).catch((err) => {
            console.warn('Firestore direct order write notice:', err);
            return false;
          });

      const orderHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerIdToken) {
        orderHeaders['X-Customer-Token'] = customerIdToken;
      }
      if (adminToken) {
        orderHeaders['Authorization'] = `Bearer ${adminToken}`;
      }

      const serverPromise = withTimeout(
        fetch('/api/orders', {
          method: 'POST',
          headers: orderHeaders,
          body: JSON.stringify({
            ...newOrder,
            ...(luckyClaimToken ? { luckyClaimToken } : {}),
          }),
        }),
        12000,
        'Server order timeout'
      )
        .then(async (apiRes) => {
          const ct = apiRes.headers.get('content-type') || '';
          if (apiRes.ok && ct.includes('application/json')) {
            try {
              const savedFromServer = await apiRes.json();
              if (savedFromServer && savedFromServer.id) {
                persistedOrder = savedFromServer;
                serverOk = true;
                if (luckyClaimToken && myLuckyClaim && myLuckyClaim.claimToken === luckyClaimToken) {
                  setMyLuckyClaim(null);
                  try {
                    localStorage.removeItem('sundarban_my_lucky_claim');
                  } catch {}
                }
                return true;
              }
            } catch {}
          } else if (ct.includes('application/json')) {
            try {
              const errJson = await apiRes.json();
              serverErrorMsg = errJson?.error || '';
            } catch {}
          }
          return false;
        })
        .catch((err) => {
          console.warn('Server order API notice:', err);
          return false;
        });

      const gotServer = await serverPromise;
      if (!gotServer) {
        await firestorePromise;
      }

      if (!firestoreOk && !serverOk) {
        throw new Error(
          serverErrorMsg ||
            'দুঃখিত! ইন্টারনেট বা সার্ভার সংযোগের কারণে অর্ডারটি পৌঁছায়নি। অনুগ্রহ করে আবার "অর্ডার জমা দিন" বাটনে চাপ দিন।'
        );
      }

      const finalId = persistedOrder.id || displayId;
      const finalCleanId = finalId.replace(/^#/, '');
      knownOrderIdsRef.current.add(finalId);
      knownOrderIdsRef.current.add(finalCleanId);

      // Only alert the Admin browser — customers already see their own Order Success popup
      if (adminTokenRef.current) {
        triggerAdminOrderAlert(persistedOrder, '🔔 নতুন অর্ডার!');
      }
      setRecentOrderIds((prev) => [finalId, ...prev.filter((id) => id !== finalId)].slice(0, 10));

      setOrders((prev) => {
        const next = [persistedOrder, ...prev.filter((o) => o.id !== finalId && o.id !== finalCleanId)];
        scheduleSafeLocalCache('sundarban_orders_cache', next);
        return next;
      });
      clearCart();

      return persistedOrder;
    } finally {
      inFlightSubmitRef.current = false;
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    reason?: string,
    notes?: string
  ): Promise<Order> => {
    if (!adminToken) {
      throw new Error('অর্ডার স্ট্যাটাস পরিবর্তন করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const docId = orderId.replace(/^#/, '');
    const displayId = orderId.startsWith('#') ? orderId : `#${orderId}`;
    const existing = orders.find(
      (o) => o.id === orderId || o.id === displayId || o.id === docId
    );

    const res = await withTimeout(
      fetch(`/api/orders/${encodeURIComponent(displayId)}/status`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          orderId: displayId,
          status,
          cancellationReason: reason,
          cancellationNotes: notes,
          customerName: existing?.customerName,
          mobileNumber: existing?.mobileNumber,
          grandTotal: existing?.grandTotal,
        }),
      }),
      15000,
      'অর্ডার স্ট্যাটাস আপডেট টাইমআউট। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    const updated: Order = await res.json();

    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'orders', docId), sanitizeFirestoreData(updated), { merge: true }));

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId || o.id === displayId || o.id === docId ? updated : o
      );
      scheduleSafeLocalCache('sundarban_orders_cache', next);
      return next;
    });

    return updated;
  };

  const verifyOrderPayment = async (
    orderId: string,
    paymentStatus: 'Pending' | 'Paid' | 'Failed',
    note?: string
  ): Promise<Order> => {
    if (!adminToken) {
      throw new Error('পেমেন্ট যাচাই করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const docId = orderId.replace(/^#/, '');
    const displayId = orderId.startsWith('#') ? orderId : `#${orderId}`;

    const res = await withTimeout(
      fetch(`/api/orders/${encodeURIComponent(displayId)}/payment`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ paymentStatus, note }),
      }),
      15000,
      'পেমেন্ট যাচাই টাইমআউট। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    const updated: Order = await res.json();

    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'orders', docId), sanitizeFirestoreData(updated), { merge: true }));

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId || o.id === displayId || o.id === docId ? updated : o
      );
      scheduleSafeLocalCache('sundarban_orders_cache', next);
      return next;
    });

    return updated;
  };

  const deleteOrder = async (orderId: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('অর্ডার মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const rawId = orderId.trim();
    const cleanId = rawId.replace(/^#/, '');
    const displayId = rawId.startsWith('#') ? rawId : `#${rawId}`;

    const res = await withTimeout(
      fetch(`/api/orders/${encodeURIComponent(displayId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      }),
      15000,
      'অর্ডার মুছতে সার্ভারে সময় বেশি লাগছে। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);

    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'orders', cleanId)));

    knownOrderIdsRef.current.delete(rawId);
    knownOrderIdsRef.current.delete(cleanId);
    knownOrderIdsRef.current.delete(displayId);

    setOrders((prev) => {
      const remaining = prev.filter(
        (o) =>
          o.id !== rawId &&
          o.id !== cleanId &&
          o.id !== displayId &&
          (o.id || '').replace(/^#/, '') !== cleanId
      );
      scheduleSafeLocalCache('sundarban_orders_cache', remaining);
      return remaining;
    });

    return true;
  };

  const clearCompletedOrders = async (): Promise<number> => {
    const toDelete = orders.filter(
      (o) => o.status === 'Delivered' || o.status === 'Cancelled'
    );
    if (toDelete.length === 0) return 0;

    let deletedCount = 0;
    for (const ord of toDelete) {
      await deleteOrder(ord.id);
      deletedCount++;
    }
    return deletedCount;
  };

  // Messages / Chat
  const sendMessage = async (
    text: string,
    customerName = 'সাধারণ ক্রেতা',
    customerPhone = '',
    sender: 'customer' | 'admin' = 'customer'
  ): Promise<Message> => {
    const fallbackMsg: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sender,
      customerName: customerName.trim() || 'সাধারণ ক্রেতা',
      customerPhone: customerPhone.trim(),
      text: text.trim(),
      timestamp: new Date().toISOString(),
      read: false,
    };
    let savedMsg: Message | null = null;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, customerName, customerPhone, sender }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const parsed = await res.json();
        if (parsed && parsed.id) savedMsg = parsed;
      }
    } catch {}

    if (!savedMsg) {
      await setDoc(doc(firestoreDb, 'messages', fallbackMsg.id), sanitizeFirestoreData(fallbackMsg));
      setDoc(
        doc(firestoreDb, 'settings', 'sync_meta'),
        { nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, updatedAt: new Date().toISOString(), reason: 'client_message' },
        { merge: true }
      ).catch(() => {});
      savedMsg = fallbackMsg;
    } else {
      await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'messages', savedMsg.id), sanitizeFirestoreData(savedMsg), { merge: true }));
    }
    setMessages((prev) => [...prev.filter((m) => m.id !== savedMsg!.id), savedMsg!]);
    return savedMsg;
  };

  const deleteMessage = async (id: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('মেসেজ মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(id).trim();
    const res = await fetch(`/api/messages/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'messages', cleanId)));
    setMessages((prev) => prev.filter((m) => String(m.id).trim() !== cleanId));
    return true;
  };

  const clearAllMessages = async (): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('সব মেসেজ মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch('/api/messages', {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    setMessages([]);
    return true;
  };

  // Settings - Authenticated server + Cloud Firestore Real-time Sync
  const updateSettings = async (newSettings: Partial<WebsiteSettings>): Promise<WebsiteSettings> => {
    if (!adminToken) {
      throw new Error('সেটিংস পরিবর্তন করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const currentSettings = settingsRef.current;
    const cleanedWhatsapp =
      newSettings.whatsappNumber !== undefined
        ? cleanBdPhoneNumber(newSettings.whatsappNumber)
        : currentSettings.whatsappNumber;
    const cleanedOfficialPhone =
      newSettings.officialPhone !== undefined
        ? cleanBdPhoneNumber(newSettings.officialPhone)
        : currentSettings.officialPhone || cleanedWhatsapp;

    const updated: WebsiteSettings & { updatedAt?: string } = {
      ...currentSettings,
      ...newSettings,
      whatsappNumber: cleanedWhatsapp,
      officialPhone: cleanedOfficialPhone,
      updatedAt: new Date().toISOString(),
    };

    const res = await withTimeout(
      fetch('/api/settings', {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updated),
      }),
      15000,
      'সেটিংস সেভ হতে বেশি সময় লাগছে। আবার চেষ্টা করুন।'
    );
    await handleAdminApiResponse(res);
    const savedSettings: WebsiteSettings = await res.json();

    const { adminPassword: _pw, ...publicSafe } = savedSettings as WebsiteSettings & { adminPassword?: string };
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'settings', 'general'), sanitizeFirestoreData(publicSafe), { merge: true }));

    hasLoadedLiveSettingsRef.current = true;
    settingsRef.current = { ...currentSettings, ...savedSettings };
    setSettings((prev) => ({ ...prev, ...savedSettings }));
    scheduleSafeLocalCache('sundarban_settings_cache', savedSettings);

    return savedSettings;
  };

  // FAQ
  const addFaq = async (question: string, answer: string, category = 'General'): Promise<FAQItem> => {
    if (!adminToken) {
      throw new Error('প্রশ্নোত্তর যুক্ত করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch('/api/faq', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ question, answer, category }),
    });
    await handleAdminApiResponse(res);
    const created: FAQItem = await res.json();
    faqSeededRef.current = true;
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'faq', created.id), sanitizeFirestoreData(created), { merge: true }));
    setFaqList((prev) => [...prev.filter((f) => f.id !== created.id), created]);
    return created;
  };

  const updateFaq = async (id: string, faq: Partial<FAQItem>): Promise<FAQItem> => {
    if (!adminToken) {
      throw new Error('প্রশ্নোত্তর আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch(`/api/faq/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(faq),
    });
    await handleAdminApiResponse(res);
    const updated: FAQItem = await res.json();
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'faq', id), sanitizeFirestoreData(updated), { merge: true }));
    setFaqList((prev) => prev.map((f) => (f.id === id ? updated : f)));
    return updated;
  };

  const deleteFaq = async (id: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('প্রশ্নোত্তর মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(id).trim();
    const res = await fetch(`/api/faq/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    faqSeededRef.current = true;
    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'faq', cleanId)));
    setFaqList((prev) => prev.filter((f) => String(f.id).trim() !== cleanId));
    return true;
  };

  // Seller
  const registerSeller = async (seller: Partial<Seller>): Promise<Seller> => {
    const res = await fetch('/api/sellers/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seller),
    });
    if (!res.ok) throw new Error('Failed to register seller');
    const created: Seller = await res.json();
    setSellers((prev) => [...prev, created]);
    return created;
  };

  const updateSellerStatus = async (
    id: string,
    status: 'approved' | 'rejected' | 'suspended'
  ): Promise<Seller> => {
    if (!adminToken) {
      throw new Error('সেলার স্ট্যাটাস পরিবর্তন করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch(`/api/sellers/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    });
    await handleAdminApiResponse(res);
    const updated: Seller = await res.json();
    setSellers((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const deleteSeller = async (id: string): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('সেলার মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const cleanId = String(id).trim();
    const res = await fetch(`/api/sellers/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    try {
      await deleteDoc(doc(firestoreDb, 'sellers', cleanId));
    } catch {}
    setSellers((prev) => prev.filter((s) => String(s.id).trim() !== cleanId));
    return true;
  };

  // Lucky Scratch-Off Coupon (Separate Single-Winner Live Campaign)
  const claimLuckyCoupon = async (claimerName: string, claimerPhone = '') => {
    const res = await fetch('/api/lucky-coupon/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ claimerName: claimerName.trim(), claimerPhone: claimerPhone.trim() }),
    });
    const data = await res.json();
    if (data?.luckyCoupon !== undefined) {
      setLuckyCoupon(data.luckyCoupon);
    }
    if (res.ok && data?.won && data?.code && data?.claimToken && data?.luckyCoupon) {
      const claimRecord: MyLuckyClaim = {
        id: data.luckyCoupon.id,
        code: data.code,
        claimToken: data.claimToken,
        title: data.luckyCoupon.title,
        discountType: data.luckyCoupon.discountType,
        discountValue: data.luckyCoupon.discountValue,
        minOrder: data.luckyCoupon.minOrder || 0,
      };
      setMyLuckyClaim(claimRecord);
      try {
        localStorage.setItem('sundarban_my_lucky_claim', JSON.stringify(claimRecord));
      } catch {}
      return { won: true, code: data.code, luckyCoupon: data.luckyCoupon };
    }
    return {
      won: false,
      alreadyClaimed: Boolean(data?.alreadyClaimed),
      error: data?.error || 'দুঃখিত, কুপনটি পাওয়া যায়নি।',
      luckyCoupon: data?.luckyCoupon ?? null,
    };
  };

  const fetchAdminLuckyCoupon = async (): Promise<LuckyCoupon | null> => {
    if (!adminToken) return null;
    try {
      const res = await fetch(`/api/admin/lucky-coupon?_t=${Date.now()}`, {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      await handleAdminApiResponse(res);
      const data = await res.json();
      return data?.luckyCoupon || null;
    } catch {
      return null;
    }
  };

  const saveLuckyCouponConfig = async (
    config: Partial<LuckyCoupon> & { code: string; resetRound?: boolean }
  ): Promise<LuckyCoupon> => {
    if (!adminToken) {
      throw new Error('ভাগ্য কুপন সেভ করতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch('/api/admin/lucky-coupon', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(config),
    });
    await handleAdminApiResponse(res);
    const data = await res.json();
    const saved = data.luckyCoupon as LuckyCoupon;
    luckySeededRef.current = true;
    setLuckyCoupon(saved);
    return saved;
  };

  const deleteLuckyCoupon = async (): Promise<boolean> => {
    if (!adminToken) {
      throw new Error('ভাগ্য কুপন মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    }
    const res = await fetch('/api/admin/lucky-coupon', {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    luckySeededRef.current = true;
    setLuckyCoupon(null);
    return true;
  };

  // ==================== BANNER MANAGEMENT ACTIONS ====================
  const addOfferBanner = async (bannerData: Partial<OfferBanner>): Promise<OfferBanner> => {
    if (!adminToken) throw new Error('ব্যানার যোগ করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch('/api/offer-banners', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(bannerData),
    });
    await handleAdminApiResponse(res);
    const saved: OfferBanner = await res.json();
    offerBannersSeededRef.current = true;
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'offer_banners', saved.id), sanitizeFirestoreData(saved), { merge: true }));
    setOfferBanners((prev) =>
      [...prev.filter((b) => b.id !== saved.id), saved].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    );
    return saved;
  };

  const updateOfferBanner = async (id: string, bannerData: Partial<OfferBanner>): Promise<OfferBanner> => {
    if (!adminToken) throw new Error('ব্যানার আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch(`/api/offer-banners/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(bannerData),
    });
    await handleAdminApiResponse(res);
    const saved: OfferBanner = await res.json();
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'offer_banners', id), sanitizeFirestoreData(saved), { merge: true }));
    setOfferBanners((prev) =>
      prev.map((b) => (b.id === id ? saved : b)).sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    );
    return saved;
  };

  const deleteOfferBanner = async (id: string): Promise<boolean> => {
    if (!adminToken) throw new Error('ব্যানার মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    const cleanId = String(id).trim();
    const res = await fetch(`/api/offer-banners/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    offerBannersSeededRef.current = true;
    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'offer_banners', cleanId)));
    setOfferBanners((prev) => prev.filter((b) => String(b.id).trim() !== cleanId));
    return true;
  };

  // ==================== OFFER MANAGEMENT ACTIONS ====================
  const addOffer = async (offerData: Partial<Offer>): Promise<Offer> => {
    if (!adminToken) throw new Error('অফার যোগ করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch('/api/offers', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(offerData),
    });
    await handleAdminApiResponse(res);
    const saved: Offer = await res.json();
    offersSeededRef.current = true;
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'offers', saved.id), sanitizeFirestoreData(saved), { merge: true }));
    setOffers((prev) =>
      [...prev.filter((o) => o.id !== saved.id), saved].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    );
    return saved;
  };

  const updateOffer = async (id: string, offerData: Partial<Offer>): Promise<Offer> => {
    if (!adminToken) throw new Error('অফার আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch(`/api/offers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(offerData),
    });
    await handleAdminApiResponse(res);
    const saved: Offer = await res.json();
    await reinforceFirestoreWrite(setDoc(doc(firestoreDb, 'offers', id), sanitizeFirestoreData(saved), { merge: true }));
    setOffers((prev) =>
      prev.map((o) => (o.id === id ? saved : o)).sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    );
    return saved;
  };

  const deleteOffer = async (id: string): Promise<boolean> => {
    if (!adminToken) throw new Error('অফার মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    const cleanId = String(id).trim();
    const res = await fetch(`/api/offers/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    offersSeededRef.current = true;
    await reinforceFirestoreWrite(deleteDoc(doc(firestoreDb, 'offers', cleanId)));
    setOffers((prev) => prev.filter((o) => String(o.id).trim() !== cleanId));
    return true;
  };

  // ==================== DYNAMIC SERVICES ACTIONS ====================
  const addService = async (serviceData: Partial<ServiceItem>): Promise<ServiceItem> => {
    if (!adminToken) throw new Error('সার্ভিস যোগ করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch('/api/services', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(serviceData),
    });
    await handleAdminApiResponse(res);
    const saved: ServiceItem = await res.json();
    setServices((prev) =>
      [...prev.filter((s) => s.id !== saved.id), saved].sort(
        (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)
      )
    );
    return saved;
  };

  const updateService = async (id: string, serviceData: Partial<ServiceItem>): Promise<ServiceItem> => {
    if (!adminToken) throw new Error('সার্ভিস আপডেট করতে অ্যাডমিন লগইন প্রয়োজন।');
    const res = await fetch(`/api/services/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(serviceData),
    });
    await handleAdminApiResponse(res);
    const saved: ServiceItem = await res.json();
    setServices((prev) =>
      prev
        .map((s) => (s.id === id ? saved : s))
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    );
    return saved;
  };

  const deleteService = async (id: string): Promise<boolean> => {
    if (!adminToken) throw new Error('সার্ভিস মুছতে অ্যাডমিন লগইন প্রয়োজন।');
    const cleanId = String(id).trim();
    const res = await fetch(`/api/services/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleAdminApiResponse(res);
    setServices((prev) => prev.filter((s) => String(s.id).trim() !== cleanId));
    return true;
  };

  // ==================== NOTIFICATION CENTER ACTIONS ====================
  const markNotificationRead = async (id: string) => {
    if (!adminToken) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const markAllNotificationsRead = async () => {
    if (!adminToken) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch('/api/notifications/read-all', {
      method: 'PUT',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const deleteNotification = async (id: string) => {
    if (!adminToken) return;
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await fetch(`/api/notifications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const clearNotifications = async () => {
    if (!adminToken) return;
    setNotifications([]);
    await fetch('/api/notifications', {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const markOrderViewed = async (orderId: string) => {
    if (!adminToken) return;
    const displayId = orderId.startsWith('#') ? orderId : `#${orderId}`;
    const docId = orderId.replace(/^#/, '');
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId || o.id === displayId || o.id === docId ? { ...o, viewedByAdmin: true } : o
      )
    );
    setNotifications((prev) =>
      prev.map((n) =>
        n.orderId && (n.orderId === orderId || n.orderId === displayId || n.orderId.replace(/^#/, '') === docId)
          ? { ...n, read: true }
          : n
      )
    );
    await fetch(`/api/orders/${encodeURIComponent(displayId)}/view`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // Cart helpers (memoized with useCallback; tracks optional selectedSize & selectedColor per line item)
  const addToCart = useCallback((product: Product, quantity = 1, selectedSize?: string, selectedColor?: string) => {
    const normSize = selectedSize?.trim() || undefined;
    const normColor = selectedColor?.trim() || undefined;
    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.product.id === product.id &&
          (item.selectedSize || undefined) === normSize &&
          (item.selectedColor || undefined) === normColor
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id &&
          (item.selectedSize || undefined) === normSize &&
          (item.selectedColor || undefined) === normColor
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity, ...(normSize ? { selectedSize: normSize } : {}), ...(normColor ? { selectedColor: normColor } : {}) }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string, selectedSize?: string, selectedColor?: string) => {
    const matchVariant = selectedSize !== undefined || selectedColor !== undefined;
    setCart((prev) =>
      prev.filter((item) => {
        if (item.product.id !== productId) return true;
        if (!matchVariant) return false;
        return (
          (item.selectedSize || undefined) !== (selectedSize?.trim() || undefined) ||
          (item.selectedColor || undefined) !== (selectedColor?.trim() || undefined)
        );
      })
    );
  }, []);

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number, selectedSize?: string, selectedColor?: string) => {
      if (quantity <= 0) {
        removeFromCart(productId, selectedSize, selectedColor);
        return;
      }
      const matchVariant = selectedSize !== undefined || selectedColor !== undefined;
      setCart((prev) =>
        prev.map((item) => {
          if (item.product.id !== productId) return item;
          if (
            matchVariant &&
            ((item.selectedSize || undefined) !== (selectedSize?.trim() || undefined) ||
              (item.selectedColor || undefined) !== (selectedColor?.trim() || undefined))
          ) {
            return item;
          }
          return { ...item, quantity };
        })
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => setCart([]), []);

  // Wishlist helpers (memoized & live-synced against real-time products)
  const wishlistProducts = useMemo(
    () =>
      wishlistIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [wishlistIds, products]
  );

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  }, []);

  const isInWishlist = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const clearWishlist = useCallback(() => setWishlistIds([]), []);

  // One-click Reorder from an existing order
  const reorderFromOrder = (order: Order): { addedCount: number; skippedOutOfStock: string[] } => {
    let addedCount = 0;
    const skippedOutOfStock: string[] = [];

    for (const item of order.items || []) {
      const liveProd = products.find((p) => p.id === item.productId);
      if (!liveProd || liveProd.stockQuantity <= 0 || liveProd.isAvailable === false) {
        skippedOutOfStock.push(item.productNameBn);
        continue;
      }
      const qty = Math.min(Math.max(1, item.quantity || 1), liveProd.stockQuantity);
      addToCart(liveProd, qty);
      addedCount += 1;
    }

    return { addedCount, skippedOutOfStock };
  };

  const cartTotal = useMemo(
    () => cart.reduce((total, item) => total + item.product.salePrice * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((count, item) => count + item.quantity, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        orders,
        messages,
        faqList,
        settings,
        sellers,
        offerBanners,
        offers,
        services,
        notifications,
        customerUser,
        phoneCustomer,
        activeCustomerProfile,
        isCustomerLoggedIn,
        customerAuthLoading,
        loginModalOpen,
        openLoginModal,
        closeLoginModal,
        signInCustomerWithGoogle,
        signInCustomerWithPhone,
        getCustomerAuthToken,
        signOutCustomer,
        unreadNotificationCount,
        connectionStatus,
        cart,
        reviews,
        loginHistory,
        wishlistIds,
        wishlistProducts,
        recentOrderIds,
        luckyCoupon,
        myLuckyClaim,
        productCosts,
        orderCosts,
        isLoading,
        isSyncing,
        isAdmin: Boolean(adminToken),
        searchQuery,
        selectedCategory,
        latestOrderAlert,
        productSyncNotification,
        clearOrderAlert,
        clearProductSyncNotification,
        setSearchQuery,
        setSelectedCategory,
        refreshData,
        fetchAdminFinanceData,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        deleteCategory,
        addOfferBanner,
        updateOfferBanner,
        deleteOfferBanner,
        addOffer,
        updateOffer,
        deleteOffer,
        addService,
        updateService,
        deleteService,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        clearNotifications,
        markOrderViewed,
        submitOrder,
        updateOrderStatus,
        verifyOrderPayment,
        deleteOrder,
        clearCompletedOrders,
        sendMessage,
        deleteMessage,
        clearAllMessages,
        updateSettings,
        addFaq,
        updateFaq,
        deleteFaq,
        registerSeller,
        updateSellerStatus,
        deleteSeller,
        claimLuckyCoupon,
        fetchAdminLuckyCoupon,
        saveLuckyCouponConfig,
        deleteLuckyCoupon,
        loginAdmin,
        logoutAdmin,
        updateAdminPassword,
        addReview,
        deleteReview,
        getProductReviews,
        getProductRating,
        fetchLoginHistory,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleWishlist,
        isInWishlist,
        clearWishlist,
        reorderFromOrder,
        cartTotal,
        cartCount,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
