import React, { Component, ReactNode, useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { FlashSaleBanner } from './components/common/FlashSaleBanner';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { OfferBannerSlider } from './components/OfferBannerSlider';
import { ProductCard } from './components/ProductCard';
import { ServicesSection } from './components/ServicesSection';
import { ReviewsShowcaseSection } from './components/ReviewsShowcaseSection';
import { FacebookPageCard } from './components/FacebookPageCard';
import { BrandLogo } from './components/common/BrandLogo';
import { LiveSyncNotificationToast } from './components/common/LiveSyncNotificationToast';
import { CustomerLoginModal } from './components/common/CustomerLoginModal';
import { ShareModal } from './components/ShareModal';
import { AiShoppingAssistant } from './components/AiShoppingAssistant';
import { FestivalGreetingWidget } from './components/FestivalGreetingWidget';
import { FestivalStickerArt } from './components/common/FestivalStickers';
import { ShortcutDownloadButton } from './components/common/ShortcutDownloadButton';
import { QuickShareStrip } from './components/common/QrShareCard';
import { ComboBazaarSection } from './components/ComboBazaarSection';
import { buildWhatsAppChatUrl } from './utils/phoneUtils';
import { useActiveStoreTheme } from './utils/storeTheme';
import { resolveHomeSections } from './utils/homeLayout';
import { Product, Order, HomeSectionKey } from './types';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
    throw lastError;
  });
}

