import React, { Component, ReactNode, useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { FlashSaleBanner } from './components/common/FlashSaleBanner';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { OfferBannerSlider } from './components/OfferBannerSlider';
import { ProductCard } from './components/ProductCard';
import { ServicesSection } from './components/ServicesSection';
import { FacebookPageCard } from './components/FacebookPageCard';
import { BrandLogo } from './components/common/BrandLogo';
import { LiveSyncNotificationToast } from './components/common/LiveSyncNotificationToast';
import { CustomerLoginModal } from './components/common/CustomerLoginModal';
import { ShareModal } from './components/ShareModal';
import { AiShoppingAssistant } from './components/AiShoppingAssistant';
import { FestivalGreetingWidget } from './components/FestivalGreetingWidget';
import { buildWhatsAppChatUrl } from './utils/phoneUtils';
import { Product, Order } from './types';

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
import {
  Truck,
  ShieldCheck,
  CreditCard,
  Phone,
  PlusCircle,
  Layers,
  Sparkles,
  Share2,
  Gift,
  Trophy,
  WifiOff,
  RefreshCw,
} from 'lucide-react';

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
    offers,
    faqList,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    settings,
    isLoading,
    isAdmin,
    customerUser,
    openLoginModal,
    luckyCoupon,
    myLuckyClaim,
    cartCount,
    connectionStatus,
    refreshData,
  } = useStore();

  // Modal States
  const [welcomeNoticeOpen, setWelcomeNoticeOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistDrawerOpen, setWishlistDrawerOpen] = useState(false);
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
    if (settings.requireCustomerLogin !== false && !customerUser && !isAdmin) {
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
    if (settings.requireCustomerLogin !== false && !customerUser && !isAdmin) {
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

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of visibleProducts) {
      if (p.category) {
        map[p.category] = (map[p.category] || 0) + 1;
      }
    }
    return map;
  }, [visibleProducts]);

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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-gray-900 selection:bg-emerald-200">
      {/* 1. Header Navigation */}
      <Header
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenTracking={() => handleTriggerTracking()}
        onOpenChat={() => setLiveChatOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenSeller={() => setSellerOpen(true)}
        onOpenNotice={() => setWelcomeNoticeOpen(true)}
        onOpenShare={() => handleTriggerShare()}
        onOpenWishlist={() => setWishlistDrawerOpen(true)}
        onOpenLuckyCoupon={() => setLuckyCouponOpen(true)}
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
        {/* 1.2 Non-Blocking Inline Festival Greeting Bar (opens full-screen greeting card) */}
        <ModalErrorBoundary>
          <FestivalGreetingWidget />
        </ModalErrorBoundary>

        {/* 1.5 Dynamic Admin-Managed Offer Banner Slider */}
        <OfferBannerSlider
          onOpenOfferPage={(id) => {
            setSelectedOfferId(id || null);
            setOfferPageOpen(true);
          }}
        />

        {/* 2. Hero Banner */}
        <HeroBanner
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenChat={() => setLiveChatOpen(true)}
          onOpenShare={() => handleTriggerShare()}
          onOpenOfferPage={() => {
            setSelectedOfferId(null);
            setOfferPageOpen(true);
          }}
        />

        {/* 2.1 Live Single-Winner Lucky Scratch-Off Coupon Banner */}
        {luckyCoupon && luckyCoupon.active && (
          <section className="px-3 sm:px-6 my-3">
            <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-amber-700 text-white rounded-2xl p-3.5 sm:p-4 shadow-md border-2 border-amber-300/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400 text-emerald-950 flex items-center justify-center shrink-0 shadow-sm">
                  {luckyCoupon.isClaimed ? (
                    <Trophy className="w-6 h-6" />
                  ) : (
                    <Gift className="w-6 h-6" />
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
                  <p className="text-xs text-emerald-50 font-medium mt-0.5">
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
                className="w-full sm:w-auto px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs sm:text-sm rounded-xl shadow-sm transition-transform active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
              >
                {luckyCoupon.isClaimed ? 'বিজয়ী দেখুন ➔' : '🪙 এখনই ঘষে জিতুন ➔'}
              </button>
            </div>
          </section>
        )}

        {/* 3. Digital Trending Search Suggestions */}
        <section className="px-3 sm:px-6 my-2">
          <div className="bg-white p-3 rounded-2xl border border-gray-200/80 shadow-xs flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-emerald-900 flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>ডিজিটাল সার্চ:</span>
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none flex-1">
              {DIGITAL_SEARCH_TAGS.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchQuery(tag)}
                  className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                    searchQuery === tag
                      ? 'bg-emerald-800 text-white font-bold'
                      : 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-950 border border-emerald-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-rose-600 font-bold hover:underline shrink-0 text-[11px] ml-auto cursor-pointer whitespace-nowrap"
              >
                ফিল্টার ক্লিয়ার করুন (×)
              </button>
            )}
          </div>
        </section>

        {/* 4. Category Filter Carousel / Bar */}
        <section className="px-3 sm:px-6 my-3">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm sm:text-base font-extrabold text-gray-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-700" />
              <span>পণ্য ক্যাটাগরি</span>
            </h2>
            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs text-emerald-700 font-bold hover:underline cursor-pointer"
              >
                সকল ক্যাটাগরি দেখুন
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shadow-xs cursor-pointer shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-emerald-800 text-white shadow-emerald-800/20'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              সকল পণ্য ({visibleProducts.length})
            </button>
            {categories.map((cat) => {
              const count = categoryCounts[cat.nameBn] || 0;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.nameBn)}
                  className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shadow-xs cursor-pointer shrink-0 ${
                    selectedCategory === cat.nameBn
                      ? 'bg-emerald-800 text-white font-bold'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {cat.nameBn} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. Products Grid Section */}
        <section id="products-section" className="px-3 sm:px-6 my-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight truncate">
                {selectedCategory === 'all' ? 'মার্কেটপ্লেসের পণ্যসমূহ' : selectedCategory}
              </h2>
              <p className="text-xs text-gray-500">
                {filteredProducts.length > 0
                  ? `মোট ${filteredProducts.length} টি পণ্য পাওয়া গেছে`
                  : 'পাইকগাছা এলাকায় তাজা ও খাঁটি পণ্য'}
              </p>
            </div>

            {/* Quick Share and Owner Action */}
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  onClick={() => setAdminOpen(true)}
                  className="text-xs text-white bg-emerald-800 hover:bg-emerald-900 px-3.5 py-1.5 rounded-full font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-amber-300" />
                  <span>+ নতুন পণ্য আপলোড</span>
                </button>
              )}
              <button
                onClick={() => handleTriggerShare()}
                className="text-xs text-emerald-900 bg-amber-400 hover:bg-amber-500 px-3.5 py-1.5 rounded-full font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-gray-950" />
                <span>মার্কেটপ্লেস শেয়ার</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 animate-pulse"
                >
                  <div className="aspect-4/3 bg-gray-200 rounded-xl"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                  <div className="h-8 bg-gray-200 rounded-xl"></div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-5">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 4}
                  onDirectOrder={(p) => handleDirectOrder(p, 1)}
                  onShare={handleTriggerShare}
                  onViewDetails={(p) => setSelectedProductForDetails(p)}
                />
              ))}
            </div>
          ) : (
            /* Clean Empty State: Hidden Admin trigger from regular public */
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

              {/* Action Buttons: If Owner is logged in, show Add Product. If Public, show WhatsApp & Share */}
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

        {/* 5.5 Dynamic Expandable Services Section (Hidden when empty or disabled) */}
        <ServicesSection />

        {/* 6. Facebook Official Page Showcase */}
        <FacebookPageCard />

        {/* 7. Why Choose SUNDARBAN BD Trust Badges */}
        <section className="px-3 sm:px-6 my-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs">
            <div className="text-center max-w-md mx-auto mb-6 space-y-1">
              <span className="text-xs font-bold text-emerald-700 tracking-wider uppercase">
                বিশ্বস্ত সেবা
              </span>
              <h3 className="text-lg sm:text-xl font-black text-gray-900">
                কেন SUNDARBAN BD বেছে নেবেন?
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-emerald-50/50">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                    পাইকগাছায় দ্রুত ডেলিভারি
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    গদাইপুর ২০ টাকা এবং পৌরসভা ও কপিলমুনি ৫০ টাকায় হোম ডেলিভারি।
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-amber-50/50">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                    ক্যাশ অন ডেলিভারি (COD)
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    পণ্য হাতে পেয়ে দেখে শুনে মূল্য পরিশোধের সম্পূর্ণ নিশ্চিন্ত ব্যবস্থা।
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-blue-50/50">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-gray-900 text-xs sm:text-sm">
                    অ্যাডমিন যাচাইকৃত মান
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    প্রতিটি অর্ডারের মান SUNDARBAN BD টিম সরাসরি যাচাই করে কনফার্ম করে।
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 8. Footer (With discreet lock icon for owner) */}
      <Footer
        onOpenNotice={() => setWelcomeNoticeOpen(true)}
        onOpenTracking={() => handleTriggerTracking()}
        onOpenChat={() => setLiveChatOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenSeller={() => setSellerOpen(true)}
        onOpenLegal={(title: string, content: string) => setLegalModalData({ title, content })}
      />

      {/* 9. Floating AI Assistant Widget */}
      <ModalErrorBoundary>
        <AiShoppingAssistant />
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
    <StoreProvider>
      <MarketplaceMain />
    </StoreProvider>
  );
}