class ModalErrorBoundary extends Component<
  { children: ReactNode; onRecover?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onRecover?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err: unknown) {
    console.warn('Recoverable modal load issue:', err);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed bottom-4 right-4 z-50 bg-white border border-amber-300 shadow-xl rounded-2xl p-3.5 max-w-xs flex items-center gap-3 text-xs">
          <span className="text-gray-800 font-semibold">
            অংশটি লোড হতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।
          </span>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRecover?.();
            }}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg shrink-0 cursor-pointer"
          >
            আবার খুলুন
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-load secondary modals & drawers with automatic retry on transient network drops
const WelcomeNoticeModal = lazyWithRetry(() =>
  import('./components/WelcomeNoticeModal').then((m) => ({ default: m.WelcomeNoticeModal }))
);
const ProductDetailsModal = lazyWithRetry(() =>
  import('./components/ProductDetailsModal').then((m) => ({ default: m.ProductDetailsModal }))
);
const CartDrawer = lazyWithRetry(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const DirectOrderModal = lazyWithRetry(() =>
  import('./components/DirectOrderModal').then((m) => ({ default: m.DirectOrderModal }))
);
const OrderSuccessModal = lazyWithRetry(() =>
  import('./components/OrderSuccessModal').then((m) => ({ default: m.OrderSuccessModal }))
);
const OrderTrackingModal = lazyWithRetry(() =>
  import('./components/OrderTrackingModal').then((m) => ({ default: m.OrderTrackingModal }))
);
const DirectLiveChatModal = lazyWithRetry(() =>
  import('./components/DirectLiveChatModal').then((m) => ({ default: m.DirectLiveChatModal }))
);
const InvoicePrintModal = lazyWithRetry(() =>
  import('./components/InvoicePrintModal').then((m) => ({ default: m.InvoicePrintModal }))
);
const WishlistDrawer = lazyWithRetry(() =>
  import('./components/WishlistDrawer').then((m) => ({ default: m.WishlistDrawer }))
);
const LuckyScratchCouponModal = lazyWithRetry(() =>
  import('./components/LuckyScratchCouponModal').then((m) => ({ default: m.LuckyScratchCouponModal }))
);
const SellerPortalModal = lazyWithRetry(() =>
  import('./components/seller/SellerPortalModal').then((m) => ({ default: m.SellerPortalModal }))
);
const SuperAdminDashboard = lazyWithRetry(() =>
  import('./components/admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard }))
);
const RiderPortal = lazyWithRetry(() =>
  import('./components/rider/RiderPortal').then((m) => ({ default: m.RiderPortal }))
);
const LegalModal = lazyWithRetry(() =>
  import('./components/LegalModals').then((m) => ({ default: m.LegalModal }))
);
const OfferShowcasePage = lazyWithRetry(() =>
  import('./components/OfferShowcasePage').then((m) => ({ default: m.OfferShowcasePage }))
);
const CustomerOrdersModal = lazyWithRetry(() =>
  import('./components/CustomerOrdersModal').then((m) => ({ default: m.CustomerOrdersModal }))
);
import {
  Truck,
  ShieldCheck,
  CreditCard,
  Phone,
  PlusCircle,
  Sparkles,
  Share2,
  Gift,
  Trophy,
  WifiOff,
  RefreshCw,
  ShoppingBag,
  Fish,
  Drumstick,
  Leaf,
  Wheat,
  Cake,
  BookOpen,
  Shirt,
  Droplets,
  Flame,
  LayoutGrid,
  ChevronRight,
  Tag,
  MessageCircle,
  Clock,
} from 'lucide-react';

function getCategoryTileMeta(name: string) {
  const s = name.toLowerCase();
  if (/মুরগি|মাংস|beef|mutton|chicken|meat|ব্রয়লার/.test(s)) {
    return { Icon: Drumstick, bg: 'bg-rose-50 text-rose-700 border-rose-200/80' };
  }
  if (/মাছ|fish|চিংড়ি|ইলিশ/.test(s)) {
    return { Icon: Fish, bg: 'bg-sky-50 text-sky-700 border-sky-200/80' };
  }
  if (/সবজি|শাক|veg|ফল|fruit/.test(s)) {
    return { Icon: Leaf, bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80' };
  }
  if (/চাল|ডাল|rice|grocery|গ্রোসারি|বাজার/.test(s)) {
    return { Icon: Wheat, bg: 'bg-amber-50 text-amber-800 border-amber-200/80' };
  }
  if (/মধু|তেল|honey|oil|ঘি/.test(s)) {
    return { Icon: Droplets, bg: 'bg-yellow-50 text-yellow-700 border-yellow-200/80' };
  }
  if (/বেকারি|কেক|ফাস্টফুড|bakery|cake|food|snacks|নাস্তা/.test(s)) {
    return { Icon: Cake, bg: 'bg-orange-50 text-orange-700 border-orange-200/80' };
  }
  if (/বই|book|শিক্ষা/.test(s)) {
    return { Icon: BookOpen, bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80' };
  }
  if (/পোশাক|কাপড়|fashion|cloth|শাড়ি|পাঞ্জাবি/.test(s)) {
    return { Icon: Shirt, bg: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80' };
  }
  return { Icon: ShoppingBag, bg: 'bg-teal-50 text-teal-700 border-teal-200/80' };
}

// Popular search keywords that make the shopping experience fast and digital
const DIGITAL_SEARCH_TAGS = [
  'দেশি মুরগি',
  'ব্রয়লার',
  'তাজা মাছ',
  'সুন্দরবনের মধু',
  'গরুর মাংস',
  'খাসির মাংস',
  'শাকসবজি',
  'চাল ও ডাল',
  'সরিষার তেল',
  'পোশাক',
];

function MarketplaceMain() {
  const {
    products,
    categories,
    services,
    offers,
    offerBanners,
    faqList,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    settings,
    isLoading,
    isAdmin,
    customerUser,
    isCustomerLoggedIn,
    openLoginModal,
    luckyCoupon,
    myLuckyClaim,
    cartCount,
    connectionStatus,
    refreshData,
  } = useStore();
  const { t, lang } = useLanguage();
  const storeTheme = useActiveStoreTheme();

  // Modal States
  const [welcomeNoticeOpen, setWelcomeNoticeOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);
  const [myOrdersOpen, setMyOrdersOpen] = useState(false);
  const [luckyCouponOpen, setLuckyCouponOpen] = useState(false);
  const [offerPageOpen, setOfferPageOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<Product | null>(null);
  const [directOrderOpen, setDirectOrderOpen] = useState(false);
  const [directProduct, setDirectProduct] = useState<Product | null>(null);
  const [directOrderInitialQuantity, setDirectOrderInitialQuantity] = useState(1);
  const [directOrderInitialSize, setDirectOrderInitialSize] = useState<string | undefined>(undefined);
  const [directOrderInitialColor, setDirectOrderInitialColor] = useState<string | undefined>(undefined);
  const [orderSuccessOpen, setOrderSuccessOpen] = useState(false);
  const [latestOrder, setLatestOrder] = useState<Order | null>(null);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackInitialId, setTrackInitialId] = useState('');
  const [trackInitialPhone, setTrackInitialPhone] = useState('');
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const isStandaloneAdminApp = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname === '/admin' ||
      window.location.pathname.startsWith('/admin/')
    );
  }, []);

  const isStandaloneRiderApp = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname === '/rider' ||
      window.location.pathname.startsWith('/rider/')
    );
  }, []);

  const isStandaloneGreetingPage = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname;
    return (
      p === '/greeting' ||
      p.startsWith('/greeting/') ||
      p === '/wish' ||
      p.startsWith('/wish/')
    );
  }, []);

  const [adminOpen, setAdminOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      window.location.pathname === '/admin' ||
      window.location.pathname.startsWith('/admin/') ||
      params.get('admin') === 'true' ||
      window.location.hash === '#admin'
    );
  });
  const [sellerOpen, setSellerOpen] = useState(false);
  const [sellerInitialTab, setSellerInitialTab] = useState<'register' | 'message'>('register');
  const [shareOpen, setShareOpen] = useState(false);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);
  const [printInvoiceOrder, setPrintInvoiceOrder] = useState<Order | null>(null);
  const [legalModalData, setLegalModalData] = useState<{ title: string; content: string } | null>(
    null
  );

  // Requirement: First-time visitor Welcome popup (Clause 2)
  useEffect(() => {
    const hasSeenNotice = localStorage.getItem('sundarban_has_seen_welcome_notice');
    if (!hasSeenNotice && settings.welcomeNoticeEnabled) {
      setWelcomeNoticeOpen(true);
    }
  }, [settings.welcomeNoticeEnabled]);

  // Search/Category/Offers URL params (?q=, ?category=, ?offers=1) & SW notification deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === 'true' || window.location.hash === '#admin' || isStandaloneAdminApp) {
      setAdminOpen(true);
    }
    const qParam = params.get('q');
    if (qParam) {
      setSearchQuery(qParam);
    }
    const catParam = params.get('category');
    if (catParam) {
      setSelectedCategory(catParam);
    }
    if (params.get('offers') === '1' || params.get('offers') === 'true') {
      setOfferPageOpen(true);
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event?.data?.type === 'OPEN_ADMIN_ORDERS') {
        setAdminOpen(true);
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [setSearchQuery, setSelectedCategory, isStandaloneAdminApp]);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.status !== 'draft' && !p.isHidden),
    [products]
  );

  // Runtime SEO: Sync title, description, keywords, Search Console verification, canonical & live Schema.org JSON-LD
  useEffect(() => {
    try {
      const seo = settings.seoSettings || {};
      const baseTitle =
        String(seo.title || '').trim() ||
        'SUNDARBAN BD | Sundarban BD Online Marketplace | সুন্দরবন বিডি';
      const activeTitle = selectedProductForDetails
        ? `${selectedProductForDetails.nameBn} – ${settings.brandName || 'SUNDARBAN BD'}`
        : selectedCategory !== 'all'
        ? `${selectedCategory} | ${settings.brandName || 'SUNDARBAN BD'} – সুন্দরবন বিডি`
        : baseTitle;
      const activeDesc =
        String(seo.description || '').trim() ||
        'সুন্দরবন বিডি (SUNDARBAN BD) – Sundarban BD Online Marketplace। পাইকগাছা ও খুলনায় দেশি মুরগি, তাজা মাছ, খাঁটি মধু, বেকারি ও গ্রোসারি অর্ডার করুন।';
      const activeKeywords =
        String(seo.keywords || '').trim() ||
        'SUNDARBAN BD, Sundarban BD Online Marketplace, সুন্দরবন বিডি, সুন্দরবন বিডি পাইকগাছা, পাইকগাছা অনলাইন শপিং, খুলনা অনলাইন মার্কেট';
      const isIndexable = seo.indexable !== false;

      document.title = activeTitle;

      const setMetaTag = (attrName: 'name' | 'property', attrVal: string, content: string) => {
        let el = document.querySelector(`meta[${attrName}="${attrVal}"]`) as HTMLMetaElement | null;
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute(attrName, attrVal);
          document.head.appendChild(el);
        }
        el.setAttribute('content', content);
      };

      setMetaTag('name', 'description', activeDesc);
      setMetaTag('name', 'keywords', activeKeywords);
      setMetaTag(
        'name',
        'robots',
        isIndexable
          ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
          : 'noindex, nofollow'
      );
      setMetaTag('property', 'og:title', activeTitle);
      setMetaTag('property', 'og:description', activeDesc);
      setMetaTag('name', 'twitter:title', activeTitle);
      setMetaTag('name', 'twitter:description', activeDesc);

      const rawVerif = String(seo.googleVerificationCode || '').trim();
      const tokenMatch = rawVerif.match(/content\s*=\s*["']([^"']+)["']/i);
      const verifToken = tokenMatch?.[1]?.trim() || rawVerif.replace(/[<>"']/g, '').trim();
      const existingVerifEl = document.querySelector('meta[name="google-site-verification"]');
      if (verifToken) {
        setMetaTag('name', 'google-site-verification', verifToken);
      } else if (existingVerifEl) {
        existingVerifEl.remove();
      }

      const rawDomain = String(settings.customDomainUrl || '').trim().replace(/\/+$/, '');
      const configuredDomain = rawDomain
        ? /^https?:\/\//i.test(rawDomain)
          ? rawDomain
          : `https://${rawDomain}`
        : '';
      let isRootDomainOnly = false;
      if (configuredDomain && /^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(configuredDomain)) {
        try {
          isRootDomainOnly = new URL(configuredDomain).pathname === '/';
        } catch {
          isRootDomainOnly = false;
        }
      }
      const canonicalBase = isRootDomainOnly ? configuredDomain : window.location.origin;
      const canonicalUrl = `${canonicalBase}${window.location.pathname}`;
      const canonicalLink = document.querySelector('link[rel="canonical"]');
      if (canonicalLink) canonicalLink.setAttribute('href', canonicalUrl);
      const ogUrlMeta = document.querySelector('meta[property="og:url"]');
      if (ogUrlMeta) ogUrlMeta.setAttribute('content', canonicalUrl);

      const rawSettingLogo = String(settings.logoUrl || '/logo.png').trim();
      const logoRaw = rawSettingLogo === '/logo.png' ? '/logo.png?v=20261227' : rawSettingLogo;
      const absoluteLogo = /^https?:\/\//i.test(logoRaw)
        ? logoRaw
        : `${canonicalBase}${logoRaw.startsWith('/') ? '' : '/'}${logoRaw}`;
      setMetaTag('property', 'og:image', absoluteLogo);
      setMetaTag('name', 'twitter:image', absoluteLogo);
      setMetaTag(
        'name',
        'application-name',
        isStandaloneAdminApp ? `${settings.brandName || 'SUNDARBAN BD'} Admin` : settings.brandName || 'SUNDARBAN BD'
      );
      setMetaTag(
        'name',
        'apple-mobile-web-app-title',
        isStandaloneAdminApp ? 'SBD Admin' : settings.brandName || 'SUNDARBAN BD'
      );

      const faviconLink = document.querySelector('link[rel="icon"]');
      if (faviconLink && logoRaw) {
        faviconLink.setAttribute('href', logoRaw);
      }

      const liveProductsSchema = visibleProducts
        .slice(0, 20)
        .map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: `${p.nameBn}${p.nameEn ? ` (${p.nameEn})` : ''}`,
            description: (p.description || `${p.nameBn} — সুন্দরবন বিডি পাইকগাছা থেকে অর্ডার করুন`).slice(0, 250),
            category: p.category || 'Grocery',
            ...(p.images?.[0] && /^https?:|^\/images\/|^\/assets\//i.test(p.images[0])
              ? {
                  image: /^https?:\/\//i.test(p.images[0])
                    ? p.images[0]
                    : `${canonicalBase}${p.images[0]}`,
                }
              : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'BDT',
              price: p.salePrice || p.regularPrice || 0,
              availability:
                p.stockQuantity > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              url: `${canonicalBase}/?product=${encodeURIComponent(p.id)}`,
            },
          },
        }));

      const faqSchema =
        faqList.length > 0
          ? {
              '@type': 'FAQPage',
              mainEntity: faqList.slice(0, 10).map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: f.answer,
                },
              })),
            }
          : null;

      const jsonLdPayload: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ItemList',
            name: 'SUNDARBAN BD – Sundarban BD Online Marketplace (সুন্দরবন বিডি)',
            itemListElement: liveProductsSchema,
          },
          ...(faqSchema ? [faqSchema] : []),
        ],
      };

      let scriptEl = document.getElementById('dynamic-seo-jsonld') as HTMLScriptElement | null;
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = 'dynamic-seo-jsonld';
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(jsonLdPayload);
    } catch {}
  }, [visibleProducts, faqList, settings, selectedCategory, selectedProductForDetails]);

  // Open product details if URL has ?product=... or hash #product-...
  useEffect(() => {
    const handleCheckProductLink = () => {
      const params = new URLSearchParams(window.location.search);
      const queryProdId = params.get('product');
      const hash = window.location.hash;
      const prodId = queryProdId || (hash.startsWith('#product-') ? hash.replace('#product-', '') : '');
      if (prodId) {
        const target = visibleProducts.find((p) => p.id === prodId);
        if (target) {
          setSelectedProductForDetails(target);
        }
      }
    };

    handleCheckProductLink();
    window.addEventListener('hashchange', handleCheckProductLink);
    return () => window.removeEventListener('hashchange', handleCheckProductLink);
  }, [visibleProducts]);

  const handleDismissWelcomeNotice = () => {
    localStorage.setItem('sundarban_has_seen_welcome_notice', 'true');
    setWelcomeNoticeOpen(false);
  };

  // Direct single-product order with quantity + variant support (login-gated when enabled)
  const handleDirectOrder = (
    product: Product,
    quantity = 1,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    const openOrder = () => {
      setDirectProduct(product);
      setDirectOrderInitialQuantity(quantity);
      setDirectOrderInitialSize(selectedSize);
      setDirectOrderInitialColor(selectedColor);
      setDirectOrderOpen(true);
    };
    if (settings.requireCustomerLogin !== false && !isCustomerLoggedIn && !isAdmin) {
      openLoginModal(openOrder);
      return;
    }
    openOrder();
  };

  // Cart checkout (login-gated when enabled)
  const handleProceedFromCart = () => {
    const openCartCheckout = () => {
      setDirectProduct(null);
      setDirectOrderInitialQuantity(1);
      setDirectOrderInitialSize(undefined);
      setDirectOrderInitialColor(undefined);
      setDirectOrderOpen(true);
    };
    if (settings.requireCustomerLogin !== false && !isCustomerLoggedIn && !isAdmin) {
      openLoginModal(openCartCheckout);
      return;
    }
    openCartCheckout();
  };

  // Order submission success
  const handleOrderSubmitted = (order: Order) => {
    setLatestOrder(order);
    setOrderSuccessOpen(true);
  };

  // Track order trigger
  const handleTriggerTracking = (orderId?: string, phone?: string) => {
    setTrackInitialId(orderId || '');
    setTrackInitialPhone(phone || '');
    setTrackingOpen(true);
  };

  // Share trigger
  const handleTriggerShare = (prod?: Product) => {
    setShareProduct(prod || null);
    setShareOpen(true);
  };

  // Filter visible products by category and search (memoized O(N) pass)
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      const matchCategory =
        selectedCategory === 'all' || p.category === selectedCategory;
      const matchSearch =
        !q ||
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [visibleProducts, selectedCategory, searchQuery]);

  // Searchable active services shown when visitor searches for services or keywords
  const matchingServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || settings.servicesSection?.enabled === false) return [];
    const showAllTrigger = q === 'সার্ভিস' || q === 'service' || q === 'services';
    return (services || [])
      .filter((s) => s && s.active !== false && String(s.title || '').trim())
      .filter((s) => {
        if (showAllTrigger) return true;
        return (
          String(s.title || '').toLowerCase().includes(q) ||
          String(s.description || '').toLowerCase().includes(q) ||
          String(s.priceNote || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
  }, [services, searchQuery, settings.servicesSection?.enabled]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of visibleProducts) {
      if (p.category) {
        map[p.category] = (map[p.category] || 0) + 1;
      }
    }
    return map;
  }, [visibleProducts]);

  // Curated Flash Deals / Discounted Picks for Daraz-style top strip
  const discountedDeals = useMemo(
    () =>
      visibleProducts
        .filter((p) => p.regularPrice > p.salePrice && p.stockQuantity > 0)
        .sort(
          (a, b) =>
            ((b.regularPrice - b.salePrice) / (b.regularPrice || 1)) -
            ((a.regularPrice - a.salePrice) / (a.regularPrice || 1))
        )
        .slice(0, 6),
    [visibleProducts]
  );

  const hasActiveOfferBanners = useMemo(
    () =>
      settings.offerBannerEnabled !== false &&
      (offerBanners || []).some((b) => b.active && b.imageUrl && b.imageUrl.trim() !== ''),
    [settings.offerBannerEnabled, offerBanners]
  );

  const homeSections = useMemo(
    () => resolveHomeSections(settings.homeLayout),
    [settings.homeLayout]
  );

  // Dedicated Separate Admin App Mode (/admin) — zero storefront underneath, live sync 100% active
  if (isStandaloneAdminApp) {
    return (
      <div className="min-h-screen bg-emerald-950 font-sans text-gray-900">
        <LiveSyncNotificationToast
          onOpenAdminOrders={() => setAdminOpen(true)}
        />
        <ModalErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center bg-emerald-950 text-white text-sm font-bold">
                SUNDARBAN BD Admin লোড হচ্ছে...
              </div>
            }
          >
            <SuperAdminDashboard
              isOpen={true}
              standaloneMode={true}
              onClose={() => {
                window.location.href = '/';
              }}
              onPrintInvoice={(order) => setPrintInvoiceOrder(order)}
            />
            {Boolean(printInvoiceOrder) && (
              <InvoicePrintModal
                order={printInvoiceOrder}
                onClose={() => setPrintInvoiceOrder(null)}
              />
            )}
          </Suspense>
        </ModalErrorBoundary>
      </div>
    );
  }

  // Dedicated Standalone Rider Delivery Panel (/rider) — isolated role, zero storefront underneath
  if (isStandaloneRiderApp) {
    return (
      <div className="min-h-screen bg-slate-950 font-sans text-gray-900">
        <ModalErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white text-sm font-bold">
                SBD Rider লোড হচ্ছে...
              </div>
            }
          >
            <RiderPortal />
          </Suspense>
        </ModalErrorBoundary>
      </div>
    );
  }

  // Standalone Full-Screen Festival Greeting Page (/greeting or /wish) — shareable directly without browsing the store
  if (isStandaloneGreetingPage) {
    return (
      <div className="min-h-[100dvh] w-full font-sans">
        <FestivalGreetingWidget standaloneMode={true} />
      </div>
    );
  }

  return (
    <div className={`min-h-screen w-full overflow-x-clip ${storeTheme.config.pageTint} transition-colors duration-300 flex flex-col font-sans text-gray-900 selection:bg-amber-200`}>
      {/* 1. Header Navigation */}
      <Header
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenTracking={() => handleTriggerTracking()}
        onOpenChat={() => setLiveChatOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenSeller={() => {
          setSellerInitialTab('register');
          setSellerOpen(true);
        }}
        onOpenNotice={() => setWelcomeNoticeOpen(true)}
        onOpenShare={() => handleTriggerShare()}
        onOpenWishlist={() => setWishlistDrawerOpen(true)}
        onOpenLuckyCoupon={() => setLuckyCouponOpen(true)}
        onOpenMyOrders={() => setMyOrdersOpen(true)}
        onOpenOfferPage={() => {
          setSelectedOfferId(null);
          setOfferPageOpen(true);
        }}
      />

      {/* Live Connection Reconnect / Offline Alert */}
      {connectionStatus !== 'live' && (
        <div
          className={`px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-2 ${
            connectionStatus === 'offline'
              ? 'bg-rose-600 text-white'
              : 'bg-amber-100 text-amber-950 border-b border-amber-200'
          }`}
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            {connectionStatus === 'offline'
              ? 'ইন্টারনেট সংযোগ বিচ্ছিন্ন! সংযোগ ফিরে এলে স্বয়ংক্রিয়ভাবে লাইভ আপডেট চালু হবে।'
              : 'সার্ভারের সাথে লাইভ সংযোগ পুনঃস্থাপন হচ্ছে...'}
          </span>
          <button
            type="button"
            onClick={() => refreshData()}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/15 hover:bg-black/25 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      )}

      {/* 1.1 Dynamic Flash Sale Countdown Banner */}
      <FlashSaleBanner
        onExploreOffers={() => {
          if (offers.some((o) => o.active)) {
            setSelectedOfferId(null);
            setOfferPageOpen(true);
          } else {
            document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      <div className="flex-1 w-full mx-auto pb-20 sm:pb-12">
        {(() => {
          const sectionNodes: Record<HomeSectionKey, ReactNode> = {
            festivalRibbon: (
              <ModalErrorBoundary>
                <FestivalGreetingWidget />
              </ModalErrorBoundary>
            ),
            mainBanner: (
              <section className="px-3 sm:px-6 pt-3 space-y-2.5">
                {hasActiveOfferBanners ? (
                  <OfferBannerSlider
                    embedded={true}
                    onOpenOfferPage={(id) => {
                      setSelectedOfferId(id || null);
                      setOfferPageOpen(true);
                    }}
                    onViewProduct={(prod) => setSelectedProductForDetails(prod)}
                  />
                ) : (
                  <HeroBanner
                    embedded={true}
                    onOpenAdmin={() => setAdminOpen(true)}
                    onOpenChat={() => setLiveChatOpen(true)}
                    onOpenShare={() => handleTriggerShare()}
                    onOpenOfferPage={() => {
                      setSelectedOfferId(null);
                      setOfferPageOpen(true);
                    }}
                  />
                )}
                <ShortcutDownloadButton variant="card" />
                <QuickShareStrip onOpenShare={() => handleTriggerShare()} />
              </section>
            ),
            quickServices: (
              <section className="px-3 sm:px-6 mt-3">
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-2 sm:p-2.5 grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-gray-50/80 text-center sm:text-left">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${storeTheme.config.softBg} ${storeTheme.config.accentText}`}>
                      <Truck className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('দ্রুত ডেলিভারি', 'Fast Delivery')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">৳২০ / ৳৫০</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-gray-50/80 text-center sm:text-left">
                    <span className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('ক্যাশ অন ডেলিভারি', 'COD Available')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">{t('হাতে পেয়ে দিন', 'Pay on hand')}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOfferId(null);
                      setOfferPageOpen(true);
                    }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-rose-50/70 hover:bg-rose-100/70 transition-colors cursor-pointer text-center sm:text-left"
                  >
                    <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('বিশেষ অফার', 'Special Offers')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-rose-700 font-semibold truncate">
                        {offers.filter((o) => o.active).length > 0
                          ? t(`${offers.filter((o) => o.active).length} টি চালু`, `${offers.filter((o) => o.active).length} Live`)
                          : t('দেখুন', 'Explore')}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTriggerTracking()}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/70 transition-colors cursor-pointer text-center sm:text-left"
                  >
                    <span className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('অর্ডার ট্র্যাক', 'Track Order')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">{t('অবস্থান দেখুন', 'Check status')}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLiveChatOpen(true)}
                    className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-emerald-50/70 hover:bg-emerald-100/70 transition-colors cursor-pointer text-center sm:text-left"
                  >
                    <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('লাইভ চ্যাট', 'Live Chat')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">{t('সাপোর্ট নিন', 'Instant help')}</p>
                    </div>
                  </button>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2 rounded-lg bg-orange-50/70 text-center sm:text-left">
                    <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {t('ফাস্টফুড সময়', 'Fast Food')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">৯:৩০ – ৬:৩০</p>
                    </div>
                  </div>
                </div>
              </section>
            ),
            luckyCoupon:
              luckyCoupon && luckyCoupon.active ? (
                <section className="px-3 sm:px-6 my-3">
                  <div className={`bg-gradient-to-r ${storeTheme.config.gradient} text-white rounded-xl p-3.5 sm:p-4 shadow-sm border border-amber-300/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400 text-gray-950 flex items-center justify-center shrink-0 shadow-sm">
                        {luckyCoupon.isClaimed ? (
                          <Trophy className="w-5 h-5" />
                        ) : (
                          <Gift className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-black text-amber-200">
                            {luckyCoupon.title}
                          </h3>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/20 text-white">
                            {luckyCoupon.isClaimed ? 'বিজয়ী নির্ধারিত ✓' : '১ জন পাবেন'}
                          </span>
                        </div>
                        <p className="text-xs text-white/90 font-medium mt-0.5">
                          {myLuckyClaim && myLuckyClaim.id === luckyCoupon.id
                            ? `🎉 অভিনন্দন! আপনি কোড (${myLuckyClaim.code}) জিতেছেন — চেকআউটে ব্যবহার করুন!`
                            : luckyCoupon.isClaimed
                            ? `🏆 এই রাউন্ডের একমাত্র বিজয়ী: ${luckyCoupon.claimedByName || 'সম্মানিত ক্রেতা'}! পরবর্তী রাউন্ডের জন্য অপেক্ষা করুন।`
                            : `ঘষে জিতুন ${
                                luckyCoupon.discountType === 'percentage'
                                  ? `${luckyCoupon.discountValue}%`
                                  : `${settings.currencySymbol}${luckyCoupon.discountValue}`
                              } ছাড়! সবার আগে যে ঘষবে একমাত্র সেই পাবে।`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLuckyCouponOpen(true)}
                      className="w-full sm:w-auto px-4 py-2 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs sm:text-sm rounded-lg shadow-sm transition-transform active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {luckyCoupon.isClaimed ? 'বিজয়ী দেখুন ➔' : '🪙 এখনই ঘষে জিতুন ➔'}
                    </button>
                  </div>
                </section>
              ) : null,
            trendingSearch: (
              <section className="px-3 sm:px-6 my-2.5">
                <div className="bg-white px-3 py-2 rounded-xl border border-gray-200/80 shadow-2xs flex items-center gap-2 text-xs">
                  <span className={`font-bold flex items-center gap-1 shrink-0 ${storeTheme.config.accentText}`}>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    <span className="hidden sm:inline">{t('জনপ্রিয় সার্চ:', 'Trending:')}</span>
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1">
                    {DIGITAL_SEARCH_TAGS.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => setSearchQuery(tag)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                          searchQuery === tag
                            ? `${storeTheme.config.accentBg} font-bold`
                            : 'bg-gray-100 hover:bg-gray-200/80 text-gray-700'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-rose-600 font-bold hover:underline shrink-0 text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      {t('মুছুন ×', 'Clear ×')}
                    </button>
                  )}
                </div>
              </section>
            ),
            flashDeals:
              selectedCategory === 'all' &&
              !searchQuery.trim() &&
              discountedDeals.length > 0 &&
              visibleProducts.length > discountedDeals.length ? (
                <section className="px-3 sm:px-6 my-3.5">
                  <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
                    <div className="px-3.5 sm:px-4 py-2.5 border-b border-gray-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-1.5 h-5 rounded-full shrink-0 ${storeTheme.config.accentBar}`} />
                        <Flame className={`w-4 h-4 shrink-0 ${storeTheme.config.priceText}`} />
                        <h2 className={`text-sm sm:text-base font-black truncate ${storeTheme.config.priceText}`}>
                          {lang === 'en'
                            ? 'Flash Sale'
                            : settings.homeLayout?.flashDealsTitle?.trim() || 'ফ্ল্যাশ সেল / আজকের ছাড়'}
                        </h2>
                        <span className={`hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded ${storeTheme.config.softBg} ${storeTheme.config.accentText}`}>
                          {lang === 'en'
                            ? 'On Sale Now'
                            : settings.homeLayout?.flashDealsSubtitle?.trim() || 'চলমান ছাড়'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className={`inline-flex items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${storeTheme.config.accentBg}`}
                      >
                        <span>{t('সব দেখুন', 'Shop More')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-3 sm:p-3.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
                      {discountedDeals.map((product) => (
                        <ProductCard
                          key={`deal-${product.id}`}
                          product={product}
                          onDirectOrder={(p) => handleDirectOrder(p, 1)}
                          onShare={handleTriggerShare}
                          onViewDetails={(p) => setSelectedProductForDetails(p)}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              ) : null,
            categoryStrip: (
              <section className="px-3 sm:px-6 my-3.5">
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs p-2.5 sm:p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-1.5 h-4 rounded-full shrink-0 ${storeTheme.config.accentBar}`} />
                      {storeTheme.isFestivalActive && storeTheme.festivalStickers[0] && (
                        <FestivalStickerArt
                          sticker={storeTheme.festivalStickers[0]}
                          size={24}
                          className="shrink-0"
                        />
                      )}
                      <h2 className="text-xs sm:text-sm font-black text-gray-900 truncate">
                        {t('ক্যাটাগরি বেছে নিন', 'Browse Categories')}
                      </h2>
                    </div>
                    {selectedCategory !== 'all' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className={`text-[11px] font-bold hover:underline cursor-pointer whitespace-nowrap ${storeTheme.config.accentText}`}
                      >
                        {t('সব দেখুন', 'Show All')}
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold text-gray-400 inline-flex items-center gap-0.5 shrink-0">
                        <span>{t('ডানে স্ক্রল করুন', 'Swipe')}</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                        selectedCategory === 'all'
                          ? `${storeTheme.config.activeTile} shadow-2xs`
                          : 'bg-gray-50/80 hover:bg-gray-100 border-gray-200/80'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          selectedCategory === 'all'
                            ? `${storeTheme.config.headerBg} text-amber-300`
                            : `${storeTheme.config.softBg} ${storeTheme.config.accentText}`
                        }`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-gray-900">{t('সকল পণ্য', 'All')}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white text-gray-600 border border-gray-200/70 tabular-nums">
                        {visibleProducts.length}
                      </span>
                    </button>

                    {categories.map((cat) => {
                      const count = categoryCounts[cat.nameBn] || 0;
                      const { Icon, bg } = getCategoryTileMeta(cat.nameBn || cat.nameEn || '');
                      const isActive = selectedCategory === cat.nameBn;
                      const catLabel = lang === 'en' && cat.nameEn?.trim() ? cat.nameEn : cat.nameBn;
                      return (
                        <button
                          key={`catstrip-${cat.id}`}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.nameBn);
                            document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                            isActive
                              ? `${storeTheme.config.activeTile} shadow-2xs`
                              : 'bg-white hover:bg-gray-50 border-gray-200/80'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                              isActive ? `${storeTheme.config.headerBg} text-amber-300 border-transparent` : bg
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className={`text-xs ${isActive ? 'font-black text-gray-950' : 'font-bold text-gray-800'}`}>
                            {catLabel}
                          </span>
                          {count > 0 && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                                isActive
                                  ? 'bg-white text-gray-900 border border-gray-200/70'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            ),
            products: (
              <>
                {!searchQuery.trim() && (
                  <ComboBazaarSection
                    onOpenOfferPage={(offerId) => {
                      setSelectedOfferId(offerId || null);
                      setOfferPageOpen(true);
                    }}
                    onDirectOrder={(comboProd, qty) => handleDirectOrder(comboProd, qty || 1)}
                  />
                )}
                <section id="products-section" className="px-3 sm:px-6 my-4">
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs px-3.5 sm:px-4 py-3 mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-1.5 h-6 rounded-full shrink-0 ${storeTheme.config.accentBar}`} />
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight truncate">
                        {selectedCategory === 'all'
                          ? lang === 'en'
                            ? 'Just For You'
                            : settings.homeLayout?.productsTitle?.trim() || 'আপনার জন্য (Just For You)'
                          : selectedCategory}
                      </h2>
                      <p className="text-[11px] text-gray-500">
                        {filteredProducts.length > 0
                          ? t(
                              `মোট ${filteredProducts.length} টি পণ্য পাওয়া গেছে`,
                              `${filteredProducts.length} products available`
                            )
                          : t('পাইকগাছা এলাকায় তাজা ও খাঁটি পণ্য', 'Fresh & authentic products')}
                      </p>
                    </div>
                  </div>

                  {/* Quick Share and Owner Action */}
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedCategory !== 'all' && (
                      <button
                        onClick={() => setSelectedCategory('all')}
                        className={`text-xs px-3 py-1.5 rounded-lg font-bold cursor-pointer whitespace-nowrap border ${storeTheme.config.softBg} ${storeTheme.config.accentText} ${storeTheme.config.border}`}
                      >
                        {t('সব পণ্য দেখুন', 'Show All')}
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => setAdminOpen(true)}
                        className={`text-xs px-3 py-1.5 rounded-lg font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${storeTheme.config.accentBg}`}
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-amber-300" />
                        <span>{t('নতুন পণ্য', 'Add Product')}</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleTriggerShare()}
                      className="text-xs text-gray-950 bg-amber-400 hover:bg-amber-300 px-3 py-1.5 rounded-lg font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{t('শেয়ার', 'Share')}</span>
                    </button>
                  </div>
                </div>

                {/* Matching Services from Search Query */}
                {matchingServices.length > 0 && (
                  <div className="mb-3 space-y-2">
                    <p className="text-xs font-black text-gray-800 px-1">
                      সার্ভিসসমূহে মিল পাওয়া গেছে ({matchingServices.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {matchingServices.map((svc) => {
                        const waRaw = (svc.whatsappNumber || settings.whatsappNumber || '').trim();
                        const phoneRaw = (svc.phoneNumber || settings.officialPhone || '').trim();
                        const cleanTel = phoneRaw ? `tel:${phoneRaw.replace(/[^0-9+]/g, '')}` : '';
                        return (
                          <div
                            key={`search-svc-${svc.id}`}
                            className={`bg-white rounded-xl border ${storeTheme.config.border} p-2.5 flex items-center gap-2.5 shadow-2xs`}
                          >
                            {svc.images?.[0] ? (
                              <img
                                src={svc.images[0]}
                                alt={svc.title}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-100"
                              />
                            ) : (
                              <span className={`w-12 h-12 rounded-lg ${storeTheme.config.softBg} ${storeTheme.config.accentText} flex items-center justify-center text-xs font-black shrink-0`}>
                                সেবা
                              </span>
                            )}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="text-xs font-black text-gray-900 truncate">{svc.title}</p>
                              {svc.priceNote && (
                                <p className={`text-[11px] font-bold truncate ${storeTheme.config.priceText}`}>
                                  {svc.priceNote}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5 pt-0.5">
                                {waRaw && (
                                  <a
                                    href={buildWhatsAppChatUrl(waRaw, svc.whatsappMessage || `আসসালামু আলাইকুম! "${svc.title}" সম্পর্কে জানতে চাই।`)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold"
                                  >
                                    WhatsApp
                                  </a>
                                )}
                                {cleanTel && (
                                  <a
                                    href={cleanTel}
                                    className="px-2 py-0.5 rounded bg-amber-400 text-gray-950 text-[10px] font-bold"
                                  >
                                    কল
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
                                  className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold cursor-pointer"
                                >
                                  দেখুন
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div
                        key={i}
                        className="bg-white rounded-lg border border-gray-200 p-3 space-y-2.5 animate-pulse"
                      >
                        <div className="aspect-square bg-gray-200 rounded-md"></div>
                        <div className="h-3.5 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                        <div className="h-7 bg-gray-200 rounded-md"></div>
                      </div>
                    ))}
                  </div>
                ) : filteredProducts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
                    {filteredProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        priority={idx < 6}
                        onDirectOrder={(p) => handleDirectOrder(p, 1)}
                        onShare={handleTriggerShare}
                        onViewDetails={(p) => setSelectedProductForDetails(p)}
                      />
                    ))}
                  </div>
                ) : matchingServices.length > 0 ? null : (
                  <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border-2 border-dashed border-gray-300 max-w-xl mx-auto space-y-4 my-8 shadow-xs">
                    <div className="flex justify-center">
                      <BrandLogo size="lg" customLogoUrl={settings.logoUrl} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base sm:text-lg font-black text-gray-900">
                        {searchQuery
                          ? `"${searchQuery}" এর জন্য কোনো পণ্য পাওয়া যায়নি`
                          : 'বর্তমানে নতুন পণ্য আপলোড প্রক্রিয়াধীন রয়েছে'}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto">
                        {searchQuery
                          ? 'অন্য কোনো শব্দ লিখে খুঁজুন অথবা ক্যাটাগরি ফিল্টার পরিবর্তন করুন।'
                          : 'খুব শীঘ্রই নতুন তাজা পণ্য যুক্ত করা হচ্ছে। সরাসরি অর্ডারের জন্য আমাদের সাথে যোগাযোগ করতে পারেন।'}
                      </p>
                    </div>

                    {isAdmin ? (
                      <button
                        onClick={() => setAdminOpen(true)}
                        className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs sm:text-sm rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 mx-auto cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4 text-amber-300" />
                        <span>ওনার ড্যাশবোর্ডে নতুন পণ্য আপলোড করুন</span>
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        {settings.whatsappNumber && (
                          <a
                            href={buildWhatsAppChatUrl(settings.whatsappNumber, 'আসসালামু আলাইকুম! আমি SUNDARBAN BD থেকে পণ্য অর্ডার করতে চাই।')}
                            target="_blank"
                            rel="noreferrer"
                            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                          >
                            <Phone className="w-4 h-4 text-emerald-200" />
                            <span>WhatsApp-এ সরাসরি অর্ডার দিন</span>
                          </a>
                        )}
                        <button
                          onClick={() => handleTriggerShare()}
                          className="px-4 py-2.5 bg-amber-400 hover:bg-amber-500 text-gray-950 font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 text-gray-950" />
                          <span>মার্কেটপ্লেস শেয়ার করুন</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
                </section>
              </>
            ),
            services: <ServicesSection />,
            reviews: <ReviewsShowcaseSection />,
            facebookCard: <FacebookPageCard />,
            trustBadges: (
              <section className="px-3 sm:px-6 my-5">
                <div className="bg-white rounded-xl p-4 sm:p-6 border border-gray-200/80 shadow-xs">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                    <span className={`w-1.5 h-5 rounded-full shrink-0 ${storeTheme.config.accentBar}`} />
                    <h3 className="text-sm sm:text-base font-black text-gray-900">
                      {t('কেন SUNDARBAN BD বেছে নেবেন?', 'Why Shop With SUNDARBAN BD?')}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div className={`flex items-start gap-3 p-3 rounded-lg ${storeTheme.config.softBg}`}>
                      <div className={`w-9 h-9 rounded-lg bg-white/80 ${storeTheme.config.accentText} flex items-center justify-center shrink-0 shadow-2xs`}>
                        <Truck className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                          পাইকগাছায় দ্রুত ডেলিভারি
                        </h4>
                        <p className="text-[11px] text-gray-600">
                          গদাইপুর ২০ টাকা এবং পৌরসভা ও কপিলমুনি ৫০ টাকায় হোম ডেলিভারি।
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50/70">
                      <div className="w-9 h-9 rounded-lg bg-white/80 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                          ক্যাশ অন ডেলিভারি (COD)
                        </h4>
                        <p className="text-[11px] text-gray-600">
                          পণ্য হাতে পেয়ে দেখে শুনে মূল্য পরিশোধের সম্পূর্ণ নিশ্চিন্ত ব্যবস্থা।
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg bg-sky-50/70">
                      <div className="w-9 h-9 rounded-lg bg-white/80 text-sky-800 flex items-center justify-center shrink-0 shadow-2xs">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                          অ্যাডমিন যাচাইকৃত মান
                        </h4>
                        <p className="text-[11px] text-gray-600">
                          প্রতিটি অর্ডারের মান SUNDARBAN BD টিম সরাসরি যাচাই করে কনফার্ম করে।
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ),
          };

          return homeSections.map((sec) => {
            if (!sec.enabled) return null;
            const node = sectionNodes[sec.key];
            if (!node) return null;
            return <React.Fragment key={sec.key}>{node}</React.Fragment>;
          });
        })()}
      </div>

      {/* 8. Footer (With discreet lock icon for owner) */}
      <Footer
        onOpenNotice={() => setWelcomeNoticeOpen(true)}
        onOpenTracking={() => handleTriggerTracking()}
        onOpenChat={() => setLiveChatOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenSeller={() => {
          setSellerInitialTab('message');
          setSellerOpen(true);
        }}
        onOpenLegal={(title: string, content: string) => setLegalModalData({ title, content })}
        onOpenShare={() => handleTriggerShare()}
      />

      {/* 9. Floating AI Assistant Widget */}
      <ModalErrorBoundary>
        <AiShoppingAssistant
          onOpenSellerMessage={() => {
            setSellerInitialTab('message');
            setSellerOpen(true);
          }}
          onOpenOffers={() => {
            setSelectedOfferId(null);
            setOfferPageOpen(true);
          }}
          onOpenTracking={() => handleTriggerTracking()}
        />
      </ModalErrorBoundary>

      {/* Real-Time Live Order Alert & Product Sync Toast */}
      <LiveSyncNotificationToast
        onOpenAdminOrders={() => setAdminOpen(true)}
        onOpenTracking={(id, phone) => handleTriggerTracking(id, phone)}
      />

      {shareOpen && (
        <ShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          product={shareProduct}
        />
      )}

      {/* 10. All Interactive Application Modals (Lazy Loaded on Demand with Retry & Boundary) */}
      <ModalErrorBoundary>
        <Suspense fallback={null}>
        {welcomeNoticeOpen && (
          <WelcomeNoticeModal
            isOpen={welcomeNoticeOpen}
            onClose={handleDismissWelcomeNotice}
          />
        )}

        {cartDrawerOpen && (
          <CartDrawer
            isOpen={cartDrawerOpen}
            onClose={() => setCartDrawerOpen(false)}
            onProceedToCheckout={handleProceedFromCart}
          />
        )}

        {wishlistDrawerOpen && (
          <WishlistDrawer
            isOpen={wishlistDrawerOpen}
            onClose={() => setWishlistDrawerOpen(false)}
            onDirectOrder={(p) => handleDirectOrder(p, 1)}
            onViewDetails={(p) => setSelectedProductForDetails(p)}
          />
        )}

        {luckyCouponOpen && (
          <LuckyScratchCouponModal
            isOpen={luckyCouponOpen}
            onClose={() => setLuckyCouponOpen(false)}
            onApplyToCheckout={() => {
              if (cartCount > 0) {
                handleProceedFromCart();
              } else {
                document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          />
        )}

        {Boolean(selectedProductForDetails) && (
          <ProductDetailsModal
            isOpen={Boolean(selectedProductForDetails)}
            onClose={() => setSelectedProductForDetails(null)}
            product={selectedProductForDetails}
            onDirectOrder={handleDirectOrder}
            onShare={handleTriggerShare}
          />
        )}

        {directOrderOpen && (
          <DirectOrderModal
            isOpen={directOrderOpen}
            onClose={() => setDirectOrderOpen(false)}
            directProduct={directProduct}
            initialQuantity={directOrderInitialQuantity}
            initialSize={directOrderInitialSize}
            initialColor={directOrderInitialColor}
            onSuccess={handleOrderSubmitted}
          />
        )}

        {offerPageOpen && (
          <OfferShowcasePage
            isOpen={offerPageOpen}
            initialOfferId={selectedOfferId}
            onClose={() => setOfferPageOpen(false)}
            onDirectOrder={handleDirectOrder}
            onViewDetails={(p) => {
              setOfferPageOpen(false);
              setSelectedProductForDetails(p);
            }}
          />
        )}

        {Boolean(latestOrder && orderSuccessOpen) && (
          <OrderSuccessModal
            order={orderSuccessOpen ? latestOrder : null}
            onClose={() => setOrderSuccessOpen(false)}
            onTrackOrder={(id, phone) => handleTriggerTracking(id, phone)}
          />
        )}

        {trackingOpen && (
          <OrderTrackingModal
            isOpen={trackingOpen}
            onClose={() => setTrackingOpen(false)}
            initialOrderId={trackInitialId}
            initialPhone={trackInitialPhone}
            onReorderSuccess={() => setCartDrawerOpen(true)}
          />
        )}

        {liveChatOpen && (
          <DirectLiveChatModal
            isOpen={liveChatOpen}
            onClose={() => setLiveChatOpen(false)}
          />
        )}

        {Boolean(printInvoiceOrder) && (
          <InvoicePrintModal
            order={printInvoiceOrder}
            onClose={() => setPrintInvoiceOrder(null)}
          />
        )}

        {sellerOpen && (
          <SellerPortalModal
            isOpen={sellerOpen}
            initialTab={sellerInitialTab}
            onClose={() => setSellerOpen(false)}
          />
        )}

        {adminOpen && (
          <SuperAdminDashboard
            isOpen={adminOpen}
            onClose={() => setAdminOpen(false)}
            onPrintInvoice={(order) => setPrintInvoiceOrder(order)}
          />
        )}

        {myOrdersOpen && (
          <CustomerOrdersModal
            isOpen={myOrdersOpen}
            onClose={() => setMyOrdersOpen(false)}
            onTrackOrder={(id, phone) => handleTriggerTracking(id, phone)}
          />
        )}

        {Boolean(legalModalData) && (
          <LegalModal
            isOpen={Boolean(legalModalData)}
            onClose={() => setLegalModalData(null)}
            title={legalModalData?.title || ''}
            content={legalModalData?.content || ''}
          />
        )}
        </Suspense>
      </ModalErrorBoundary>

      {/* Customer Google Login Modal */}
      <CustomerLoginModal />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <StoreProvider>
        <MarketplaceMain />
      </StoreProvider>
    </LanguageProvider>
  );
}
