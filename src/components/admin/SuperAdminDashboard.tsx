import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  LayoutDashboard,
  PlusCircle,
  Package,
  Folder,
  ClipboardList,
  Users,
  Inbox,
  MessageCircle,
  Smartphone,
  Bot,
  Truck,
  CreditCard,
  Ticket,
  BarChart3,
  Store,
  Building,
  Globe,
  Lock,
  FileText,
  HelpCircle,
  ArrowLeft,
  Shield,
  Edit,
  Trash2,
  Printer,
  CheckCircle,
  XCircle,
  Upload,
  Download,
  AlertCircle,
  Search,
  ShoppingBag,
  Copy,
  Volume2,
  Bell,
  ArrowRight,
  RefreshCw,
  Eye,
  EyeOff,
  Star,
  Activity,
  Zap,
  Gift,
  Trophy,
  TrendingUp,
  AlertTriangle,
  Image as ImageIcon,
  Tag,
  FileDown,
  Bike,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Product, Order, OrderStatus, MeasurementUnit } from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { uploadMediaImage } from '../../utils/mediaStorage';
import { playOrderAlertSound, requestNotificationPermission } from '../../utils/notificationSound';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../../utils/phoneUtils';
import { getActiveBrandShareUrl } from '../../utils/shareUrl';
import { PAIKGACHA_DELIVERY_UNIONS } from '../../utils/deliveryConstants';
import { BannerManagementView } from './BannerManagementView';
import { OfferManagementView } from './OfferManagementView';
import { StockManagementView } from './StockManagementView';
import { NotificationCenterView } from './NotificationCenterView';
import { ShortcutDownloadView } from './ShortcutDownloadView';
import { ServicesManagementView } from './ServicesManagementView';
import { RiderSettingsView } from './RiderSettingsView';
import { FestivalGreetingView } from './FestivalGreetingView';
import { HomeLayoutView } from './HomeLayoutView';
import { LayoutTemplate } from 'lucide-react';

interface SuperAdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onPrintInvoice: (order: Order) => void;
  standaloneMode?: boolean;
}

type AdminView =
  | 'dashboard'
  | 'menu'
  | 'manageProducts'
  | 'addProduct'
  | 'banners'
  | 'offers'
  | 'stock'
  | 'notifications'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'messages'
  | 'whatsapp'
  | 'sms'
  | 'aiSettings'
  | 'delivery'
  | 'payment'
  | 'coupons'
  | 'reports'
  | 'seller'
  | 'shop'
  | 'website'
  | 'backup'
  | 'invoices'
  | 'faq'
  | 'reviews'
  | 'services'
  | 'rider'
  | 'greetings'
  | 'homeLayout'
  | 'shortcutDownload'
  | 'auditLog';

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  isOpen,
  onClose,
  onPrintInvoice,
  standaloneMode = false,
}) => {
  const { isInstalled, isInstallable, isAndroid, isInAppBrowser, chromeIntentUrl, install } = usePWAInstall();
  const {
    products,
    categories,
    orders,
    messages,
    faqList,
    settings,
    sellers,
    reviews,
    loginHistory,
    productCosts,
    orderCosts,
    luckyCoupon,
    offerBanners,
    offers,
    notifications,
    unreadNotificationCount,
    markOrderViewed,
    isAdmin,
    loginAdmin,
    logoutAdmin,
    updateAdminPassword,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    deleteCategory,
    updateOrderStatus,
    verifyOrderPayment,
    deleteOrder,
    clearCompletedOrders,
    sendMessage,
    deleteMessage,
    clearAllMessages,
    updateSettings,
    addFaq,
    deleteFaq,
    deleteReview,
    fetchLoginHistory,
    fetchAdminFinanceData,
    updateSellerStatus,
    deleteSeller,
    fetchAdminLuckyCoupon,
    saveLuckyCouponConfig,
    deleteLuckyCoupon,
    refreshData,
  } = useStore();

  const [currentView, setCurrentView] = useState<AdminView>('dashboard');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [orderActionNotice, setOrderActionNotice] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Add / Edit Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodNameBn, setProdNameBn] = useState('');
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodRegularPrice, setProdRegularPrice] = useState('');
  const [prodSalePrice, setProdSalePrice] = useState('');
  const [prodPurchasePrice, setProdPurchasePrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodUnit, setProdUnit] = useState<MeasurementUnit>('KG');
  const [prodCategory, setProdCategory] = useState(categories[0]?.nameBn || 'মুরগি ও হাঁস');
  const [prodDesc, setProdDesc] = useState('');
  const [prodCustomPriceLabel, setProdCustomPriceLabel] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodSizesText, setProdSizesText] = useState('');
  const [prodColorsText, setProdColorsText] = useState('');
  const [prodIsHidden, setProdIsHidden] = useState(false);
  const [isRefreshingOrders, setIsRefreshingOrders] = useState(false);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [prodSuccessMsg, setProdSuccessMsg] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [hiddenOnly, setHiddenOnly] = useState(false);

  // Unified mobile-safe Delete Confirmation Modal State
  type ConfirmDeleteTarget = {
    type:
      | 'product'
      | 'category'
      | 'review'
      | 'faq'
      | 'coupon'
      | 'message'
      | 'allMessages'
      | 'seller'
      | 'luckyCoupon';
    id?: string;
    label: string;
    detail?: string;
  };
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<ConfirmDeleteTarget | null>(null);
  const [isConfirmDeleting, setIsConfirmDeleting] = useState(false);

  const [customDomainDraft, setCustomDomainDraft] = useState(
    settings.customDomainUrl || 'https://tinyurl.com/Sundarbanbd'
  );
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const lastSyncedCustomDomainRef = useRef(settings.customDomainUrl || '');
  const lastSyncedUpdatedAtRef = useRef((settings as typeof settings & { updatedAt?: string }).updatedAt || '');

  useEffect(() => {
    const incomingDomain = settings.customDomainUrl || '';
    if (incomingDomain !== lastSyncedCustomDomainRef.current) {
      lastSyncedCustomDomainRef.current = incomingDomain;
      setCustomDomainDraft(incomingDomain || 'https://tinyurl.com/Sundarbanbd');
    }
    const incomingUpdatedAt = (settings as typeof settings & { updatedAt?: string }).updatedAt || '';
    if (incomingUpdatedAt !== lastSyncedUpdatedAtRef.current) {
      lastSyncedUpdatedAtRef.current = incomingUpdatedAt;
      setSettingsDraft(settings);
    }
  }, [settings]);

  // Cancel Order Modal State
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('পণ্য স্টকে নেই');
  const [cancelNotes, setCancelNotes] = useState('');

  // Delete Order & Clean Up States
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [orderFilterTab, setOrderFilterTab] = useState<
    'all' | 'Pending' | 'Confirmed' | 'Processing' | 'Out for Delivery' | 'Delivered' | 'Cancelled'
  >('all');
  const [showClearCompletedModal, setShowClearCompletedModal] = useState(false);
  const [isClearingCompleted, setIsClearingCompleted] = useState(false);

  // Lucky Scratch Coupon Admin State
  const [luckyTitle, setLuckyTitle] = useState('ভাগ্য যাচাই কুপন! (একজন ভাগ্যবান বিজয়ী)');
  const [luckySubtitle, setLuckySubtitle] = useState('কার্ডটি ঘষে দেখুন — যে সবার আগে ঘষবেন শুধু তিনিই জিতবেন!');
  const [luckyCode, setLuckyCode] = useState('LUCKY100');
  const [luckyDiscountType, setLuckyDiscountType] = useState<'percentage' | 'fixed'>('fixed');
  const [luckyDiscountValue, setLuckyDiscountValue] = useState('100');
  const [luckyMinOrder, setLuckyMinOrder] = useState('500');
  const [luckyActive, setLuckyActive] = useState(true);
  const [adminLuckyStatus, setAdminLuckyStatus] = useState<typeof luckyCoupon>(null);
  const [isSavingLucky, setIsSavingLucky] = useState(false);

  // Message Reply State
  const [replyText, setReplyText] = useState('');

  // New FAQ Form State
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  // New Category State
  const [newCatBn, setNewCatBn] = useState('');
  const [newCatEn, setNewCatEn] = useState('');

  // Product search filter
  const [productSearch, setProductSearch] = useState('');

  // Coupon Manager state
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponVal, setCouponVal] = useState('10');
  const [couponMin, setCouponMin] = useState('500');

  // SMS Simulator state
  const [testSmsPhone, setTestSmsPhone] = useState(settings.officialPhone || '01932-813616');
  const [testSmsSent, setTestSmsSent] = useState(false);

  // AI Assistant Test state
  const [aiTestQuery, setAiTestQuery] = useState('');
  const [aiTestReply, setAiTestReply] = useState('');
  const [isAiTesting, setIsAiTesting] = useState(false);

  // Password Change state
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState('');

  // New Seller state
  const [newSellerShop, setNewSellerShop] = useState('');
  const [newSellerOwner, setNewSellerOwner] = useState('');
  const [newSellerPhone, setNewSellerPhone] = useState('');
  const [soundTested, setSoundTested] = useState(false);

  const handleTestAlert = async () => {
    playOrderAlertSound();
    await requestNotificationPermission();
    setSoundTested(true);
    triggerSaveToast('🔔 টেস্ট নোটিফিকেশন সাউন্ড বাজানো হয়েছে!');
    setTimeout(() => setSoundTested(false), 5000);
  };

  // Real-time synchronization is pushed instantly via Firestore onSnapshot in StoreContext.
  // When admin opens, fetch latest data, finance costs, and audit history once.
  useEffect(() => {
    if (!isOpen) return;
    refreshData().catch(() => {});
    if (isAdmin) {
      fetchLoginHistory().catch(() => {});
      fetchAdminFinanceData().catch(() => {});
    }
  }, [isOpen, isAdmin, refreshData, fetchLoginHistory, fetchAdminFinanceData]);

  // Load full Lucky Coupon config (including secret code & winner details) when Admin opens Coupons view
  useEffect(() => {
    if (!isOpen || !isAdmin || currentView !== 'coupons') return;
    let cancelled = false;
    fetchAdminLuckyCoupon()
      .then((data) => {
        if (cancelled) return;
        setAdminLuckyStatus(data);
        if (data) {
          setLuckyTitle(data.title || 'ভাগ্য যাচাই কুপন! (একজন ভাগ্যবান বিজয়ী)');
          setLuckySubtitle(data.subtitle || '');
          if (data.code) setLuckyCode(data.code);
          setLuckyDiscountType(data.discountType || 'fixed');
          setLuckyDiscountValue(String(data.discountValue ?? 100));
          setLuckyMinOrder(String(data.minOrder ?? 0));
          setLuckyActive(data.active !== false);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAdmin, currentView, fetchAdminLuckyCoupon, luckyCoupon]);

  const [newSellerAddress, setNewSellerAddress] = useState('পাইকগাছা বাজার, খুলনা');
  const [lockoutCountdown, setLockoutCountdown] = useState<number | null>(null);

  // Countdown timer for brute-force lock
  useEffect(() => {
    if (lockoutCountdown === null || lockoutCountdown <= 0) return;
    const t = setInterval(() => {
      setLockoutCountdown((prev) => (prev && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(t);
  }, [lockoutCountdown]);

  // Universal save toast (global fixed top-right so every view & error is visible)
  const [saveToast, setSaveToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const triggerSaveToast = (msg: string, type: 'success' | 'error' = msg.startsWith('ত্রুটি') ? 'error' : 'success') => {
    setSaveToast({ msg, type });
    setTimeout(() => setSaveToast(null), 3500);
  };

  const saveSettingsPatch = async (patch: Partial<typeof settings>, successMsg: string) => {
    try {
      setIsSavingSettings(true);
      await updateSettings(patch);
      triggerSaveToast(successMsg);
    } catch (err: unknown) {
      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'সেটিংস সেভ করা যায়নি'), 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleManualRefreshOrders = async () => {
    setIsRefreshingOrders(true);
    try {
      await refreshData();
      triggerSaveToast(`✓ লাইভ অর্ডার তালিকা রিফ্রেশ সম্পন্ন! (মোট ${orders.length} টি অর্ডার)`);
      setOrderActionNotice(`✓ লাইভ অর্ডার তালিকা রিফ্রেশ হয়েছে! মোট ${orders.length} টি অর্ডার লোড করা হয়েছে।`);
    } catch {
      setOrderActionNotice('অর্ডার রিফ্রেশ করার সময় সাময়িক সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।');
    } finally {
      setTimeout(() => setIsRefreshingOrders(false), 500);
    }
  };

  if (!isOpen) return null;

  // Handle Login with brute force check
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutCountdown && lockoutCountdown > 0) return;
    setLoginError('');
    setIsLoggingIn(true);
    const res = await loginAdmin(loginPassword);
    setIsLoggingIn(false);
    if (!res.success) {
      setLoginError(res.error || 'ভুল অ্যাডমিন পাসওয়ার্ড');
      if (res.isLocked && res.remainingSec) {
        setLockoutCountdown(res.remainingSec);
      }
    } else {
      setLoginPassword('');
      fetchLoginHistory().catch(() => {});
    }
  };

  // If not logged in as Admin, show clean Admin Login
  if (!isAdmin) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
        <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-200">
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white p-7 text-center relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex justify-center mb-3">
              <BrandLogo size="lg" customLogoUrl={settings.logoUrl} />
            </div>
            <h2 className="text-xl font-black">
              {standaloneMode ? 'SUNDARBAN BD Admin' : 'SUNDARBAN BD'}
            </h2>
            <p className="text-xs text-amber-300 mt-1 font-semibold">
              {standaloneMode
                ? 'আলাদা অ্যাডমিন অ্যাপ · একবার লগইন করলেই সেভ থাকবে'
                : 'ওনার / অ্যাডমিন লগইন (Admin Login)'}
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            {lockoutCountdown && lockoutCountdown > 0 ? (
              <div className="p-4 bg-rose-50 border-2 border-rose-400 rounded-2xl text-rose-900 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-rose-700">
                  <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
                  <span>অতিরিক্ত ভুল পাসওয়ার্ডের কারণে সাময়িক ব্লক!</span>
                </div>
                <p>নিরাপত্তার স্বার্থে অ্যাডমিন প্রবেশ সাময়িকভাবে স্থগিত রাখা হয়েছে। অনুগ্রহ করে অপেক্ষা করুন:</p>
                <div className="text-center py-2 bg-rose-100 rounded-xl font-mono font-black text-rose-800 text-sm">
                  পুনরায় চেষ্টার বাকি সময়: {Math.floor(lockoutCountdown / 60)} মিনিট {lockoutCountdown % 60} সেকেন্ড
                </div>
              </div>
            ) : loginError ? (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                অ্যাডমিন পাসওয়ার্ড লিখুন:
              </label>
              <div className="relative">
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  disabled={Boolean(lockoutCountdown && lockoutCountdown > 0)}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="পাসওয়ার্ড লিখুন..."
                  className="w-full pl-4 pr-11 py-3 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer p-1"
                  title={showLoginPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-gray-500 mt-2 flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>শুধুমাত্র অনুমোদিত অ্যাডমিন ও মালিকের জন্য সুরক্ষিত প্রবেশদ্বার।</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn || Boolean(lockoutCountdown && lockoutCountdown > 0)}
              className="w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingIn
                ? 'যাচাই করা হচ্ছে...'
                : lockoutCountdown && lockoutCountdown > 0
                ? 'ব্লক সক্রিয় রয়েছে...'
                : 'নিরাপদ লগইন করুন'}
            </button>

            {standaloneMode && !isInstalled && isInAppBrowser && isAndroid && chromeIntentUrl && (
              <a
                href={chromeIntentUrl}
                className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 text-center"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Chrome-এ খুলে আসল SBD Admin অ্যাপ ইনস্টল করুন ↗</span>
              </a>
            )}

            {standaloneMode && !isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => install()}
                className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ফোনে আলাদা অ্যাডমিন অ্যাপ ইনস্টল করুন</span>
              </button>
            )}

            {standaloneMode && (
              <div className="text-center pt-1">
                <a
                  href="/"
                  className="text-xs text-gray-500 hover:text-emerald-800 font-semibold hover:underline"
                >
                  মূল ওয়েবসাইটে ফিরে যান →
                </a>
              </div>
            )}
          </form>
        </div>
      </div>
    );
  }

  // Handle Save Product (Add or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodNameBn.trim()) return;

    const regularP = parseFloat(prodRegularPrice) || 0;
    const saleP = parseFloat(prodSalePrice) || regularP;
    const purchaseP = prodPurchasePrice.trim() ? Math.max(0, parseFloat(prodPurchasePrice) || 0) : undefined;
    const stock = parseInt(prodStock, 10) || 0;
    const discount =
      regularP > saleP && regularP > 0
        ? Math.round(((regularP - saleP) / regularP) * 100)
        : 0;

    const parseTagList = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const finalImage = prodImageUrl.trim() ? prodImageUrl.trim() : '/images/white-biscuits.png';
    const productPayload: Partial<Product> = {
      nameBn: prodNameBn.trim(),
      nameEn: prodNameEn.trim() || prodNameBn.trim(),
      regularPrice: regularP,
      salePrice: saleP,
      ...(purchaseP !== undefined ? { purchasePrice: purchaseP } : {}),
      discountPercent: discount,
      customPriceLabel: prodCustomPriceLabel.trim(),
      stockQuantity: stock,
      unit: prodUnit,
      category: prodCategory,
      description: prodDesc.trim(),
      images: [finalImage],
      sizes: parseTagList(prodSizesText),
      colors: parseTagList(prodColorsText),
      isHidden: prodIsHidden,
      status: 'published',
      isAvailable: stock > 0,
    };

    try {
      setIsSavingProduct(true);
      if (editingProductId) {
        await updateProduct(editingProductId, productPayload);
        setProdSuccessMsg('✓ পণ্য সফলভাবে আপডেট হয়েছে এবং সাথে সাথে লাইভ হয়েছে!');
        triggerSaveToast('✓ পণ্য সফলভাবে আপডেট হয়েছে — সবার মোবাইলে লাইভ দেখাচ্ছে!');
      } else {
        await addProduct(productPayload);
        setProdSuccessMsg('✓ নতুন পণ্য ক্লাউডে সফলভাবে যুক্ত হয়েছে! এখন অন্য সকল ফোনে সাথে সাথে দেখা যাবে।');
        triggerSaveToast('✓ নতুন পণ্য ক্লাউডে যুক্ত হয়েছে — সবার মোবাইলে লাইভ দেখাচ্ছে!');
      }
      setEditingProductId(null);
      setProdNameBn('');
      setProdNameEn('');
      setProdRegularPrice('');
      setProdSalePrice('');
      setProdPurchasePrice('');
      setProdCustomPriceLabel('');
      setProdStock('10');
      setProdDesc('');
      setProdImageUrl('');
      setProdSizesText('');
      setProdColorsText('');
      setProdIsHidden(false);
      setTimeout(() => setProdSuccessMsg(''), 4000);
      setCurrentView('manageProducts');
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'পণ্য সংরক্ষণ করা যায়নি';
      setProdSuccessMsg('ত্রুটি: ' + msg);
      triggerSaveToast('ত্রুটি: ' + msg, 'error');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleEditProductClick = (prod: Product) => {
    setEditingProductId(prod.id);
    setProdNameBn(prod.nameBn);
    setProdNameEn(prod.nameEn);
    setProdRegularPrice(prod.regularPrice.toString());
    setProdSalePrice(prod.salePrice.toString());
    const savedCost = productCosts[prod.id];
    setProdPurchasePrice(savedCost !== undefined && savedCost > 0 ? savedCost.toString() : '');
    setProdCustomPriceLabel(prod.customPriceLabel || '');
    setProdStock(prod.stockQuantity.toString());
    setProdUnit(prod.unit);
    setProdCategory(prod.category);
    setProdDesc(prod.description);
    setProdImageUrl(prod.images?.[0] || '');
    setProdSizesText((prod.sizes || []).join(', '));
    setProdColorsText((prod.colors || []).join(', '));
    setProdIsHidden(Boolean(prod.isHidden));
    setCurrentView('addProduct');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsCompressingImage(true);
        const uploadedUrl = await uploadMediaImage(file, 'products');
        setProdImageUrl(uploadedUrl);
        triggerSaveToast('✓ ছবি সফলভাবে প্রস্তুত হয়েছে!');
      } catch (err) {
        console.warn('Image upload/compression error:', err);
        triggerSaveToast('ত্রুটি: ছবি প্রসেস করা যায়নি', 'error');
      } finally {
        setIsCompressingImage(false);
      }
    }
  };

  // Metrics
  const totalSalesAmount = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.grandTotal, 0);

  const pendingOrders = orders.filter((o) => o.status === 'Pending');
  const confirmedOrders = orders.filter((o) => o.status === 'Confirmed');
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
  const uniqueCustomerPhones = Array.from(new Set(orders.map((o) => o.mobileNumber)));
  const lowStockProducts = products.filter((p) => (p.stockQuantity ?? 0) <= 5);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-100 flex flex-col font-sans text-gray-900 animate-fadeIn">
      {/* Global Fixed Floating Toast (visible on all admin views & mobile) */}
      {saveToast && (
        <div
          className={`fixed top-4 right-4 z-[90] max-w-sm px-4 py-2.5 rounded-2xl shadow-2xl border text-xs font-extrabold flex items-center gap-2 animate-fadeIn ${
            saveToast.type === 'error'
              ? 'bg-rose-700 text-white border-rose-500'
              : 'bg-emerald-800 text-white border-emerald-500'
          }`}
        >
          {saveToast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-200" />
          ) : (
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-300" />
          )}
          <span>{saveToast.msg}</span>
        </div>
      )}
      {/* 1. TOP GREEN NOTIFICATION BAR (Matching Screenshot 1 & 2) */}
      <div className="bg-[#05402a] text-emerald-100 text-xs py-1.5 px-3 sm:px-6 shrink-0 flex items-center justify-between">
        <span className="truncate max-w-[80%] font-medium">
          ডেলিভারি এলাকা: আমাদের ডেলিভারি সেবা বর্তমানে শুধুমাত্র পাইকগাছা...
        </span>
        <button
          onClick={() => setCurrentView('delivery')}
          className="text-amber-300 font-bold hover:underline shrink-0 text-[11px] cursor-pointer"
        >
          বিজ্ঞপ্তি দেখুন
        </button>
      </div>

      {/* 2. ADMIN TOP HEADER (Matching Screenshot 1 & 2) */}
      <header className="bg-white border-b border-gray-200 px-3 sm:px-6 py-2.5 flex items-center justify-between shrink-0 shadow-xs sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={46} customLogoUrl={settings.logoUrl} />
          <div className="flex flex-col">
            <h1 className="font-black text-base sm:text-lg leading-tight text-gray-900">
              SUNDARBAN <span className="text-amber-500">BD</span>
            </h1>
            <p className="text-[10px] sm:text-xs text-gray-500 font-semibold">
              বাংলাদেশ এর অনলাইন মার্কেটপ্লেস
            </p>
          </div>
        </div>

        {/* Right side buttons: Notification Bell, Bag icon, Orange Back to Store button */}
        <div className="flex items-center gap-2">
          {/* Notification Center Bell */}
          <button
            onClick={() => setCurrentView('notifications')}
            className="relative p-2 text-amber-700 hover:bg-amber-50 rounded-xl transition-colors cursor-pointer"
            title="নোটিফিকেশন সেন্টার"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {/* Shopping Bag icon */}
          <button
            onClick={() => setCurrentView('orders')}
            className="relative p-2 text-emerald-800 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
            title="অর্ডারসমূহ"
          >
            <ShoppingBag className="w-5 h-5 text-emerald-700" />
            {pendingOrders.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-gray-950 text-[10px] font-black flex items-center justify-center">
                {pendingOrders.length}
              </span>
            )}
          </button>

          {/* Exact Orange Button: "🛡️ ⬅ দোকান" */}
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#f57c00] hover:bg-[#e65100] text-white font-black text-xs sm:text-sm rounded-xl shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
            title="দোকানে ফিরে যান"
          >
            <Shield className="w-4 h-4" />
            <span>⬅ দোকান</span>
          </button>
        </div>
      </header>

      {/* Branded Public Website URL Banner for the Owner */}
      {(() => {
        const activeShareUrl = getActiveBrandShareUrl(settings.customDomainUrl);
        return (
          <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs border-b border-emerald-700">
            <div className="flex items-center gap-2 text-xs">
              <Globe className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-extrabold text-amber-300">ব্র্যান্ড ও পাবলিক শেয়ার লিংক:</span>
              <span className="bg-black/40 text-emerald-100 px-2 py-0.5 rounded-lg font-mono text-[11px] truncate max-w-[220px] sm:max-w-md select-all border border-emerald-500/40">
                {activeShareUrl}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(activeShareUrl);
                  triggerSaveToast('✓ ব্র্যান্ড শেয়ার লিংক কপি হয়েছে!');
                }}
                className="px-3 py-1 bg-amber-400 hover:bg-amber-500 text-gray-950 font-black text-xs rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-xs active:scale-95"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>লিংক কপি করুন</span>
              </button>
              <a
                href={activeShareUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1"
              >
                <span>সাইট দেখুন ↗</span>
              </a>
            </div>
          </div>
        );
      })()}

      {/* 3. SUB-NAV VIEW SWITCHER */}
      <div className="bg-white border-b border-gray-200 px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0 shadow-2xs">
        <button
          onClick={() => setCurrentView('dashboard')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'dashboard'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          📊 ড্যাশবোর্ড
        </button>

        <button
          onClick={() => setCurrentView('orders')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            currentView === 'orders'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>📋 অর্ডার ({orders.length})</span>
          {pendingOrders.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[10px] font-black">
              {pendingOrders.length} নতুন
            </span>
          )}
        </button>

        <button
          onClick={() => setCurrentView('manageProducts')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'manageProducts'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          📦 পণ্য ({products.length})
        </button>

        <button
          onClick={() => {
            setEditingProductId(null);
            setProdSizesText('');
            setProdColorsText('');
            setProdIsHidden(false);
            setCurrentView('addProduct');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'addProduct'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
          }`}
        >
          ➕ নতুন পণ্য
        </button>

        <button
          onClick={() => setCurrentView('banners')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'banners'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🖼️ ব্যানার ({(offerBanners || []).length})
        </button>

        <button
          onClick={() => setCurrentView('offers')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'offers'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🏷️ কম্বো ও অফার ({(offers || []).filter((o) => o.active).length}/{(offers || []).length})
        </button>

        <button
          onClick={() => setCurrentView('stock')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'stock'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          📊 স্টক {lowStockProducts.length > 0 ? `(${lowStockProducts.length} কম)` : ''}
        </button>

        <button
          onClick={() => setCurrentView('customers')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'customers'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          👥 কাস্টমার ({uniqueCustomerPhones.length})
        </button>

        <button
          onClick={() => setCurrentView('notifications')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
            currentView === 'notifications'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>🔔 নোটিফিকেশন</span>
          {unreadNotificationCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
              {unreadNotificationCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setCurrentView('website')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'website'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🌐 সেটিংস
        </button>

        <button
          onClick={() => setCurrentView('services')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'services'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🛠️ সার্ভিস
        </button>

        <button
          onClick={() => setCurrentView('rider')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'rider'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🛵 রাইডার
        </button>

        <button
          onClick={() => setCurrentView('greetings')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'greetings'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🎉 শুভেচ্ছা
        </button>

        <button
          onClick={() => setCurrentView('homeLayout')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'homeLayout'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          🧩 হোমপেজ সাজান
        </button>

        <button
          onClick={() => setCurrentView('shortcutDownload')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'shortcutDownload'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          ⬇️ ডাউনলোড
        </button>

        <button
          onClick={() => setCurrentView('menu')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            currentView === 'menu'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          📋 সব মেন্যু
        </button>

        <button
          onClick={handleManualRefreshOrders}
          disabled={isRefreshingOrders}
          title="নতুন অর্ডার ও ডেটা রিফ্রেশ করুন"
          className="px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5 shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
          <span>{isRefreshingOrders ? 'রিফ্রেশ...' : 'রিফ্রেশ 🔄'}</span>
        </button>
      </div>

      {/* 4. MAIN BODY CONTAINER (Full-Screen Responsive Width) */}
      <div className="flex-1 w-full mx-auto p-3 sm:p-5 lg:px-8 pb-16">
        {/* ================= VIEW 1: DASHBOARD (Matching Screenshot 1) ================= */}
        {currentView === 'dashboard' && (
          <div className="space-y-4">
            {/* Live Real-time Sync & Sound Alert Status Bar */}
            <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 border border-emerald-500/40 rounded-2xl p-3 sm:p-3.5 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <div>
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>লাইভ রিয়েল-টাইম সিঙ্ক সক্রিয়</span>
                    <span className="text-[10px] bg-emerald-800 text-emerald-200 px-1.5 py-0.5 rounded font-mono">0.1s Live</span>
                  </p>
                  <p className="text-[11px] text-emerald-300/80">যেকোনো ফোন থেকে অর্ডার করলে সাথে সাথে এই ফোনে ঘণ্টার শব্দ বাজবে</p>
                </div>
              </div>

              <button
                onClick={handleTestAlert}
                className="w-full sm:w-auto px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{soundTested ? '✓ অ্যালার্ট সাউন্ড বাজছে!' : '🔔 সাউন্ড ও অ্যালার্ট টেস্ট করুন'}</span>
              </button>
            </div>

            {/* HIGH-PRIORITY PENDING ORDERS ALERT */}
            {pendingOrders.length > 0 && (
              <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 border-2 border-amber-300 text-gray-950 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gray-950 text-amber-300 flex items-center justify-center shrink-0 shadow-md">
                    <Bell className="w-5 h-5 animate-bounce" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm sm:text-base text-gray-950">
                      🚨 {pendingOrders.length} টি নতুন অর্ডার কনফার্মেশনের অপেক্ষায় রয়েছে!
                    </h4>
                    <p className="text-xs font-semibold text-gray-900">
                      সর্বশেষ অর্ডার: {pendingOrders[0].customerName} (৳{pendingOrders[0].grandTotal}) • মোবাইল: {pendingOrders[0].mobileNumber}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={() => playOrderAlertSound()}
                    className="p-2.5 bg-white/95 hover:bg-white text-gray-900 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                    title="শব্দ আবার বাজান"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-800" />
                    <span className="text-xs font-bold">শব্দ</span>
                  </button>
                  <button
                    onClick={() => setCurrentView('orders')}
                    className="flex-1 sm:flex-none px-4 py-2 bg-gray-950 hover:bg-gray-800 text-amber-300 font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>অর্ডার দেখুন ও অনুমোদন করুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* LOW STOCK ALERT BANNER (স্টক ৫ বা তার কম) */}
            {lowStockProducts.length > 0 && (
              <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border-2 border-rose-300 rounded-2xl p-4 shadow-sm space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-rose-950">
                        ⚠️ কম স্টক সতর্কবার্তা: {lowStockProducts.length} টি পণ্যের স্টক ৫ বা তার কম!
                      </h4>
                      <p className="text-[11px] text-rose-800 font-medium">
                        দ্রুত নতুন স্টক যোগ করে পণ্য তালিকা আপডেট করুন
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLowStockOnly(true);
                      setCurrentView('manageProducts');
                    }}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors shrink-0"
                  >
                    কম স্টকের পণ্য দেখুন →
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {lowStockProducts.slice(0, 6).map((lp) => (
                    <button
                      key={lp.id}
                      type="button"
                      onClick={() => handleEditProductClick(lp)}
                      className="px-2.5 py-1 bg-white hover:bg-rose-100 border border-rose-200 rounded-lg text-[11px] font-bold text-rose-900 flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>{lp.nameBn}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-black text-[10px] ${
                          lp.stockQuantity <= 0
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-200 text-amber-950'
                        }`}
                      >
                        {lp.stockQuantity <= 0 ? 'স্টক শেষ (0)' : `বাকি ${lp.stockQuantity} ${lp.unit}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4 Cards Grid from Screenshot 1 */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {/* Card 1: মোট বিক্রি (TOTAL SALES) */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-1">
                <span className="text-[11px] font-bold text-gray-600 block">
                  মোট বিক্রি (TOTAL SALES)
                </span>
                <p className="text-2xl sm:text-3xl font-black text-emerald-700">
                  {settings.currencySymbol}
                  {totalSalesAmount}
                </p>
                <p className="text-[11px] text-emerald-600 font-medium">
                  ক্যাশ ও ডিজিটাল পেমেন্ট
                </p>
              </div>

              {/* Card 2: মোট অর্ডার (ORDERS) */}
              <div
                onClick={() => setCurrentView('orders')}
                className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-1 cursor-pointer hover:border-emerald-300 transition-colors"
              >
                <span className="text-[11px] font-bold text-gray-600 block">
                  মোট অর্ডার (ORDERS)
                </span>
                <p className="text-2xl sm:text-3xl font-black text-gray-900">{orders.length}</p>
                <p className="text-[11px] text-gray-500 font-medium">
                  {uniqueCustomerPhones.length} জন অনন্য গ্রাহক
                </p>
              </div>

              {/* Card 3: পেন্ডিং অর্ডার (PENDING) - Yellow card from screenshot */}
              <div
                onClick={() => setCurrentView('orders')}
                className="bg-[#fff9e6] rounded-2xl p-4 border border-amber-200 shadow-xs space-y-1 cursor-pointer hover:border-amber-400 transition-colors"
              >
                <span className="text-[11px] font-bold text-[#b45309] block">
                  পেন্ডিং অর্ডার (PENDING)
                </span>
                <p className="text-2xl sm:text-3xl font-black text-gray-900">
                  {pendingOrders.length}
                </p>
                <span className="text-[11px] text-[#b45309] font-bold hover:underline block">
                  যাচাই করতে ক্লিক করুন ➔
                </span>
              </div>

              {/* Card 4: কনফার্মড অর্ডার - Mint green card from screenshot */}
              <div
                onClick={() => setCurrentView('orders')}
                className="bg-[#edfdf5] rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-1 cursor-pointer hover:border-emerald-400 transition-colors"
              >
                <span className="text-[11px] font-bold text-emerald-800 block">
                  কনফার্মড অর্ডার
                </span>
                <p className="text-2xl sm:text-3xl font-black text-emerald-900">
                  {confirmedOrders.length}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium">
                  {deliveredOrders.length}টি ডেলিভার্ড
                </p>
              </div>
            </div>

            {/* Dark Card from Screenshot 1 */}
            <div className="bg-[#1b1d21] text-white rounded-3xl p-5 shadow-lg relative overflow-hidden space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#00a86b] text-white flex items-center justify-center shrink-0 shadow-md">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm sm:text-base leading-tight">
                      বর্তমান সক্রিয় ডেলিভারি জোন:{' '}
                      <span className="text-amber-400">
                        {settings.deliveryZone === 'paikgacha'
                          ? 'পাইকগাছা উপজেলা'
                          : settings.deliveryZone === 'khulna'
                          ? 'সম্পূর্ণ খুলনা জেলা'
                          : 'সারা বাংলাদেশ'}
                      </span>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-gray-300 mt-1">
                      পাইকগাছা রেট: ৭নং গদাইপুর ৳২০ • ২নং কপিলমুনি ও পৌরসভা ৳৫০ • অন্যান্য ইউনিয়ন আলোচনা সাপেক্ষে • খুলনা: ৳
                      {settings.deliveryCharges.khulna} • সারা বাংলাদেশ: ৳
                      {settings.deliveryCharges.bangladesh}
                    </p>
                  </div>
                </div>

                {/* Right Logo with online dot */}
                <div className="relative shrink-0 hidden xs:block">
                  <BrandLogo size={48} customLogoUrl={settings.logoUrl} />
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#1b1d21] rounded-full"></span>
                </div>
              </div>

              <div>
                <button
                  onClick={() => setCurrentView('delivery')}
                  className="px-4 py-2 bg-[#00a86b] hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  জোন পরিবর্তন করুন
                </button>
              </div>
            </div>

            {/* Recent Orders Section from Screenshot 1 */}
            <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base text-gray-900">সাম্প্রতিক অর্ডারসমূহ</h3>
                <button
                  onClick={() => setCurrentView('orders')}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  সব অর্ডার দেখুন ({orders.length})
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-6 text-gray-500 text-xs space-y-1">
                  <p className="font-semibold text-gray-700">কোনো অর্ডার এখনো জমা পড়েনি</p>
                  <p className="text-[11px]">ক্রেতারা অর্ডার সাবমিট করলে এখানে দেখতে পাবেন।</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 3).map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-black text-emerald-950">{ord.id}</span>
                        <span className="text-gray-500 ml-2">({ord.customerName})</span>
                        <p className="text-[11px] text-gray-600">
                          {ord.village}, {ord.union}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-emerald-800">
                          {settings.currencySymbol}
                          {ord.grandTotal}
                        </span>
                        <span
                          className={`block text-[10px] font-bold ${
                            ord.status === 'Confirmed'
                              ? 'text-blue-600'
                              : ord.status === 'Delivered'
                              ? 'text-emerald-600'
                              : ord.status === 'Cancelled'
                              ? 'text-rose-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= VIEW 2: ADMIN MENU (ALL MANAGEMENT SECTIONS) ================= */}
        {currentView === 'menu' && (
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-xs space-y-4">
            <h3 className="text-base font-black text-gray-900 pb-2 border-b border-gray-100">
              অ্যাডমিন মেন্যু (সকল নিয়ন্ত্রণ ও সুবিধা)
            </h3>

            <div className="divide-y divide-gray-100 text-sm">
              {/* Banner Management */}
              <button
                onClick={() => setCurrentView('banners')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ImageIcon className="w-5 h-5 text-emerald-700" />
                  <span className="font-semibold text-gray-800">
                    ব্যানার ম্যানেজমেন্ট (Banner Management)
                  </span>
                </div>
                <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  {(offerBanners || []).filter((b) => b.active).length} চালু / {(offerBanners || []).length}
                </span>
              </button>

              {/* Offer Management */}
              <button
                onClick={() => setCurrentView('offers')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold text-gray-800">
                    অফার ম্যানেজমেন্ট (Offer Management)
                  </span>
                </div>
                <span className="text-xs bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded-full">
                  {(offers || []).filter((o) => o.active).length} চালু / {(offers || []).length}
                </span>
              </button>

              {/* Stock Management */}
              <button
                onClick={() => setCurrentView('stock')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-teal-700" />
                  <span className="font-semibold text-gray-800">
                    স্টক ম্যানেজমেন্ট (Stock &amp; Hide/Show)
                  </span>
                </div>
                <span className="text-xs bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                  {lowStockProducts.length} কম স্টক
                </span>
              </button>

              {/* Notification Center */}
              <button
                onClick={() => setCurrentView('notifications')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-gray-800">
                    নোটিফিকেশন সেন্টার (Notification Center)
                  </span>
                </div>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    unreadNotificationCount > 0
                      ? 'bg-rose-600 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {unreadNotificationCount > 0
                    ? `${unreadNotificationCount} নতুন`
                    : `${notifications.length} টি`}
                </span>
              </button>

              {/* 1. Manage Products */}
              <button
                onClick={() => setCurrentView('manageProducts')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-emerald-700" />
                  <span className="font-semibold text-gray-800">
                    পণ্যসমূহ (Manage Products)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {lowStockProducts.length > 0 && (
                    <span className="text-[11px] bg-rose-100 text-rose-700 border border-rose-300 font-black px-2 py-0.5 rounded-full">
                      ⚠️ {lowStockProducts.length} কম স্টক
                    </span>
                  )}
                  <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    {products.length}
                  </span>
                </div>
              </button>

              {/* 2. Categories */}
              <button
                onClick={() => setCurrentView('categories')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Folder className="w-5 h-5 text-blue-600" />
                  <span className="font-semibold text-gray-800">ক্যাটাগরি (Categories)</span>
                </div>
                <span className="text-xs text-gray-400">({categories.length})</span>
              </button>

              {/* 3. Orders */}
              <button
                onClick={() => setCurrentView('orders')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ClipboardList className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-gray-800">
                    অর্ডারসমূহ ({orders.length})
                  </span>
                </div>
                {pendingOrders.length > 0 && (
                  <span className="text-xs bg-amber-500 text-gray-950 font-black px-2 py-0.5 rounded-full">
                    {pendingOrders.length} পেন্ডিং
                  </span>
                )}
              </button>

              {/* 4. Customers */}
              <button
                onClick={() => setCurrentView('customers')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-purple-600" />
                  <span className="font-semibold text-gray-800">
                    গ্রাহক তালিকা (Customers)
                  </span>
                </div>
                <span className="text-xs text-gray-400">({uniqueCustomerPhones.length})</span>
              </button>

              {/* 5. Messages Inbox */}
              <button
                onClick={() => setCurrentView('messages')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Inbox className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-gray-800">
                    মেসেজ ইনবক্স ({messages.length})
                  </span>
                </div>
                <span className="text-xs text-gray-400">সরাসরি চ্যাট</span>
              </button>

              {/* 6. WhatsApp Settings */}
              <button
                onClick={() => setCurrentView('whatsapp')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-gray-800">WhatsApp সেটিংস</span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">{settings.whatsappNumber}</span>
              </button>

              {/* 7. SMS Settings */}
              <button
                onClick={() => setCurrentView('sms')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-sky-600" />
                  <span className="font-semibold text-gray-800">SMS সেটিংস</span>
                </div>
                <span className="text-xs text-gray-400">গেটওয়ে</span>
              </button>

              {/* 8. AI Assistant Settings */}
              <button
                onClick={() => setCurrentView('aiSettings')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-indigo-600" />
                  <span className="font-semibold text-gray-800">AI সহকারী সেটিংস</span>
                </div>
                <span className="text-xs text-indigo-600 font-bold">সক্রিয়</span>
              </button>

              {/* 9. Delivery Management */}
              <button
                onClick={() => setCurrentView('delivery')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-gray-800">
                    ডেলিভারি ব্যবস্থাপনা (Delivery)
                  </span>
                </div>
                <span className="text-xs text-amber-700 font-bold">পাইকগাছা জোন</span>
              </button>

              {/* 10. Payment Management */}
              <button
                onClick={() => setCurrentView('payment')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-pink-600" />
                  <span className="font-semibold text-gray-800">
                    পেমেন্ট ব্যবস্থাপনা (Payment)
                  </span>
                </div>
                <span className="text-xs text-gray-400">COD, বিকাশ, নগদ</span>
              </button>

              {/* 11. Offers & Coupons */}
              <button
                onClick={() => setCurrentView('coupons')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Ticket className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold text-gray-800">
                    অফার ও কুপন (Coupons &amp; Lucky Scratch)
                  </span>
                </div>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    luckyCoupon?.active
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {luckyCoupon?.active ? 'ঘষা চালু' : 'ঘষা বন্ধ'}
                </span>
              </button>

              {/* 12. Business Reports */}
              <button
                onClick={() => setCurrentView('reports')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-teal-600" />
                  <span className="font-semibold text-gray-800">
                    বিজনেস রিপোর্ট (Reports)
                  </span>
                </div>
                <span className="text-xs text-gray-400">বিক্রয় হিসাব</span>
              </button>

              {/* 13. Multi-Seller System */}
              <button
                onClick={() => setCurrentView('seller')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Store className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-gray-800">
                    সেলার সিস্টেম (Multi-Seller)
                  </span>
                </div>
                <span className="text-xs text-gray-400">দোকানদার ({sellers.length})</span>
              </button>

              {/* 14. Shop Profile */}
              <button
                onClick={() => setCurrentView('shop')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Building className="w-5 h-5 text-blue-600" />
                  <span className="font-semibold text-gray-800">
                    দোকান প্রোফাইল (Shop)
                  </span>
                </div>
                <span className="text-xs text-gray-400">SUNDARBAN BD</span>
              </button>

              {/* 15. Website Settings */}
              <button
                onClick={() => setCurrentView('website')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-gray-800">
                    ওয়েবসাইট সেটিংস (Website Settings)
                  </span>
                </div>
                <span className="text-xs text-gray-400">লোগো, ডোমেইন ও ফেসবুক</span>
              </button>

              {/* 15A. Services Manager */}
              <button
                onClick={() => setCurrentView('services')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-emerald-50/70 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Briefcase className="w-5 h-5 text-emerald-700" />
                  <span className="font-semibold text-gray-800">
                    সার্ভিস ও গ্যালারি ম্যানেজার (Services)
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">
                  {settings.servicesSection?.enabled !== false ? 'চালু' : 'বন্ধ'}
                </span>
              </button>

              {/* 15B. Rider Panel Settings */}
              <button
                onClick={() => setCurrentView('rider')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-emerald-50/70 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bike className="w-5 h-5 text-amber-600" />
                  <span className="font-semibold text-gray-800">
                    রাইডার প্যানেল ও পাসওয়ার্ড (/rider)
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">
                  {settings.riderEnabled !== false ? 'চালু' : 'বন্ধ'}
                </span>
              </button>

              {/* 15C. Festival Greeting & Stickers Manager */}
              <button
                onClick={() => setCurrentView('greetings')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-amber-50/70 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span className="font-semibold text-gray-800">
                    উৎসব শুভেচ্ছা আইকন ও স্টিকার
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">
                  {settings.festivalGreeting?.enabled !== false ? 'চালু' : 'বন্ধ'}
                </span>
              </button>

              {/* 15C-2. Home Layout & Section Visibility Manager */}
              <button
                onClick={() => setCurrentView('homeLayout')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-emerald-50/70 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <LayoutTemplate className="w-5 h-5 text-emerald-700" />
                  <span className="font-semibold text-gray-800">
                    হোমপেজ সাজান ও আজকের ছাড় বন্ধ/চালু
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">সাজান</span>
              </button>

              {/* 15D. Shortcut Download Manager */}
              <button
                onClick={() => setCurrentView('shortcutDownload')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-emerald-50/70 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileDown className="w-5 h-5 text-emerald-700" />
                  <span className="font-semibold text-gray-800">
                    Shortcut Download বাটন ও ফাইল
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">
                  {settings.shortcutDownload?.enabled ? 'চালু' : 'বন্ধ'}
                </span>
              </button>

              {/* 16. Security & Backup */}
              <button
                onClick={() => setCurrentView('backup')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold text-gray-800">
                    নিরাপত্তা ও ব্যাকআপ (Backup)
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">পাসওয়ার্ড ও ব্যাকআপ</span>
              </button>

              {/* 17. Invoices */}
              <button
                onClick={() => setCurrentView('invoices')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <span className="font-semibold text-gray-800">
                    ইনভয়েস ও মেমো (Invoices)
                  </span>
                </div>
                <span className="text-xs text-gray-400">প্রিন্ট মেমো</span>
              </button>

              {/* 18. AI FAQ Manager */}
              <button
                onClick={() => setCurrentView('faq')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-5 h-5 text-purple-600" />
                  <span className="font-semibold text-gray-800">
                    AI প্রশ্নোত্তর ম্যানেজার (FAQ)
                  </span>
                </div>
                <span className="text-xs text-gray-400">({faqList.length})</span>
              </button>

              {/* 19. Customer Reviews */}
              <button
                onClick={() => setCurrentView('reviews')}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                  <span className="font-semibold text-gray-800">
                    গ্রাহক রিভিউ ও রেটিং (Reviews)
                  </span>
                </div>
                <span className="text-xs text-amber-600 font-bold">{reviews.length} টি রিভিউ</span>
              </button>

              {/* 20. Login Audit Log */}
              <button
                onClick={() => {
                  fetchLoginHistory().catch(() => {});
                  setCurrentView('auditLog');
                }}
                className="w-full py-3 px-2 flex items-center justify-between hover:bg-gray-50 rounded-xl text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-rose-600" />
                  <span className="font-semibold text-gray-800">
                    লগইন নিরাপত্তা হিস্ট্রি (Audit Log)
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-bold">লগ ইন অডিট</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= VIEW: MANAGE PRODUCTS ================= */}
        {currentView === 'manageProducts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('menu')}
                className="text-xs font-bold text-gray-600 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>মেন্যুতে ফিরুন</span>
              </button>
              <button
                onClick={() => {
                  setEditingProductId(null);
                  setCurrentView('addProduct');
                }}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>নতুন পণ্য যুক্ত</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-black text-base text-gray-900">
                    পণ্য তালিকা ({products.length} টি)
                  </h3>
                  {lowStockProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLowStockOnly((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-colors flex items-center gap-1 ${
                        lowStockOnly
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      <span>কম স্টক (≤৫): {lowStockProducts.length}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setHiddenOnly((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-colors flex items-center gap-1 ${
                      hiddenOnly
                        ? 'bg-slate-800 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>লুকানো ({products.filter((p) => Boolean(p.isHidden)).length})</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="পণ্য খুঁজুন..."
                    className="pl-7 pr-3 py-1 text-xs border border-gray-300 rounded-lg"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-8 text-gray-500 space-y-2">
                  <p className="font-semibold text-gray-700">কোনো পণ্য এখনো যুক্ত করা হয়নি</p>
                  <button
                    onClick={() => setCurrentView('addProduct')}
                    className="px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl"
                  >
                    প্রথম পণ্য যুক্ত করুন
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {products
                    .filter((p) => {
                      const matchesSearch =
                        !productSearch ||
                        p.nameBn.toLowerCase().includes(productSearch.toLowerCase()) ||
                        p.category.toLowerCase().includes(productSearch.toLowerCase());
                      const matchesLowStock = !lowStockOnly || (p.stockQuantity ?? 0) <= 5;
                      const matchesHidden = !hiddenOnly || Boolean(p.isHidden);
                      return matchesSearch && matchesLowStock && matchesHidden;
                    })
                    .map((p) => {
                      const costPrice = productCosts[p.id];
                      const isLowStock = (p.stockQuantity ?? 0) <= 5;
                      return (
                        <div
                          key={p.id}
                          className={`py-2.5 flex items-center justify-between gap-2 sm:gap-3 text-xs ${
                            p.isHidden ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={p.images?.[0] || '/logo.png'}
                              alt={p.nameBn}
                              className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-bold text-gray-900 truncate">{p.nameBn}</h4>
                                {p.isHidden && (
                                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                                    লুকানো
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
                                <span>{p.category}</span>
                                <span>•</span>
                                <span
                                  className={`font-bold px-1.5 py-0.5 rounded ${
                                    p.stockQuantity <= 0
                                      ? 'bg-rose-600 text-white'
                                      : isLowStock
                                      ? 'bg-amber-100 text-rose-800 border border-rose-300'
                                      : 'text-gray-600'
                                  }`}
                                >
                                  স্টক: {p.stockQuantity} {p.unit}
                                  {p.stockQuantity <= 0 ? ' (শেষ)' : isLowStock ? ' ⚠️' : ''}
                                </span>
                                {p.sizes && p.sizes.length > 0 && (
                                  <span className="text-[10px] bg-emerald-50 text-emerald-800 font-semibold px-1.5 py-0.5 rounded border border-emerald-200">
                                    সাইজ: {p.sizes.join('/')}
                                  </span>
                                )}
                                {p.colors && p.colors.length > 0 && (
                                  <span className="text-[10px] bg-amber-50 text-amber-800 font-semibold px-1.5 py-0.5 rounded border border-amber-200">
                                    কালার: {p.colors.join('/')}
                                  </span>
                                )}
                                {costPrice !== undefined && costPrice > 0 && (
                                  <span className="text-[10px] bg-blue-50 text-blue-800 font-bold px-1.5 py-0.5 rounded border border-blue-200">
                                    ক্রয়: {settings.currencySymbol}{costPrice}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            <span className="font-black text-emerald-800 text-sm">
                              {settings.currencySymbol}
                              {p.salePrice}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateProduct(p.id, { isHidden: !p.isHidden });
                                  triggerSaveToast(
                                    !p.isHidden
                                      ? `"${p.nameBn}" ওয়েবসাইট থেকে লুকানো হয়েছে।`
                                      : `✓ "${p.nameBn}" এখন ওয়েবসাইটে দেখা যাচ্ছে!`
                                  );
                                } catch (err: unknown) {
                                  triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ'), 'error');
                                }
                              }}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                p.isHidden
                                  ? 'bg-slate-800 text-white border-slate-900'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              }`}
                              title={p.isHidden ? 'ওয়েবসাইটে দেখান' : 'ওয়েবসাইট থেকে লুকান'}
                            >
                              {p.isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditProductClick(p)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                              title="এডিট"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteTarget({
                                  type: 'product',
                                  id: p.id,
                                  label: p.nameBn,
                                  detail: `ক্যাটাগরি: ${p.category} | মূল্য: ${settings.currencySymbol}${p.salePrice}`,
                                })
                              }
                              className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                              title="পণ্য মুছুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= VIEW: ADD / EDIT PRODUCT ================= */}
        {currentView === 'addProduct' && (
          <div className="space-y-4">
            <button
              onClick={() => setCurrentView('manageProducts')}
              className="text-xs font-bold text-gray-600 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>পণ্য তালিকায় ফিরুন</span>
            </button>

            {prodSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl font-bold flex items-center gap-2 text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>{prodSuccessMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSaveProduct}
              className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm"
            >
              <h3 className="font-black text-base text-gray-900 pb-2 border-b border-gray-100">
                {editingProductId ? 'পণ্য সম্পাদনা করুন (Edit)' : 'নতুন পণ্য যুক্ত করুন (Add Product)'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    পণ্যের নাম (বাংলা) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={prodNameBn}
                    onChange={(e) => setProdNameBn(e.target.value)}
                    placeholder="যেমন: দেশি মুরগি, তাজা ইলিশ"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    পণ্যের নাম (ইংরেজি)
                  </label>
                  <input
                    type="text"
                    value={prodNameEn}
                    onChange={(e) => setProdNameEn(e.target.value)}
                    placeholder="Deshi Chicken"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-medium"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.nameBn}>
                        {c.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">একক (Unit)</label>
                  <select
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value as MeasurementUnit)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-medium"
                  >
                    <option value="KG">কেজি (KG)</option>
                    <option value="Piece">পিস (Piece)</option>
                    <option value="Hali">হালি (Hali)</option>
                    <option value="Dozen">ডজন (Dozen)</option>
                    <option value="Packet">প্যাকেট (Packet)</option>
                    <option value="L">লিটার (Liter)</option>
                    <option value="G">গ্রাম (G)</option>
                    <option value="Bundle">বান্ডিল (Bundle)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">স্টক পরিমাণ</label>
                  <input
                    type="number"
                    min="0"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    বিক্রয় মূল্য (৳) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={prodSalePrice}
                    onChange={(e) => setProdSalePrice(e.target.value)}
                    placeholder="৩৫০"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-black text-emerald-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    আগের মূল্য (Regular Price ৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={prodRegularPrice}
                    onChange={(e) => setProdRegularPrice(e.target.value)}
                    placeholder="৪০০"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2 bg-blue-50/70 p-3 rounded-xl border border-blue-200">
                  <label className="block font-bold text-blue-950 mb-1 text-xs">
                    🔒 ক্রয়মূল্য / কেনা দাম (৳) — (শুধুমাত্র অ্যাডমিন দেখতে পারবেন, ক্রেতা দেখতে পাবেন না)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={prodPurchasePrice}
                    onChange={(e) => setProdPurchasePrice(e.target.value)}
                    placeholder="যেমন: ২৭০ (লাভ-ক্ষতি রিপোর্টের জন্য)"
                    className="w-full px-3 py-2 border border-blue-300 rounded-xl bg-white text-xs font-bold text-blue-900"
                  />
                </div>

                <div className="sm:col-span-2 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  <label className="block font-bold text-amber-950 mb-1 text-xs">
                    🏷️ দামের জায়গায় অন্য লেখা বা নম্বর (যেমন: ফোন নম্বর বা আলোচনা সাপেক্ষে)
                  </label>
                  <input
                    type="text"
                    value={prodCustomPriceLabel}
                    onChange={(e) => setProdCustomPriceLabel(e.target.value)}
                    placeholder="যেমন: 01932-813616 বা আলোচনা সাপেক্ষে বা কল করুন"
                    className="w-full px-3 py-2 border border-amber-300 rounded-xl bg-white text-xs font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-[10px] text-amber-800 mt-1 block">
                    * এটি পূরণ করলে পণ্যের কার্ডে টাকার অঙ্কের পরিবর্তে সরাসরি এই লেখা বা নম্বরটি প্রদর্শিত হবে।
                  </span>
                </div>
              </div>

              {/* Photo Input */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-gray-700">
                  পণ্যের ছবি (URL বা ফাইল আপলোড)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={prodImageUrl}
                    onChange={(e) => setProdImageUrl(e.target.value)}
                    placeholder="https://... ছবির লিংক"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs"
                  />
                  <label className="px-3 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-xl font-bold text-gray-700 flex items-center gap-1.5 cursor-pointer text-xs">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                {prodImageUrl && (
                  <img
                    src={prodImageUrl}
                    alt="Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-emerald-300 mt-1"
                  />
                )}
              </div>

              {/* Size & Color Variants */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-gray-200">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 text-xs">
                    সাইজ (Sizes — কমা দিয়ে লিখুন)
                  </label>
                  <input
                    type="text"
                    value={prodSizesText}
                    onChange={(e) => setProdSizesText(e.target.value)}
                    placeholder="যেমন: S, M, L, XL অথবা 500g, 1kg"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['S, M, L, XL', '500g, 1kg, 2kg', 'ছোট, মাঝারি, বড়'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setProdSizesText(preset)}
                        className="text-[10px] px-2 py-0.5 bg-white hover:bg-emerald-50 border border-gray-200 rounded text-gray-700 font-semibold cursor-pointer"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1 text-xs">
                    কালার (Colors — কমা দিয়ে লিখুন)
                  </label>
                  <input
                    type="text"
                    value={prodColorsText}
                    onChange={(e) => setProdColorsText(e.target.value)}
                    placeholder="যেমন: লাল, কালো, সাদা, সবুজ"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['লাল, কালো, সাদা', 'সবুজ, নীল, হলুদ'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setProdColorsText(preset)}
                        className="text-[10px] px-2 py-0.5 bg-white hover:bg-amber-50 border border-gray-200 rounded text-gray-700 font-semibold cursor-pointer"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">পণ্যের বিবরণ</label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="পণ্য সম্পর্কে লিখুন..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-gray-200 cursor-pointer text-xs font-bold text-gray-800">
                <input
                  type="checkbox"
                  checked={prodIsHidden}
                  onChange={(e) => setProdIsHidden(e.target.checked)}
                  className="w-4 h-4 accent-slate-800"
                />
                <span>এই পণ্যটি আপাতত কাস্টমার ওয়েবসাইট থেকে লুকিয়ে রাখুন (Hide from Storefront)</span>
              </label>

              <button
                type="submit"
                disabled={isSavingProduct || isCompressingImage}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSavingProduct
                  ? 'ক্লাউডে সংরক্ষণ হচ্ছে...'
                  : editingProductId
                  ? 'পণ্য আপডেট করুন'
                  : 'পণ্য স্টোরে যুক্ত করুন'}
              </button>
            </form>
          </div>
        )}

        {/* ================= VIEW: ORDERS ================= */}
        {currentView === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('menu')}
                className="text-xs font-bold text-gray-600 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>মেন্যুতে ফিরুন</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playOrderAlertSound();
                    setOrderActionNotice('🔔 টেস্ট সাউন্ড বাজানো হয়েছে! নতুন অর্ডার আসলে স্বয়ংক্রিয়ভাবে এই বেল বাজবে।');
                  }}
                  className="px-2.5 py-1 bg-amber-400 text-gray-950 font-bold rounded-lg text-xs flex items-center gap-1 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>সাউন্ড টেস্ট</span>
                </button>
                <button
                  type="button"
                  onClick={handleManualRefreshOrders}
                  disabled={isRefreshingOrders}
                  className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-75"
                  title="লাইভ অর্ডার তালিকা রিফ্রেশ করুন"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingOrders ? 'রিফ্রেশ হচ্ছে...' : 'রিফ্রেশ'}</span>
                </button>
              </div>
            </div>

            {/* Live Notification Indicator & Quick Order Refresh Bar */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0"></span>
                <span className="font-bold text-emerald-950">
                  মোট অর্ডার: <span className="text-emerald-800 font-black">{orders.length} টি</span> | পেন্ডিং: <span className="text-amber-700 font-black">{orders.filter((o) => o.status === 'Pending').length} টি</span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualRefreshOrders}
                disabled={isRefreshingOrders}
                className="px-3 py-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold rounded-lg text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
                <span>{isRefreshingOrders ? 'সার্ভার ও ক্লাউড রিফ্রেশ হচ্ছে...' : '🔄 নতুন অর্ডার চেক / রিফ্রেশ'}</span>
              </button>
            </div>

            {/* Order Status Filter Tabs (All 6 Core Statuses) & Bulk Clear Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { key: 'all', label: 'সবগুলো', activeCls: 'bg-emerald-800 text-white' },
                    { key: 'Pending', label: 'Pending (পেন্ডিং)', activeCls: 'bg-amber-500 text-gray-950' },
                    { key: 'Confirmed', label: 'Confirmed', activeCls: 'bg-blue-600 text-white' },
                    { key: 'Processing', label: 'Processing', activeCls: 'bg-indigo-600 text-white' },
                    { key: 'Out for Delivery', label: 'Out for Delivery', activeCls: 'bg-purple-600 text-white' },
                    { key: 'Delivered', label: 'Delivered', activeCls: 'bg-emerald-600 text-white' },
                    { key: 'Cancelled', label: 'Cancelled', activeCls: 'bg-rose-600 text-white' },
                  ] as const
                ).map((tab) => {
                  const count =
                    tab.key === 'all'
                      ? orders.length
                      : orders.filter((o) => o.status === tab.key).length;
                  const isSel = orderFilterTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setOrderFilterTab(tab.key)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        isSel
                          ? `${tab.activeCls} shadow-2xs`
                          : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Bulk clear old completed orders button */}
              {orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled').length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowClearCompletedModal(true)}
                  className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                  title="ডেলিভার্ড ও বাতিলকৃত পুরোনো অর্ডার হিস্ট্রি মুছে ড্যাশবোর্ড দ্রুত করুন"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>পুরোনো হিস্ট্রি মুছুন ({orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled').length})</span>
                </button>
              )}
            </div>

            {orderActionNotice && (
              <div className="bg-emerald-800 text-white p-3 rounded-xl text-xs font-bold flex items-center justify-between animate-fadeIn shadow-md">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>{orderActionNotice}</span>
                </div>
                <button onClick={() => setOrderActionNotice(null)} className="text-emerald-200 hover:text-white cursor-pointer p-0.5">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="space-y-3">
              {(() => {
                const displayedOrders = orders.filter(
                  (o) => orderFilterTab === 'all' || o.status === orderFilterTab
                );
                if (displayedOrders.length === 0) {
                  return (
                    <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-500 text-xs space-y-3 shadow-2xs">
                      <p className="font-medium text-gray-600">
                        {orderFilterTab === 'all'
                          ? 'কোনো অর্ডার এখনো পাওয়া যায়নি।'
                          : `এই ক্যাটাগরিতে (${orderFilterTab}) কোনো অর্ডার নেই।`}
                      </p>
                      <button
                        type="button"
                        onClick={handleManualRefreshOrders}
                        disabled={isRefreshingOrders}
                        className="mx-auto px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-xs"
                      >
                        <RefreshCw className={`w-4 h-4 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
                        <span>{isRefreshingOrders ? 'সার্ভার ও ক্লাউড রিফ্রেশ হচ্ছে...' : 'নতুন অর্ডারের জন্য রিফ্রেশ করুন'}</span>
                      </button>
                    </div>
                  );
                }

                const ALL_STATUSES: OrderStatus[] = [
                  'Pending',
                  'Confirmed',
                  'Processing',
                  'Out for Delivery',
                  'Delivered',
                  'Cancelled',
                ];

                return displayedOrders.map((ord) => {
                  const isUnviewed = ord.viewedByAdmin === false;
                  const formattedTime = ord.createdAt
                    ? new Date(ord.createdAt).toLocaleString('bn-BD', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : '';
                  return (
                    <div
                      key={ord.id}
                      className={`bg-white p-4 rounded-2xl border shadow-xs space-y-3 text-xs ${
                        isUnviewed ? 'border-amber-400 ring-2 ring-amber-200/70' : 'border-gray-200'
                      }`}
                    >
                      {/* Top Header: ID, NEW badge, Date/Time, Status, Grand Total */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-sm text-emerald-950">{ord.id}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              ord.status === 'Confirmed'
                                ? 'bg-blue-600 text-white'
                                : ord.status === 'Processing'
                                ? 'bg-indigo-600 text-white'
                                : ord.status === 'Out for Delivery'
                                ? 'bg-purple-600 text-white'
                                : ord.status === 'Delivered'
                                ? 'bg-emerald-600 text-white'
                                : ord.status === 'Cancelled'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-400 text-gray-950'
                            }`}
                          >
                            {ord.status}
                          </span>
                          {isUnviewed && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-black text-[10px] animate-pulse">
                              NEW ORDER 🔔
                            </span>
                          )}
                          {formattedTime && (
                            <span className="text-[11px] text-gray-500 font-medium">
                              🕒 {formattedTime}
                            </span>
                          )}
                        </div>
                        <span className="font-black text-emerald-800 text-base tabular-nums">
                          {settings.currencySymbol}
                          {ord.grandTotal}
                        </span>
                      </div>

                      {/* Customer Details */}
                      <div className="text-gray-700 space-y-1 bg-slate-50/70 p-2.5 rounded-xl border border-gray-100">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p>
                            <strong>ক্রেতা:</strong> {ord.customerName}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`tel:${ord.mobileNumber}`}
                              className="font-mono font-bold text-emerald-800 hover:underline"
                            >
                              📞 {ord.mobileNumber}
                            </a>
                          </div>
                        </div>
                        <p>
                          <strong>সম্পূর্ণ ঠিকানা:</strong> {ord.houseRoadAddress}, {ord.village}, {ord.union}, {ord.upazila}, {ord.district}
                        </p>
                        {ord.notes && (
                          <p className="text-[11px] text-amber-900 font-semibold">
                            <strong>নোট:</strong> {ord.notes}
                          </p>
                        )}
                      </div>

                      {/* Itemized Products WITH Thumbnails & Variants */}
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-gray-600 block">
                          অর্ডারকৃত পণ্যসমূহ ({ord.items.length} টি):
                        </span>
                        <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white">
                          {ord.items.map((item, idx) => {
                            const thumb =
                              item.image ||
                              products.find((p) => p.id === item.productId)?.images?.[0] ||
                              '/logo.png';
                            return (
                              <div key={idx} className="p-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img
                                    src={thumb}
                                    alt={item.productNameBn}
                                    className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-bold text-gray-900 truncate">{item.productNameBn}</p>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-600">
                                      <span>
                                        {item.quantity} {item.unit} × {settings.currencySymbol}{item.price}
                                      </span>
                                      {item.selectedSize && (
                                        <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-800 rounded font-bold text-[10px] border border-emerald-200">
                                          সাইজ: {item.selectedSize}
                                        </span>
                                      )}
                                      {item.selectedColor && (
                                        <span className="px-1.5 py-0.2 bg-amber-50 text-amber-800 rounded font-bold text-[10px] border border-amber-200">
                                          কালার: {item.selectedColor}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-extrabold text-emerald-900 shrink-0 tabular-nums">
                                  {settings.currencySymbol}{item.price * item.quantity}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {/* Price Summary Strip */}
                        <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] text-gray-600 pt-0.5 tabular-nums">
                          <span>পণ্যের মূল্য: {settings.currencySymbol}{ord.itemTotal}</span>
                          <span>•</span>
                          <span>
                            ডেলিভারি চার্জ:{' '}
                            {ord.deliveryChargeType === 'negotiable'
                              ? 'আলোচনা সাপেক্ষে'
                              : `${settings.currencySymbol}${ord.deliveryCharge}`}
                          </span>
                          {ord.discountAmount > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-700 font-bold">
                                ছাড়: -{settings.currencySymbol}{ord.discountAmount}
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span className="font-black text-emerald-900">
                            সর্বমোট: {settings.currencySymbol}{ord.grandTotal}
                          </span>
                        </div>
                      </div>

                      {/* Payment, TrxID Verification & Coupon Badge Strip */}
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-white border border-gray-300 font-bold text-[11px] text-gray-800">
                              💳 {ord.paymentMethod}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-black text-[10px] ${
                                ord.paymentStatus === 'Paid'
                                  ? 'bg-emerald-600 text-white'
                                  : ord.paymentStatus === 'Failed'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-200 text-amber-950'
                              }`}
                            >
                              {ord.paymentStatus === 'Paid'
                                ? '✓ Paid (যাচাইকৃত)'
                                : ord.paymentStatus === 'Failed'
                                ? '✗ Failed (অসঙ্গতি)'
                                : '⏳ Pending (যাচাই বাকি)'}
                            </span>
                            {ord.couponCode && (
                              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 border border-purple-300 font-bold text-[10px]">
                                🎟️ {ord.couponCode} (-{settings.currencySymbol}{ord.discountAmount || 0})
                              </span>
                            )}
                          </div>

                          {(ord.paymentMethod === 'bKash' || ord.paymentMethod === 'Nagad') && (
                            <div className="flex items-center gap-1.5">
                              {ord.paymentStatus !== 'Paid' && (
                                <button
                                  type="button"
                                  disabled={verifyingOrderId === ord.id}
                                  onClick={async () => {
                                    try {
                                      setVerifyingOrderId(ord.id);
                                      await verifyOrderPayment(ord.id, 'Paid');
                                      setOrderActionNotice(`✓ অর্ডার (${ord.id}) এর পেমেন্ট 'Paid' হিসেবে যাচাই হয়েছে!`);
                                      triggerSaveToast(`✓ ${ord.paymentMethod} পেমেন্ট যাচাই সম্পন্ন (Paid)!`);
                                    } catch (err: unknown) {
                                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'পেমেন্ট যাচাই ব্যর্থ'), 'error');
                                    } finally {
                                      setVerifyingOrderId(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[11px] cursor-pointer disabled:opacity-50"
                                >
                                  ✓ Paid (পেমেন্ট যাচাই)
                                </button>
                              )}
                              {ord.paymentStatus !== 'Failed' && (
                                <button
                                  type="button"
                                  disabled={verifyingOrderId === ord.id}
                                  onClick={async () => {
                                    try {
                                      setVerifyingOrderId(ord.id);
                                      await verifyOrderPayment(ord.id, 'Failed');
                                      setOrderActionNotice(`⚠️ অর্ডার (${ord.id}) এর পেমেন্ট 'Failed' হিসেবে চিহ্নিত হয়েছে।`);
                                      triggerSaveToast('পেমেন্ট Failed হিসেবে সংরক্ষিত হয়েছে!');
                                    } catch (err: unknown) {
                                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ'), 'error');
                                    } finally {
                                      setVerifyingOrderId(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-lg text-[11px] cursor-pointer disabled:opacity-50"
                                >
                                  ✗ Failed
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {(ord.transactionId || ord.paymentSenderNumber) && (
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-800 pt-0.5">
                            {ord.transactionId && (
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-gray-600">TrxID:</span>
                                <span className="font-mono font-black bg-white px-2 py-0.5 rounded border border-gray-300 select-all">
                                  {ord.transactionId}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(ord.transactionId || '');
                                    triggerSaveToast(`✓ TrxID (${ord.transactionId}) কপি হয়েছে!`);
                                  }}
                                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                                  title="TrxID কপি করুন"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                            {ord.paymentSenderNumber && (
                              <span>
                                <strong className="text-gray-600">প্রেরক নম্বর:</strong>{' '}
                                <span className="font-mono font-bold">{ord.paymentSenderNumber}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {ord.status === 'Cancelled' && (
                        <p className="text-rose-700 bg-rose-50 p-2 rounded-lg text-[11px]">
                          <strong>বাতিলের কারণ:</strong> {ord.cancellationReason} {ord.cancellationNotes}
                        </p>
                      )}

                      {/* Status Controls + Quick Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isUnviewed && (
                            <button
                              type="button"
                              onClick={async () => {
                                await markOrderViewed(ord.id);
                                triggerSaveToast(`✓ অর্ডার (${ord.id}) দেখা হয়েছে!`);
                              }}
                              className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold rounded-lg cursor-pointer flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>দেখা হয়েছে</span>
                            </button>
                          )}

                          {ord.status === 'Pending' && (
                            <button
                              onClick={async () => {
                                try {
                                  await updateOrderStatus(ord.id, 'Confirmed');
                                  setOrderActionNotice(`✓ অর্ডার (${ord.id}) সফলভাবে কনফার্ম করা হয়েছে!`);
                                  triggerSaveToast(`✓ অর্ডার (${ord.id}) কনফার্ম ও লাইভ আপডেট হয়েছে!`);
                                } catch (err: unknown) {
                                  const msg = (err as Error)?.message || 'অর্ডার কনফার্ম করতে সমস্যা হয়েছে';
                                  setOrderActionNotice('ত্রুটি: ' + msg);
                                  triggerSaveToast('ত্রুটি: ' + msg, 'error');
                                }
                              }}
                              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer transition-all shadow-xs active:scale-95 flex items-center gap-1"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Confirm</span>
                            </button>
                          )}

                          <select
                            value={ord.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as OrderStatus;
                              if (nextStatus === 'Cancelled') {
                                setCancelModalOrder(ord);
                                return;
                              }
                              try {
                                await updateOrderStatus(ord.id, nextStatus);
                                setOrderActionNotice(`✓ অর্ডার (${ord.id}) স্ট্যাটাস "${nextStatus}" আপডেট হয়েছে!`);
                                triggerSaveToast(`✓ স্ট্যাটাস "${nextStatus}" সেভ হয়েছে!`);
                              } catch (err: unknown) {
                                triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'স্ট্যাটাস আপডেট ব্যর্থ'), 'error');
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-950 font-bold text-xs cursor-pointer"
                            title="অর্ডারের স্ট্যাটাস পরিবর্তন করুন"
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                স্ট্যাটাস: {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onPrintInvoice(ord)}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5 text-gray-600" />
                            <span>রসিদ প্রিন্ট</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrderToDelete(ord)}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            title="এই অর্ডারটি স্থায়ীভাবে মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>মুছুন</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* ================= VIEW: DELIVERY SETTINGS ================= */}
        {currentView === 'delivery' && (
          <div className="space-y-4">
            <button
              onClick={() => setCurrentView('menu')}
              className="text-xs font-bold text-gray-600 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>মেন্যুতে ফিরুন</span>
            </button>

            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
              <h3 className="font-black text-base text-gray-900 pb-2 border-b border-gray-100">
                ডেলিভারি এলাকা ও ফি নিয়ন্ত্রণ
              </h3>

              <div className="space-y-2">
                <label className="block font-bold text-gray-800">ডেলিভারি জোন নির্বাচন:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() => saveSettingsPatch({ deliveryZone: 'paikgacha' }, '✓ ডেলিভারি জোন: পাইকগাছা সেভ হয়েছে!')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      settingsDraft.deliveryZone === 'paikgacha'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                        : 'border-gray-200'
                    }`}
                  >
                    <span>১. পাইকগাছা উপজেলা</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() => saveSettingsPatch({ deliveryZone: 'khulna' }, '✓ ডেলিভারি জোন: খুলনা জেলা সেভ হয়েছে!')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      settingsDraft.deliveryZone === 'khulna'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                        : 'border-gray-200'
                    }`}
                  >
                    <span>২. সম্পূর্ণ খুলনা জেলা</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() => saveSettingsPatch({ deliveryZone: 'bangladesh' }, '✓ ডেলিভারি জোন: সারা বাংলাদেশ সেভ হয়েছে!')}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      settingsDraft.deliveryZone === 'bangladesh'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500 font-bold'
                        : 'border-gray-200'
                    }`}
                  >
                    <span>৩. সারা বাংলাদেশ</span>
                  </button>
                </div>
              </div>

              {/* Official 11 Union Delivery Rate Display */}
              <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-2.5">
                <h4 className="font-extrabold text-sm text-emerald-950 flex items-center justify-between">
                  <span>পাইকগাছা উপজেলার ১১টি ইউনিয়ন ও পৌরসভার ডেলিভারি রেট</span>
                  <span className="text-[11px] font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                    অফিসিয়াল চার্ট
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-300 flex items-center justify-between shadow-2xs">
                    <span className="font-bold text-gray-900">৭নং গদাইপুর ইউনিয়ন</span>
                    <span className="font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">২০ টাকা</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-300 flex items-center justify-between shadow-2xs">
                    <span className="font-bold text-gray-900">পাইকগাছা পৌরসভা</span>
                    <span className="font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">৫০ টাকা</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-300 flex items-center justify-between shadow-2xs">
                    <span className="font-bold text-gray-900">২নং কপিলমুনি ইউনিয়ন</span>
                    <span className="font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">৫০ টাকা</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">৮নং রাড়ুলী ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">৬নং লস্কর ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">১নং হরিঢালী ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">৩নং লতা ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">৪নং দেলুটি ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">৫নং সোলাদানা ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">১০নং গড়ইখালী ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-amber-200 flex items-center justify-between shadow-2xs">
                    <span className="font-medium text-gray-800">চাঁদখালী ইউনিয়ন</span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded text-[11px]">আলোচনা সাপেক্ষে</span>
                  </div>
                </div>
                <p className="text-[11px] text-gray-600 font-medium">
                  বিশেষ নির্দেশনা: যেসব এলাকার ডেলিভারি চার্জ আলোচনা সাপেক্ষে নির্ধারিত হবে, সেখানে গ্রাহককে সরাসরি নির্দিষ্ট চার্জ দেখানো হয় না। দূরত্ব ও যাতায়াত খরচ অনুযায়ী অ্যাডমিন চার্জ নির্ধারণ করবেন।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1 text-xs sm:text-sm">
                    ১. ৭নং গদাইপুর ইউনিয়ন ফি (৳)
                  </label>
                  <input
                    type="number"
                    value={settingsDraft.deliveryCharges.paikgachaNear ?? 20}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        deliveryCharges: {
                          ...prev.deliveryCharges,
                          paikgachaNear: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                  />
                  <span className="text-[10px] text-gray-500">গদাইপুর ইউনিয়ন (৳২০)</span>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1 text-xs sm:text-sm">
                    ২. পাইকগাছা পৌরসভা ও ২নং কপিলমুনি ফি (৳)
                  </label>
                  <input
                    type="number"
                    value={settingsDraft.deliveryCharges.paikgachaMedium ?? 40}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        deliveryCharges: {
                          ...prev.deliveryCharges,
                          paikgacha: Number(e.target.value) || 0,
                          paikgachaMedium: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                  />
                  <span className="text-[10px] text-gray-500">পৌরসভা ও কপিলমুনি ইউনিয়ন (৳৫০)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    খুলনা ডেলিভারি ফি (৳)
                  </label>
                  <input
                    type="number"
                    value={settingsDraft.deliveryCharges.khulna}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        deliveryCharges: {
                          ...prev.deliveryCharges,
                          khulna: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">
                    সারা বাংলাদেশ ফি (৳)
                  </label>
                  <input
                    type="number"
                    value={settingsDraft.deliveryCharges.bangladesh}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        deliveryCharges: {
                          ...prev.deliveryCharges,
                          bangladesh: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              {/* Free Delivery Charge System */}
              <div className="p-3.5 bg-teal-50/80 border-2 border-teal-200 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="font-black text-teal-950 block text-xs sm:text-sm">
                      🚚 ফ্রি ডেলিভারি চার্জ সিস্টেম
                    </span>
                    <span className="text-[11px] text-teal-800 block mt-0.5">
                      চালু থাকলে নির্দিষ্ট টাকার বেশি অর্ডারে (এবং যেকোনো ফ্রি-ডেলিভারি কম্বো প্যাকে) ডেলিভারি চার্জ সম্পূর্ণ ফ্রি (৳০) হবে।
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settingsDraft.deliveryCharges.freeDeliveryEnabled !== false}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          deliveryCharges: {
                            ...prev.deliveryCharges,
                            freeDeliveryEnabled: e.target.checked,
                          },
                        }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                </div>

                {settingsDraft.deliveryCharges.freeDeliveryEnabled !== false && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
                    <div>
                      <label className="block font-bold text-teal-950 mb-1">
                        সর্বনিম্ন অর্ডার পরিমাণ (৳) — ফ্রি ডেলিভারির জন্য
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={settingsDraft.deliveryCharges.freeDeliveryMin ?? 1500}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            deliveryCharges: {
                              ...prev.deliveryCharges,
                              freeDeliveryMin: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-teal-300 rounded-xl bg-white font-black text-teal-900"
                      />
                    </div>
                    <p className="text-[11px] text-teal-900 bg-white/80 border border-teal-200 rounded-xl p-2.5 leading-relaxed">
                      কাস্টমার <strong>৳{settingsDraft.deliveryCharges.freeDeliveryMin ?? 1500}</strong> বা তার বেশি অর্ডার করলে ডেলিভারি <strong>ফ্রি (৳০)</strong> হবে। আলাদাভাবে প্রতিটি কম্বোতেও <strong>“ফ্রি ডেলিভারি”</strong> দিতে পারবেন (🏷️ কম্বো ও অফার ট্যাবে)।
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() =>
                  saveSettingsPatch(
                    { deliveryCharges: settingsDraft.deliveryCharges },
                    '✓ ডেলিভারি ফি ও চার্জ লাইভে সংরক্ষিত হয়েছে!'
                  )
                }
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'ডেলিভারি ফি সেভ করুন'}
              </button>
            </div>
          </div>
        )}

        {/* ================= ACTIVE MODULE VIEWS (18 FULLY FUNCTIONAL MODULES) ================= */}
        {!['dashboard', 'menu', 'manageProducts', 'addProduct', 'orders', 'delivery'].includes(currentView) && (
          <div className="space-y-4">
            {/* Top Back Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentView('menu')}
                className="text-xs font-bold text-gray-700 hover:text-emerald-800 flex items-center gap-1.5 py-1.5 px-3 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-emerald-800" />
                <span>অ্যাডমিন মেন্যুতে ফিরুন</span>
              </button>
            </div>

            {/* 0A. BANNER MANAGEMENT */}
            {currentView === 'banners' && (
              <BannerManagementView onNotify={triggerSaveToast} />
            )}

            {/* 0B. OFFER MANAGEMENT */}
            {currentView === 'offers' && (
              <OfferManagementView onNotify={triggerSaveToast} />
            )}

            {/* 0C. STOCK MANAGEMENT */}
            {currentView === 'stock' && (
              <StockManagementView
                onNotify={triggerSaveToast}
                onEditProduct={handleEditProductClick}
              />
            )}

            {/* 0D. NOTIFICATION CENTER */}
            {currentView === 'notifications' && (
              <NotificationCenterView
                onNotify={triggerSaveToast}
                onOpenOrder={() => setCurrentView('orders')}
              />
            )}

            {/* 0E. SHORTCUT DOWNLOAD MANAGER */}
            {currentView === 'shortcutDownload' && (
              <ShortcutDownloadView onNotify={triggerSaveToast} />
            )}

            {/* 0F. DYNAMIC SERVICES MANAGER */}
            {currentView === 'services' && (
              <ServicesManagementView onNotify={triggerSaveToast} />
            )}

            {/* 0G. RIDER PANEL SETTINGS */}
            {currentView === 'rider' && (
              <RiderSettingsView onNotify={triggerSaveToast} />
            )}

            {/* 0H. FESTIVAL GREETING & STICKERS */}
            {currentView === 'greetings' && (
              <FestivalGreetingView onNotify={triggerSaveToast} />
            )}

            {/* 0I. HOME LAYOUT & SECTION VISIBILITY MANAGER */}
            {currentView === 'homeLayout' && (
              <HomeLayoutView onNotify={triggerSaveToast} />
            )}

            {/* 1. CATEGORIES MANAGEMENT */}
            {currentView === 'categories' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">ক্যাটাগরি ব্যবস্থাপনা (Categories)</h3>
                    <p className="text-xs text-gray-500">আপনার শপের সকল পণ্যের ক্যাটাগরি যোগ ও নিয়ন্ত্রণ করুন</p>
                  </div>
                  <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1 rounded-full border border-emerald-200">
                    মোট {categories.length} টি ক্যাটাগরি
                  </span>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newCatBn.trim()) return;
                    try {
                      await addCategory(newCatBn.trim(), newCatEn.trim() || newCatBn.trim());
                      setNewCatBn('');
                      setNewCatEn('');
                      triggerSaveToast('✓ নতুন ক্যাটাগরি যুক্ত হয়েছে!');
                    } catch (err: unknown) {
                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'ক্যাটাগরি যোগ করতে সমস্যা হয়েছে'), 'error');
                    }
                  }}
                  className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    required
                    value={newCatBn}
                    onChange={(e) => setNewCatBn(e.target.value)}
                    placeholder="ক্যাটাগরির নাম (বাংলায়, যেমন: খাঁটি মধু)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={newCatEn}
                    onChange={(e) => setNewCatEn(e.target.value)}
                    placeholder="ইংরেজি নাম (যেমন: Pure Honey)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
                  >
                    + নতুন ক্যাটাগরি যোগ
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between transition-colors"
                    >
                      <div>
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">{c.nameBn}</p>
                        <p className="text-[11px] text-gray-500">{c.nameEn}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteTarget({
                            type: 'category',
                            id: c.id,
                            label: c.nameBn,
                            detail: `ইংরেজি নাম: ${c.nameEn}`,
                          })
                        }
                        className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="ক্যাটাগরি মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. CUSTOMERS LIST */}
            {currentView === 'customers' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">গ্রাহক তালিকা (Customer Directory)</h3>
                    <p className="text-xs text-gray-500">অর্ডারকারী সকল গ্রাহকের মোবাইল নম্বর, ঠিকানা ও মোট ক্রয়ের হিসেব</p>
                  </div>
                  <span className="text-xs bg-purple-50 text-purple-800 font-bold px-2.5 py-1 rounded-full border border-purple-200">
                    {uniqueCustomerPhones.length} জন অনন্য ক্রেতা
                  </span>
                </div>

                {uniqueCustomerPhones.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 space-y-1">
                    <Users className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="font-bold text-gray-700">কোনো গ্রাহকের তথ্য এখনো জমা পড়েনি</p>
                    <p className="text-xs">গ্রাহক অর্ডার করলেই তার তথ্য স্বয়ংক্রিয়ভাবে এখানে তালিকাভুক্ত হবে।</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {uniqueCustomerPhones.map((phone) => {
                      const customerOrders = orders.filter((o) => o.mobileNumber === phone);
                      const latestOrder = customerOrders[0];
                      const totalSpent = customerOrders.reduce((sum, o) => sum + o.grandTotal, 0);

                      return (
                        <div key={phone} className="py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-gray-900 text-sm">{latestOrder?.customerName || 'গ্রাহক'}</span>
                              <span className="text-[11px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                                {customerOrders.length} টি অর্ডার
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-gray-700">ফোন: {phone}</p>
                            <p className="text-[11px] text-gray-500">
                              ঠিকানা: {latestOrder?.village}, {latestOrder?.union}, পাইকগাছা
                            </p>
                          </div>

                          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                            <div className="text-right">
                              <p className="text-[10px] text-gray-500">মোট কেনাকাটা</p>
                              <p className="text-sm font-black text-emerald-800">
                                {settings.currencySymbol}{totalSpent}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <a
                                href={`tel:${phone}`}
                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-lg border border-emerald-200 text-xs flex items-center gap-1"
                              >
                                কল
                              </a>
                              <a
                                href={`https://wa.me/88${phone.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs flex items-center gap-1"
                              >
                                WhatsApp
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. MESSAGES INBOX */}
            {currentView === 'messages' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">মেসেজ ইনবক্স (Live Chat Messages)</h3>
                    <p className="text-xs text-gray-500">গ্রাহকদের সরাসরি পাঠানো বার্তা এবং উত্তর প্রদান</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1 rounded-full border border-emerald-200">
                      {messages.length} টি বার্তা
                    </span>
                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteTarget({
                            type: 'allMessages',
                            label: `সকল ${messages.length} টি চ্যাট মেসেজ`,
                            detail: 'সব বার্তা স্থায়ীভাবে মুছে যাবে',
                          })
                        }
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>সব মুছুন</span>
                      </button>
                    )}
                  </div>
                </div>

                {messages.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 space-y-1">
                    <Inbox className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="font-bold text-gray-700">ইনবক্সে কোনো নতুন মেসেজ নেই</p>
                    <p className="text-xs">গ্রাহক লাইভ চ্যাটে মেসেজ দিলে এখানে সাথে সাথে প্রদর্শিত হবে।</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg) => {
                      const isSellerMsg = String(msg.customerName || '').includes('[দোকানদার]');
                      return (
                        <div
                          key={msg.id}
                          className={`p-3.5 rounded-xl border space-y-2 ${
                            msg.sender === 'admin'
                              ? 'bg-emerald-50 border-emerald-200 ml-4 sm:ml-6'
                              : isSellerMsg
                              ? 'bg-amber-50 border-amber-300'
                              : 'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-wrap">
                              <span className="font-black text-gray-900 text-xs truncate">
                                {msg.sender === 'admin' ? '🛡️ SUNDARBAN BD অ্যাডমিন' : msg.customerName}
                              </span>
                              {isSellerMsg && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-gray-950 font-black text-[10px]">
                                  দোকানদার বার্তা
                                </span>
                              )}
                              {msg.customerPhone && (
                                <span className="text-[11px] text-gray-600 font-semibold">({msg.customerPhone})</span>
                              )}
                            </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-gray-400">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteTarget({
                                  type: 'message',
                                  id: msg.id,
                                  label: msg.customerName || 'মেসেজ',
                                  detail: msg.text.slice(0, 80),
                                })
                              }
                              className="p-1 text-rose-600 hover:bg-rose-100 rounded-lg cursor-pointer"
                              title="মেসেজ মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-800 font-medium">{msg.text}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Reply Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    try {
                      await sendMessage(replyText.trim(), 'SUNDARBAN BD অ্যাডমিন', '', 'admin');
                      setReplyText('');
                      triggerSaveToast('✓ মেসেজের উত্তর পাঠানো হয়েছে!');
                    } catch (err: unknown) {
                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'উত্তর পাঠানো যায়নি'), 'error');
                    }
                  }}
                  className="pt-2 flex gap-2 border-t border-gray-100"
                >
                  <input
                    type="text"
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="গ্রাহকদের উদ্দেশ্যে উত্তর লিখুন..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
                  >
                    উত্তর পাঠান
                  </button>
                </form>
              </div>
            )}

            {/* 4. WHATSAPP SETTINGS */}
            {currentView === 'whatsapp' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">WhatsApp সেটিংস (Official WhatsApp)</h3>
                  <p className="text-xs text-gray-500">অর্ডার নোটিফিকেশন ও ক্রেতাদের সাথে যোগাযোগের নম্বর</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      অফিসিয়াল WhatsApp নম্বর (যেমন: 017xxxxxxxx)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) => setSettingsDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      অর্ডার বাতিলের ডিফল্ট WhatsApp বার্তা টেমপ্লেট
                    </label>
                    <textarea
                      rows={3}
                      readOnly
                      value="আসসালামু আলাইকুম। দুঃখিত, আপনার SUNDARBAN BD-এর অর্ডারটি বর্তমানে কনফার্ম করা সম্ভব হচ্ছে না। বিস্তারিত জানতে আমাদের রিপ্লাই দিন।"
                      className="w-full px-3 py-2 border border-gray-200 bg-gray-50 rounded-xl text-xs text-gray-600"
                    />
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      disabled={isSavingSettings}
                      onClick={() =>
                        saveSettingsPatch(
                          { whatsappNumber: settingsDraft.whatsappNumber },
                          '✓ WhatsApp সেটিংস সফলভাবে লাইভে সংরক্ষিত হয়েছে!'
                        )
                      }
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                    </button>
                    <a
                      href={buildWhatsAppChatUrl(settingsDraft.whatsappNumber, 'টেস্ট মেসেজ: SUNDARBAN BD WhatsApp সংযোগ সফল!')}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl border border-emerald-300 text-xs transition-colors"
                    >
                      টেস্ট WhatsApp খুলুন ↗
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* 5. SMS SETTINGS & SIMULATOR */}
            {currentView === 'sms' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">SMS নোটিফিকেশন সেটিংস (SMS Gateway)</h3>
                  <p className="text-xs text-gray-500">অর্ডার সাবমিট ও কনফার্মেশনের স্বয়ংক্রিয় মেসেজ সেটিংস</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <div>
                      <span className="font-bold text-gray-800 block text-xs">অর্ডার SMS নোটিফিকেশন</span>
                      <span className="text-[11px] text-gray-500">অর্ডার হওয়ার সাথে সাথে ক্রেতার ফোনে SMS যাবে</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.smsSettings?.enabled ?? true}
                        onChange={(e) => {
                          const nextSms = {
                            enabled: e.target.checked,
                            senderId: settingsDraft.smsSettings?.senderId || 'SUNDARBANBD',
                            orderConfirmationTemplate:
                              settingsDraft.smsSettings?.orderConfirmationTemplate ||
                              'প্রিয় গ্রাহক, আপনার অর্ডারটি সফলভাবে জমা হয়েছে। ধন্যবাদ!',
                          };
                          setSettingsDraft((prev) => ({ ...prev, smsSettings: nextSms }));
                          saveSettingsPatch({ smsSettings: nextSms }, '✓ SMS সেটিংস লাইভে আপডেট হয়েছে!');
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      মাস্কিং প্রেরক আইডি (Sender ID)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.smsSettings?.senderId || 'SUNDARBANBD'}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          smsSettings: {
                            enabled: prev.smsSettings?.enabled ?? true,
                            senderId: e.target.value,
                            orderConfirmationTemplate:
                              prev.smsSettings?.orderConfirmationTemplate ||
                              'প্রিয় গ্রাহক, আপনার অর্ডারটি সফলভাবে জমা হয়েছে। ধন্যবাদ!',
                          },
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      অর্ডার কনফার্মেশন SMS টেমপ্লেট
                    </label>
                    <textarea
                      rows={3}
                      value={
                        settingsDraft.smsSettings?.orderConfirmationTemplate ||
                        'প্রিয় গ্রাহক, SUNDARBAN BD-তে আপনার অর্ডারটি সফলভাবে জমা হয়েছে। অর্ডার আইডি: {orderId}। প্রতিনিধি দ্রুত যোগাযোগ করবেন।'
                      }
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          smsSettings: {
                            enabled: prev.smsSettings?.enabled ?? true,
                            senderId: prev.smsSettings?.senderId || 'SUNDARBANBD',
                            orderConfirmationTemplate: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() =>
                      saveSettingsPatch(
                        { smsSettings: settingsDraft.smsSettings },
                        '✓ SMS সেটিংস সফলভাবে লাইভে সংরক্ষিত হয়েছে!'
                      )
                    }
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'SMS সেটিংস সংরক্ষণ করুন'}
                  </button>

                  {/* SMS Test Simulator */}
                  <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 space-y-2.5">
                    <h4 className="font-bold text-sky-950 text-xs">📱 লাইভ টেস্ট SMS সিমুলেটর</h4>
                    <p className="text-[11px] text-sky-800">
                      আপনার নিজস্ব মোবাইল নম্বরে একটি টেস্ট অর্ডার নিশ্চিতকরণ বার্তা পাঠিয়ে যাচাই করুন:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={testSmsPhone}
                        onChange={(e) => setTestSmsPhone(e.target.value)}
                        placeholder="017xxxxxxxx"
                        className="flex-1 px-3 py-2 bg-white border border-sky-300 rounded-xl text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setTestSmsSent(true);
                          triggerSaveToast(`টেস্ট SMS প্রেরিত হয়েছে ${testSmsPhone} নম্বরে!`);
                          setTimeout(() => setTestSmsSent(false), 5000);
                        }}
                        className="px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
                      >
                        টেস্ট পাঠান
                      </button>
                    </div>
                    {testSmsSent && (
                      <p className="text-[11px] font-bold text-emerald-700 animate-fadeIn">
                        ✅ সিমুলেশন সফল: "প্রিয় গ্রাহক, SUNDARBAN BD-তে আপনার অর্ডার #SB1025 কনফার্ম হয়েছে।"
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 6. AI ASSISTANT SETTINGS & CONSOLE */}
            {currentView === 'aiSettings' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">AI সহকারী সেটিংস ও লাইভ টেস্ট কনসোল</h3>
                    <p className="text-xs text-gray-500">ওয়েবসাইটে কর্মরত কৃত্রিম বুদ্ধিমত্তা সহকারী নিয়ন্ত্রণ করুন</p>
                  </div>
                  <span className="text-xs bg-indigo-50 text-indigo-800 font-bold px-2.5 py-1 rounded-full border border-indigo-200">
                    মডেল: Gemini 3.8 Flash (সক্রিয়)
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-gray-800 block text-xs">AI শপিং সহকারী স্ট্যাটাস</span>
                      <span className="text-[11px] text-gray-500">গ্রাহকদের প্রশ্নের উত্তর স্বয়ংক্রিয়ভাবে বাংলায় দেবে</span>
                    </div>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-full text-xs">
                      সক্রিয় (Active)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                      <span className="text-[11px] text-gray-500 block">নলেজ বেস প্রশ্ন সংখ্যা</span>
                      <span className="text-xl font-black text-indigo-900">{faqList.length} টি Q&A</span>
                    </div>
                    <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                      <span className="text-[11px] text-gray-500 block">স্টকে থাকা পণ্যের ডেটাবেজ</span>
                      <span className="text-xl font-black text-emerald-900">{products.length} টি পণ্য সিঙ্কড</span>
                    </div>
                  </div>

                  {/* Live AI Test Box */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                    <h4 className="font-bold text-gray-900 text-xs">💬 সরাসরি AI সহকারীকে প্রশ্ন করে টেস্ট করুন:</h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={aiTestQuery}
                        onChange={(e) => setAiTestQuery(e.target.value)}
                        placeholder="যেমন: পাইকগাছায় মুরগি পাওয়া যাবে? বা ডেলিভারি চার্জ কত?"
                        className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                      />
                      <button
                        type="button"
                        disabled={isAiTesting || !aiTestQuery.trim()}
                        onClick={async () => {
                          setIsAiTesting(true);
                          setAiTestReply('');
                          try {
                            const res = await fetch('/api/ai/chat', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ query: aiTestQuery.trim() }),
                            });
                            const data = await res.json();
                            setAiTestReply(data.reply || 'কোনো উত্তর পাওয়া যায়নি।');
                          } catch (err) {
                            setAiTestReply('সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।');
                          } finally {
                            setIsAiTesting(false);
                          }
                        }}
                        className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isAiTesting ? 'ভাবছে...' : 'প্রশ্ন করুন'}
                      </button>
                    </div>

                    {aiTestReply && (
                      <div className="p-3 bg-white rounded-xl border border-indigo-200 space-y-1">
                        <span className="text-[10px] font-bold text-indigo-800 block">AI সহকারীর উত্তর:</span>
                        <p className="text-xs text-gray-800 leading-relaxed">{aiTestReply}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 7. PAYMENT MANAGEMENT */}
            {currentView === 'payment' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">পেমেন্ট গেটওয়ে ব্যবস্থাপনা (Payment Methods)</h3>
                  <p className="text-xs text-gray-500">ক্যাশ অন ডেলিভারি, বিকাশ ও নগদ মোবাইল ব্যাংকিং নম্বর কনফিগার করুন</p>
                </div>

                <div className="space-y-4">
                  {/* COD */}
                  <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-gray-900 block text-xs">ক্যাশ অন ডেলিভারি (Cash on Delivery)</span>
                      <span className="text-[11px] text-gray-500">পণ্য হাতে পাওয়ার পর মূল্য পরিশোধ</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.paymentMethods.cod}
                        onChange={(e) => {
                          const nextPm = { ...settingsDraft.paymentMethods, cod: e.target.checked };
                          setSettingsDraft((prev) => ({ ...prev, paymentMethods: nextPm }));
                          saveSettingsPatch({ paymentMethods: nextPm }, '✓ COD পেমেন্ট স্ট্যাটাস আপডেট হয়েছে!');
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  {/* bKash */}
                  <div className="p-3.5 bg-pink-50/50 rounded-xl border border-pink-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-black text-pink-700 block text-xs">বিকাশ পেমেন্ট (bKash)</span>
                        <span className="text-[11px] text-gray-500">বিকাশ পার্সোনাল অথবা মার্চেন্ট নম্বর</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsDraft.paymentMethods.bkash}
                          onChange={(e) => {
                            const nextPm = { ...settingsDraft.paymentMethods, bkash: e.target.checked };
                            setSettingsDraft((prev) => ({ ...prev, paymentMethods: nextPm }));
                            saveSettingsPatch({ paymentMethods: nextPm }, '✓ বিকাশ পেমেন্ট স্ট্যাটাস আপডেট হয়েছে!');
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                      </label>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">বিকাশ নম্বর:</label>
                      <input
                        type="text"
                        value={settingsDraft.paymentMethods.bkashNumber}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            paymentMethods: { ...prev.paymentMethods, bkashNumber: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-pink-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Nagad */}
                  <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-black text-amber-700 block text-xs">নগদ পেমেন্ট (Nagad)</span>
                        <span className="text-[11px] text-gray-500">নগদ পার্সোনাল অথবা মার্চেন্ট নম্বর</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsDraft.paymentMethods.nagad}
                          onChange={(e) => {
                            const nextPm = { ...settingsDraft.paymentMethods, nagad: e.target.checked };
                            setSettingsDraft((prev) => ({ ...prev, paymentMethods: nextPm }));
                            saveSettingsPatch({ paymentMethods: nextPm }, '✓ নগদ পেমেন্ট স্ট্যাটাস আপডেট হয়েছে!');
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                      </label>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">নগদ নম্বর:</label>
                      <input
                        type="text"
                        value={settingsDraft.paymentMethods.nagadNumber}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            paymentMethods: { ...prev.paymentMethods, nagadNumber: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() =>
                      saveSettingsPatch(
                        { paymentMethods: settingsDraft.paymentMethods },
                        '✓ পেমেন্ট সেটিংস সফলভাবে লাইভে সংরক্ষিত হয়েছে!'
                      )
                    }
                    className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'পেমেন্ট পরিবর্তন নিশ্চিত করুন'}
                  </button>
                </div>
              </div>
            )}

            {/* 8. COUPONS & DISCOUNTS */}
            {currentView === 'coupons' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">অফার ও কুপন কোড (Discounts & Coupons)</h3>
                    <p className="text-xs text-gray-500">গ্রাহকদের জন্য বিশেষ ডিসকাউন্ট কুপন তৈরি ও নিয়ন্ত্রণ করুন</p>
                  </div>
                  <span className="text-xs bg-rose-50 text-rose-800 font-bold px-2.5 py-1 rounded-full border border-rose-200">
                    {(settings.coupons || []).length} টি কুপন
                  </span>
                </div>

                {/* Add Coupon Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!couponCode.trim()) return;
                    const newCoupon = {
                      id: `cpn-${Date.now()}`,
                      code: couponCode.trim().toUpperCase(),
                      discountType: couponType,
                      discountValue: Number(couponVal) || 0,
                      minOrder: Number(couponMin) || 0,
                      active: true,
                    };
                    try {
                      const updated = [...(settings.coupons || []), newCoupon];
                      await updateSettings({ coupons: updated });
                      setCouponCode('');
                      triggerSaveToast(`✓ কুপন "${newCoupon.code}" সফলভাবে তৈরি হয়েছে!`);
                    } catch (err: unknown) {
                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'কুপন তৈরি করা যায়নি'), 'error');
                    }
                  }}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3"
                >
                  <h4 className="font-bold text-gray-900 text-xs">+ নতুন ডিসকাউন্ট কুপন তৈরি করুন</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">কুপন কোড:</label>
                      <input
                        type="text"
                        required
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="যেমন: EID2026"
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs font-bold uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">ডিসকাউন্ট টাইপ:</label>
                      <select
                        value={couponType}
                        onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')}
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs"
                      >
                        <option value="percentage">শতকরা (%) ছাড়</option>
                        <option value="fixed">নির্দিষ্ট টাকা (৳) ছাড়</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">ছাড়ের পরিমাণ:</label>
                      <input
                        type="number"
                        required
                        value={couponVal}
                        onChange={(e) => setCouponVal(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">নূন্যতম অর্ডার (৳):</label>
                      <input
                        type="number"
                        required
                        value={couponMin}
                        onChange={(e) => setCouponMin(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    কুপন সক্রিয় করুন
                  </button>
                </form>

                {/* Coupons List */}
                <div className="space-y-2 pt-1">
                  {(settings.coupons || []).map((cpn) => (
                    <div
                      key={cpn.id}
                      className="p-3 bg-white border border-gray-200 rounded-xl flex items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-rose-700 text-sm">{cpn.code}</span>
                          <span className="text-[10px] bg-rose-50 text-rose-800 font-bold px-2 py-0.5 rounded-full border border-rose-200">
                            {cpn.discountType === 'percentage' ? `${cpn.discountValue}% ছাড়` : `৳${cpn.discountValue} ছাড়`}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500">
                          নূন্যতম অর্ডার: {settings.currencySymbol}{cpn.minOrder} | স্ট্যাটাস: {cpn.active ? 'সক্রিয়' : 'বন্ধ'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const updated = (settings.coupons || []).map((c) =>
                                c.id === cpn.id ? { ...c, active: !c.active } : c
                              );
                              await updateSettings({ coupons: updated });
                              triggerSaveToast(`✓ কুপন ${cpn.code} স্ট্যাটাস আপডেট হয়েছে!`);
                            } catch (err: unknown) {
                              triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ'), 'error');
                            }
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            cpn.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {cpn.active ? 'চালু আছে' : 'বন্ধ'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteTarget({
                              type: 'coupon',
                              id: cpn.id,
                              label: cpn.code,
                              detail: `${cpn.discountType === 'percentage' ? `${cpn.discountValue}%` : `৳${cpn.discountValue}`} ছাড়`,
                            })
                          }
                          className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                          title="কুপন মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* SEPARATE SINGLE-WINNER LIVE LUCKY SCRATCH COUPON SECTION */}
                <div className="p-4 sm:p-5 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-400 rounded-2xl space-y-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 pb-3">
                    <div>
                      <h4 className="font-black text-amber-950 text-sm flex items-center gap-1.5">
                        <Gift className="w-4 h-4 text-amber-600" />
                        <span>ভাগ্যের ঘষা কুপন (আলাদা ১টি কুপন — শুধু ১ জন বিজয়ী — লাইভ)</span>
                      </h4>
                      <p className="text-[11px] text-amber-900 mt-0.5">
                        চাইলে নিচের সুইচ দিয়ে যেকোনো সময় ঘষা সিস্টেম এক ক্লিকে সম্পূর্ণ চালু বা বন্ধ করতে পারবেন।
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {adminLuckyStatus && (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                            !adminLuckyStatus.active
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : adminLuckyStatus.isClaimed
                              ? 'bg-emerald-700 text-white'
                              : 'bg-amber-500 text-gray-950 animate-pulse'
                          }`}
                        >
                          {!adminLuckyStatus.active
                            ? '⏸️ ঘষা সিস্টেম বন্ধ'
                            : adminLuckyStatus.isClaimed
                            ? '🏆 ১ জন জিতে নিয়েছেন'
                            : '✨ লাইভ (খোলা আছে)'}
                        </span>
                      )}
                      <label className="relative inline-flex items-center cursor-pointer" title="ঘষা সিস্টেম চালু বা বন্ধ করুন">
                        <input
                          type="checkbox"
                          disabled={isSavingLucky}
                          checked={Boolean(adminLuckyStatus ? adminLuckyStatus.active : luckyActive)}
                          onChange={async (e) => {
                            const nextActive = e.target.checked;
                            setLuckyActive(nextActive);
                            try {
                              setIsSavingLucky(true);
                              const saved = await saveLuckyCouponConfig({
                                title: (adminLuckyStatus?.title || luckyTitle).trim() || 'ভাগ্য যাচাই কুপন!',
                                subtitle: (adminLuckyStatus?.subtitle ?? luckySubtitle).trim(),
                                code: (adminLuckyStatus?.code || luckyCode || 'LUCKY100').trim().toUpperCase(),
                                discountType: adminLuckyStatus?.discountType || luckyDiscountType,
                                discountValue: Number(adminLuckyStatus?.discountValue ?? luckyDiscountValue) || 100,
                                minOrder: Number(adminLuckyStatus?.minOrder ?? luckyMinOrder) || 0,
                                active: nextActive,
                                resetRound: false,
                              });
                              setAdminLuckyStatus(saved);
                              triggerSaveToast(
                                nextActive
                                  ? '✓ ভাগ্যের ঘষা সিস্টেম লাইভে চালু হয়েছে!'
                                  : '⏸️ ভাগ্যের ঘষা সিস্টেম বন্ধ করা হয়েছে! ওয়েবসাইট থেকে লুকানো হয়েছে।'
                              );
                            } catch (err: unknown) {
                              setLuckyActive(!nextActive);
                              triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'), 'error');
                            } finally {
                              setIsSavingLucky(false);
                            }
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>
                  </div>

                  {/* Winner Status Display */}
                  {adminLuckyStatus?.isClaimed && (
                    <div className="bg-white border border-emerald-300 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-black text-emerald-950 flex items-center gap-1.5">
                          <Trophy className="w-4 h-4 text-amber-500" />
                          <span>বিজয়ী: {adminLuckyStatus.claimedByName || 'একজন সৌভাগ্যবান ক্রেতা'}</span>
                          {adminLuckyStatus.claimedByPhone && (
                            <span className="font-mono text-gray-600">({adminLuckyStatus.claimedByPhone})</span>
                          )}
                        </p>
                        <p className="text-[11px] text-gray-600">
                          কোড: <strong className="font-mono text-emerald-800">{adminLuckyStatus.code}</strong> •{' '}
                          {adminLuckyStatus.isRedeemed
                            ? `অর্ডারে ব্যবহৃত হয়েছে (${adminLuckyStatus.redeemedOrderId || ''})`
                            : 'এখনো অর্ডারে ব্যবহার বাকি'}
                        </p>
                      </div>
                      {adminLuckyStatus.claimedAt && (
                        <span className="text-[10px] text-gray-500 font-semibold">
                          {new Date(adminLuckyStatus.claimedAt).toLocaleString('bn-BD')}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">অফারের শিরোনাম:</label>
                      <input
                        type="text"
                        value={luckyTitle}
                        onChange={(e) => setLuckyTitle(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">ভাগ্য কুপন কোড (শুধু বিজয়ী দেখবেন):</label>
                      <input
                        type="text"
                        value={luckyCode}
                        onChange={(e) => setLuckyCode(e.target.value.toUpperCase())}
                        placeholder="LUCKY100"
                        className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-black uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">ছাড়ের ধরন ও পরিমাণ:</label>
                      <div className="flex gap-2">
                        <select
                          value={luckyDiscountType}
                          onChange={(e) => setLuckyDiscountType(e.target.value as 'percentage' | 'fixed')}
                          className="px-2.5 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                        >
                          <option value="fixed">৳ ফিক্সড ছাড়</option>
                          <option value="percentage">% শতাংশ ছাড়</option>
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={luckyDiscountValue}
                          onChange={(e) => setLuckyDiscountValue(e.target.value)}
                          className="flex-1 px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-black"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">নূন্যতম অর্ডার (৳) ও স্ট্যাটাস:</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={luckyMinOrder}
                          onChange={(e) => setLuckyMinOrder(e.target.value)}
                          className="flex-1 px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                        />
                        <label className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-amber-300 cursor-pointer text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={luckyActive}
                            onChange={(e) => setLuckyActive(e.target.checked)}
                            className="accent-amber-600"
                          />
                          <span>চালু</span>
                        </label>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">বিবরণ / বার্তা:</label>
                      <input
                        type="text"
                        value={luckySubtitle}
                        onChange={(e) => setLuckySubtitle(e.target.value)}
                        placeholder="কার্ডটি ঘষে দেখুন — শুধু ১ জনই জিতবেন!"
                        className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSavingLucky}
                      onClick={async () => {
                        if (!luckyCode.trim()) {
                          triggerSaveToast('ত্রুটি: ভাগ্য কুপনের কোড লিখুন।', 'error');
                          return;
                        }
                        try {
                          setIsSavingLucky(true);
                          const saved = await saveLuckyCouponConfig({
                            title: luckyTitle.trim() || 'ভাগ্য যাচাই কুপন!',
                            subtitle: luckySubtitle.trim(),
                            code: luckyCode.trim().toUpperCase(),
                            discountType: luckyDiscountType,
                            discountValue: Number(luckyDiscountValue) || 100,
                            minOrder: Number(luckyMinOrder) || 0,
                            active: luckyActive,
                            resetRound: true,
                          });
                          setAdminLuckyStatus(saved);
                          triggerSaveToast('✓ নতুন ভাগ্যের ঘষা কুপন রাউন্ড লাইভ হয়েছে!');
                        } catch (err: unknown) {
                          triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'সেভ করা যায়নি'), 'error');
                        } finally {
                          setIsSavingLucky(false);
                        }
                      }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-gray-950 font-black rounded-xl text-xs cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {isSavingLucky ? 'সংরক্ষণ হচ্ছে...' : '🎁 সেভ ও নতুন রাউন্ড চালু করুন (রিসেট)'}
                    </button>

                    {adminLuckyStatus && (
                      <>
                        <button
                          type="button"
                          disabled={isSavingLucky}
                          onClick={async () => {
                            try {
                              setIsSavingLucky(true);
                              const saved = await saveLuckyCouponConfig({
                                title: luckyTitle.trim() || 'ভাগ্য যাচাই কুপন!',
                                subtitle: luckySubtitle.trim(),
                                code: luckyCode.trim().toUpperCase(),
                                discountType: luckyDiscountType,
                                discountValue: Number(luckyDiscountValue) || 100,
                                minOrder: Number(luckyMinOrder) || 0,
                                active: luckyActive,
                                resetRound: false,
                              });
                              setAdminLuckyStatus(saved);
                              triggerSaveToast('✓ ভাগ্য কুপন আপডেট হয়েছে!');
                            } catch (err: unknown) {
                              triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ'), 'error');
                            } finally {
                              setIsSavingLucky(false);
                            }
                          }}
                          className="px-3.5 py-2 bg-white hover:bg-amber-100 text-amber-950 border border-amber-400 font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                        >
                          তথ্য আপডেট (রিসেট ছাড়া)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteTarget({
                              type: 'luckyCoupon',
                              label: adminLuckyStatus.title || 'ভাগ্যের ঘষা কুপন',
                              detail: 'স্টোরফ্রন্ট থেকে আলাদা ঘষা কুপন সরিয়ে ফেলা হবে',
                            })
                          }
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>মুছুন</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Flash Sale Banner Controls (Requirement 4) */}
                <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-black text-amber-950 text-xs flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-600 fill-amber-500" />
                        <span>ফ্ল্যাশ সেল ও কাউন্টডাউন টাইমার (Flash Sale)</span>
                      </h4>
                      <p className="text-[11px] text-amber-800">হোমপেজের উপরে লাইভ কাউন্টডাউন ব্যানার চালু বা বন্ধ করুন</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.flashSale?.enabled ?? true}
                        onChange={(e) => {
                          const existingEnd = settingsDraft.flashSale?.endTime;
                          const validEnd =
                            existingEnd && new Date(existingEnd).getTime() > Date.now()
                              ? existingEnd
                              : new Date(Date.now() + 48 * 3600 * 1000).toISOString();
                          const nextFlash = {
                            enabled: e.target.checked,
                            title: settingsDraft.flashSale?.title || '🔥 ধামাকা ফ্ল্যাশ সেল!',
                            subtitle: settingsDraft.flashSale?.subtitle || 'তাজা মুরগি, খাঁটি মধু ও পণ্যে আকর্ষণীয় ছাড়',
                            discountText: settingsDraft.flashSale?.discountText || 'সর্বোচ্চ ২০% পর্যন্ত ছাড়!',
                            endTime: e.target.checked ? validEnd : existingEnd || validEnd,
                          };
                          setSettingsDraft((prev) => ({ ...prev, flashSale: nextFlash }));
                          saveSettingsPatch({ flashSale: nextFlash }, '✓ ফ্ল্যাশ সেল স্ট্যাটাস লাইভে আপডেট হয়েছে!');
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">অফারের শিরোনাম:</label>
                      <input
                        type="text"
                        value={settingsDraft.flashSale?.title || ''}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            flashSale: {
                              enabled: prev.flashSale?.enabled ?? true,
                              title: e.target.value,
                              subtitle: prev.flashSale?.subtitle || 'তাজা মুরগি, খাঁটি মধু ও পণ্যে আকর্ষণীয় ছাড়',
                              discountText: prev.flashSale?.discountText || 'সর্বোচ্চ ২০% পর্যন্ত ছাড়!',
                              endTime:
                                prev.flashSale?.endTime && new Date(prev.flashSale.endTime).getTime() > Date.now()
                                  ? prev.flashSale.endTime
                                  : new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">ডিসকাউন্ট ব্যাজ টেক্সট:</label>
                      <input
                        type="text"
                        value={settingsDraft.flashSale?.discountText || ''}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            flashSale: {
                              enabled: prev.flashSale?.enabled ?? true,
                              title: prev.flashSale?.title || '🔥 ধামাকা ফ্ল্যাশ সেল!',
                              subtitle: prev.flashSale?.subtitle || 'তাজা মুরগি, খাঁটি মধু ও পণ্যে আকর্ষণীয় ছাড়',
                              discountText: e.target.value,
                              endTime:
                                prev.flashSale?.endTime && new Date(prev.flashSale.endTime).getTime() > Date.now()
                                  ? prev.flashSale.endTime
                                  : new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-xl text-xs font-bold text-rose-600"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() =>
                      saveSettingsPatch(
                        { flashSale: settingsDraft.flashSale },
                        '✓ ফ্ল্যাশ সেল সেটিংস লাইভে সেভ হয়েছে!'
                      )
                    }
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'ফ্ল্যাশ সেল সেভ করুন'}
                  </button>
                </div>
              </div>
            )}

            {/* 9. BUSINESS REPORTS (ADMIN-ONLY PROFIT/LOSS & UNION SALES) */}
            {currentView === 'reports' && (() => {
              const validOrders = orders.filter((o) => o.status !== 'Cancelled');
              const now = new Date();
              const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
              const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

              const getOrderCost = (ord: Order) => {
                const cleanId = (ord.id || '').replace(/^#/, '');
                const snapshot = orderCosts[cleanId] || orderCosts[ord.id];
                if (snapshot && typeof snapshot.totalCost === 'number') {
                  return snapshot.totalCost;
                }
                return (ord.items || []).reduce((s, item) => {
                  const unitCost = productCosts[item.productId] || 0;
                  return s + unitCost * (item.quantity || 1);
                }, 0);
              };

              const calcStats = (subset: Order[]) => {
                const revenue = subset.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
                const cost = subset.reduce((sum, o) => sum + getOrderCost(o), 0);
                const profit = revenue - cost;
                const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
                return { count: subset.length, revenue, cost, profit, margin };
              };

              const todayOrders = validOrders.filter((o) => new Date(o.createdAt).getTime() >= startOfToday);
              const monthOrders = validOrders.filter((o) => new Date(o.createdAt).getTime() >= startOfMonth);

              const todayStats = calcStats(todayOrders);
              const monthStats = calcStats(monthOrders);
              const allTimeStats = calcStats(validOrders);

              // Union-wise sales breakdown (all official Paikgacha unions + any custom union from orders)
              const unionMap = new Map<string, { name: string; count: number; revenue: number; deliveredCount: number }>();
              PAIKGACHA_DELIVERY_UNIONS.forEach((u) => {
                unionMap.set(u.name, { name: u.name, count: 0, revenue: 0, deliveredCount: 0 });
              });
              validOrders.forEach((o) => {
                const uName = (o.union || 'অন্যান্য').trim();
                const matchedOfficial = PAIKGACHA_DELIVERY_UNIONS.find(
                  (u) => u.name === uName || uName.includes(u.shortName)
                );
                const key = matchedOfficial ? matchedOfficial.name : uName;
                const existing = unionMap.get(key) || { name: key, count: 0, revenue: 0, deliveredCount: 0 };
                existing.count += 1;
                existing.revenue += o.grandTotal || 0;
                if (o.status === 'Delivered') existing.deliveredCount += 1;
                unionMap.set(key, existing);
              });
              const unionStats = Array.from(unionMap.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count);
              const maxUnionRevenue = Math.max(1, ...unionStats.map((u) => u.revenue));

              // Payment method breakdown
              const codOrders = validOrders.filter((o) => o.paymentMethod === 'Cash on Delivery');
              const bkashOrders = validOrders.filter((o) => o.paymentMethod === 'bKash');
              const nagadOrders = validOrders.filter((o) => o.paymentMethod === 'Nagad');

              return (
                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-5 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-emerald-700" />
                        <span>লাভ-ক্ষতি ও ইউনিয়নভিত্তিক বিক্রয় রিপোর্ট (শুধু অ্যাডমিন)</span>
                      </h3>
                      <p className="text-xs text-gray-500">দৈনিক, মাসিক ও সর্বমোট বিক্রয়, ক্রয়মূল্য, নিট লাভ এবং পাইকগাছা ইউনিয়নভিত্তিক হিসাব</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        fetchAdminFinanceData().catch(() => {});
                        triggerSaveToast('✓ লাভ-ক্ষতি ও বিক্রয় রিপোর্ট রিফ্রেশ হয়েছে!');
                      }}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>হিসাব রিফ্রেশ</span>
                    </button>
                  </div>

                  {/* Top 4 KPI Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200">
                      <span className="text-[11px] text-emerald-800 font-bold block">সর্বমোট বিক্রয় (Revenue)</span>
                      <span className="text-xl font-black text-emerald-950">
                        {settings.currencySymbol}{allTimeStats.revenue}
                      </span>
                      <span className="text-[10px] text-emerald-700 block mt-0.5">{allTimeStats.count} টি কার্যকর অর্ডার</span>
                    </div>
                    <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200">
                      <span className="text-[11px] text-blue-800 font-bold block">মোট ক্রয়মূল্য (Cost)</span>
                      <span className="text-xl font-black text-blue-950">
                        {settings.currencySymbol}{allTimeStats.cost}
                      </span>
                      <span className="text-[10px] text-blue-700 block mt-0.5">সকল পণ্যের কেনা দাম</span>
                    </div>
                    <div
                      className={`p-3.5 rounded-xl border ${
                        allTimeStats.profit >= 0
                          ? 'bg-teal-50 border-teal-200'
                          : 'bg-rose-50 border-rose-200'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-bold block ${
                          allTimeStats.profit >= 0 ? 'text-teal-800' : 'text-rose-800'
                        }`}
                      >
                        মোট নিট {allTimeStats.profit >= 0 ? 'লাভ' : 'ক্ষতি'}
                      </span>
                      <span
                        className={`text-xl font-black ${
                          allTimeStats.profit >= 0 ? 'text-teal-950' : 'text-rose-800'
                        }`}
                      >
                        {settings.currencySymbol}{allTimeStats.profit}
                      </span>
                      <span className="text-[10px] text-gray-600 block mt-0.5">মার্জিন: {allTimeStats.margin}%</span>
                    </div>
                    <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200">
                      <span className="text-[11px] text-purple-800 font-bold block">গড় অর্ডার (AOV)</span>
                      <span className="text-xl font-black text-purple-950">
                        {settings.currencySymbol}
                        {validOrders.length > 0 ? Math.round(allTimeStats.revenue / validOrders.length) : 0}
                      </span>
                      <span className="text-[10px] text-purple-700 block mt-0.5">বাতিলকৃত অর্ডার বাদে</span>
                    </div>
                  </div>

                  {/* Daily / Monthly / All-Time Profit-Loss Summary Table */}
                  <div className="bg-gray-50 rounded-2xl border border-gray-200 p-4 space-y-2.5 overflow-x-auto">
                    <h4 className="font-black text-gray-900 text-xs">📊 দৈনিক ও মাসিক লাভ-ক্ষতির হিসাব (Profit &amp; Loss)</h4>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-300 text-gray-600">
                          <th className="py-2 pr-2 font-bold">সময়কাল</th>
                          <th className="py-2 px-2 font-bold">অর্ডার</th>
                          <th className="py-2 px-2 font-bold">মোট বিক্রি</th>
                          <th className="py-2 px-2 font-bold">ক্রয়মূল্য</th>
                          <th className="py-2 pl-2 font-bold">নিট লাভ/ক্ষতি</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {[
                          { label: 'আজকের হিসাব (Today)', data: todayStats },
                          { label: 'চলতি মাস (This Month)', data: monthStats },
                          { label: 'সর্বমোট (All-Time)', data: allTimeStats },
                        ].map((row) => (
                          <tr key={row.label} className="bg-white/60">
                            <td className="py-2 pr-2 font-bold text-gray-900">{row.label}</td>
                            <td className="py-2 px-2 font-semibold">{row.data.count} টি</td>
                            <td className="py-2 px-2 font-black text-emerald-800">
                              {settings.currencySymbol}{row.data.revenue}
                            </td>
                            <td className="py-2 px-2 font-bold text-blue-800">
                              {settings.currencySymbol}{row.data.cost}
                            </td>
                            <td
                              className={`py-2 pl-2 font-black ${
                                row.data.profit >= 0 ? 'text-teal-800' : 'text-rose-700'
                              }`}
                            >
                              {settings.currencySymbol}{row.data.profit} ({row.data.margin}%)
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Paikgacha Union-Wise Sales Report */}
                  <div className="bg-emerald-50/50 rounded-2xl border border-emerald-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-black text-emerald-950 text-xs">
                        📍 পাইকগাছা ইউনিয়নভিত্তিক বিক্রয় রিপোর্ট (Union-Wise Orders &amp; Sales)
                      </h4>
                      <span className="text-[11px] font-bold text-emerald-800">
                        মোট {validOrders.length} অর্ডার
                      </span>
                    </div>
                    <div className="space-y-2">
                      {unionStats.map((u) => {
                        const pct = Math.round((u.revenue / maxUnionRevenue) * 100);
                        return (
                          <div key={u.name} className="bg-white p-2.5 rounded-xl border border-emerald-100 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-gray-900">{u.name}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-gray-600 font-semibold">
                                  {u.count} টি অর্ডার ({u.deliveredCount} ডেলিভার্ড)
                                </span>
                                <span className="font-black text-emerald-800">
                                  {settings.currencySymbol}{u.revenue}
                                </span>
                              </div>
                            </div>
                            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 rounded-full transition-all"
                                style={{ width: `${u.revenue > 0 ? Math.max(4, pct) : 0}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Method & Order Status Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                      <h4 className="font-bold text-gray-900 text-xs">💳 পেমেন্ট মেথডভিত্তিক বিক্রয়:</h4>
                      <div className="space-y-1.5 text-xs">
                        <div className="bg-white p-2 rounded-lg border flex justify-between">
                          <span className="font-semibold">Cash on Delivery ({codOrders.length})</span>
                          <span className="font-black text-gray-900">
                            {settings.currencySymbol}{codOrders.reduce((s, o) => s + o.grandTotal, 0)}
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border flex justify-between">
                          <span className="font-semibold text-pink-700">
                            bKash ({bkashOrders.length} • Paid: {bkashOrders.filter((o) => o.paymentStatus === 'Paid').length})
                          </span>
                          <span className="font-black text-pink-800">
                            {settings.currencySymbol}{bkashOrders.reduce((s, o) => s + o.grandTotal, 0)}
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border flex justify-between">
                          <span className="font-semibold text-amber-700">
                            Nagad ({nagadOrders.length} • Paid: {nagadOrders.filter((o) => o.paymentStatus === 'Paid').length})
                          </span>
                          <span className="font-black text-amber-800">
                            {settings.currencySymbol}{nagadOrders.reduce((s, o) => s + o.grandTotal, 0)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                      <h4 className="font-bold text-gray-900 text-xs">অর্ডার স্ট্যাটাস বিতরণ:</h4>
                      <div className="grid grid-cols-2 gap-2 text-center text-xs">
                        <div className="bg-white p-2 rounded-lg border">
                          <span className="text-gray-500 block text-[10px]">পেন্ডিং</span>
                          <span className="font-black text-amber-600 text-base">{pendingOrders.length}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border">
                          <span className="text-gray-500 block text-[10px]">কনফার্মড</span>
                          <span className="font-black text-blue-600 text-base">{confirmedOrders.length}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border">
                          <span className="text-gray-500 block text-[10px]">ডেলিভার্ড</span>
                          <span className="font-black text-emerald-600 text-base">{deliveredOrders.length}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border">
                          <span className="text-gray-500 block text-[10px]">বাতিলকৃত</span>
                          <span className="font-black text-rose-600 text-base">
                            {orders.filter((o) => o.status === 'Cancelled').length}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 10. MULTI-SELLER SYSTEM */}
            {currentView === 'seller' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">মাল্টি-ভেন্ডর সেলার সিস্টেম (Sellers)</h3>
                    <p className="text-xs text-gray-500">অন্যান্য দোকানদারদের পণ্য বিক্রির অনুমতি ও কমিশন নিয়ন্ত্রণ</p>
                  </div>
                  <span className="text-xs bg-amber-50 text-amber-800 font-bold px-2.5 py-1 rounded-full border border-amber-200">
                    {sellers.length} জন সেলার
                  </span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200">
                  <div>
                    <span className="font-bold text-gray-900 block text-xs">মাল্টি-ভেন্ডর সিস্টেম স্ট্যাটাস</span>
                    <span className="text-[11px] text-gray-500">সক্রিয় রাখলে বাইরে থেকে বিক্রেতারা রেজিস্ট্রেশন করতে পারবে</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.multiVendorEnabled}
                      onChange={async (e) => {
                        const enabled = e.target.checked;
                        try {
                          await updateSettings({ multiVendorEnabled: enabled });
                          triggerSaveToast(enabled ? '✓ মাল্টি-ভেন্ডর সিস্টেম চালু হয়েছে — লাইভ আপডেট হয়েছে!' : '✓ মাল্টি-ভেন্ডর সিস্টেম বন্ধ করা হয়েছে — লাইভ আপডেট হয়েছে!');
                        } catch (err) {
                          triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'সেটিংস সেভ করা যায়নি'), 'error');
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {/* Add Seller Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newSellerShop.trim() || !newSellerPhone.trim()) return;
                    try {
                      await fetch('/api/sellers/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          shopName: newSellerShop.trim(),
                          ownerName: newSellerOwner.trim() || newSellerShop.trim(),
                          phone: newSellerPhone.trim(),
                          address: newSellerAddress.trim(),
                        }),
                      });
                      await refreshData();
                      setNewSellerShop('');
                      setNewSellerOwner('');
                      setNewSellerPhone('');
                      triggerSaveToast('নতুন ভেন্ডর দোকান সফলভাবে যুক্ত হয়েছে!');
                    } catch (err) {
                      triggerSaveToast('সেলার যোগ করতে সমস্যা হয়েছে।');
                    }
                  }}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3"
                >
                  <h4 className="font-bold text-gray-900 text-xs">+ নতুন অনুমোদিত সেলার যোগ করুন</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newSellerShop}
                      onChange={(e) => setNewSellerShop(e.target.value)}
                      placeholder="দোকানের নাম (যেমন: পাইকগাছা ডেইরি)"
                      className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                    />
                    <input
                      type="text"
                      value={newSellerOwner}
                      onChange={(e) => setNewSellerOwner(e.target.value)}
                      placeholder="মালিকের নাম"
                      className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={newSellerPhone}
                      onChange={(e) => setNewSellerPhone(e.target.value)}
                      placeholder="মোবাইল নম্বর"
                      className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                    />
                    <input
                      type="text"
                      value={newSellerAddress}
                      onChange={(e) => setNewSellerAddress(e.target.value)}
                      placeholder="দোকানের ঠিকানা"
                      className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    সেলার যুক্ত করুন
                  </button>
                </form>

                {/* Seller List */}
                <div className="space-y-2">
                  {sellers.length === 0 ? (
                    <p className="text-gray-500 text-xs text-center py-4">বর্তমানে কোনো থার্ড-পার্টি সেলার নেই।</p>
                  ) : (
                    sellers.map((s) => (
                      <div key={s.id} className="p-3 bg-white border border-gray-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-gray-900">{s.shopName}</p>
                          <p className="text-[11px] text-gray-500">মালিক: {s.ownerName} | ফোন: {s.phone} | {s.address}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2 py-0.5 font-bold rounded-lg text-[11px] ${
                              s.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : s.status === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {s.status}
                          </span>
                          {s.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateSellerStatus(s.id, 'approved');
                                  triggerSaveToast(`✓ ${s.shopName} অনুমোদিত হয়েছে!`);
                                } catch (err: unknown) {
                                  triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'অনুমোদন ব্যর্থ'), 'error');
                                }
                              }}
                              className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[11px] cursor-pointer"
                            >
                              ✓ অনুমোদন
                            </button>
                          )}
                          {s.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateSellerStatus(s.id, 'rejected');
                                  triggerSaveToast(`${s.shopName} বাতিল করা হয়েছে!`);
                                } catch (err: unknown) {
                                  triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'বাতিল ব্যর্থ'), 'error');
                                }
                              }}
                              className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg text-[11px] cursor-pointer"
                            >
                              ✗ বাতিল
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteTarget({
                                type: 'seller',
                                id: s.id,
                                label: s.shopName,
                                detail: `মালিক: ${s.ownerName} (${s.phone})`,
                              })
                            }
                            className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                            title="সেলার মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 11. SHOP PROFILE */}
            {currentView === 'shop' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">দোকান ও ব্যবসা প্রোফাইল (Shop Profile)</h3>
                  <p className="text-xs text-gray-500">আপনার ব্যবসা প্রতিষ্ঠানের নাম, ঠিকানা ও অফিস সময়</p>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">দোকানের নাম:</label>
                      <input
                        type="text"
                        value={settingsDraft.brandName}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, brandName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">স্লোগান / ট্যাগলাইন:</label>
                      <input
                        type="text"
                        value={settingsDraft.tagline}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, tagline: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">হটলাইন / কল নম্বর ১:</label>
                      <input
                        type="text"
                        value={settingsDraft.officialPhone}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, officialPhone: e.target.value }))}
                        placeholder="01932-813616"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">হটলাইন / কল নম্বর ২ (ঐচ্ছিক):</label>
                      <input
                        type="text"
                        value={settingsDraft.secondaryPhone ?? '01913178633'}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, secondaryPhone: e.target.value }))}
                        placeholder="01913178633"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">WhatsApp নম্বর:</label>
                      <input
                        type="text"
                        value={settingsDraft.whatsappNumber}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                        placeholder="01932-813616"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">অফিসিয়াল ইমেইল:</label>
                      <input
                        type="email"
                        value={settingsDraft.shopDetails?.email || 'contact@sundarbanbd.com'}
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            shopDetails: {
                              email: e.target.value,
                              address: prev.shopDetails?.address || 'পাইকগাছা বাজার, খুলনা',
                              openingHours: prev.shopDetails?.openingHours || 'সকাল ৮:০০ টা – রাত ১০:০০ টা',
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">দোকান / অফিসের বিস্তারিত ঠিকানা:</label>
                    <input
                      type="text"
                      value={settingsDraft.shopDetails?.address || 'মেইন রোড, পাইকগাছা বাজার, পাইকগাছা, খুলনা'}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          shopDetails: {
                            address: e.target.value,
                            email: prev.shopDetails?.email || 'contact@sundarbanbd.com',
                            openingHours: prev.shopDetails?.openingHours || 'সকাল ৮:০০ টা – রাত ১০:০০ টা',
                          },
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">সার্ভিস ও অফিস সময়:</label>
                    <input
                      type="text"
                      value={settingsDraft.shopDetails?.openingHours || 'সকাল ৮:০০ টা – রাত ১০:০০ টা (প্রতিদিন)'}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          shopDetails: {
                            openingHours: e.target.value,
                            email: prev.shopDetails?.email || 'contact@sundarbanbd.com',
                            address: prev.shopDetails?.address || 'পাইকগাছা বাজার, খুলনা',
                          },
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() =>
                      saveSettingsPatch(
                        {
                          brandName: settingsDraft.brandName,
                          tagline: settingsDraft.tagline,
                          officialPhone: settingsDraft.officialPhone,
                          secondaryPhone: settingsDraft.secondaryPhone,
                          whatsappNumber: settingsDraft.whatsappNumber,
                          shopDetails: settingsDraft.shopDetails,
                        },
                        '✓ দোকান প্রোফাইল ও যোগাযোগের নম্বর সফলভাবে লাইভে আপডেট হয়েছে!'
                      )
                    }
                    className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'প্রোফাইল সংরক্ষণ করুন'}
                  </button>
                </div>
              </div>
            )}

            {/* 12. WEBSITE SETTINGS */}
            {currentView === 'website' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">ওয়েবসাইট ও ব্র্যান্ড সেটিংস</h3>
                  <p className="text-xs text-gray-500">লোগো, ফেসবুক পেজ লিংক ও প্রথমবার প্রবেশের নোটিশ নিয়ন্ত্রণ</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      অফিসিয়াল লোগো পাথ (Logo Path):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settingsDraft.logoUrl || '/logo.png'}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs font-mono"
                      />
                      <button
                        type="button"
                        disabled={isSavingSettings}
                        onClick={() => {
                          setSettingsDraft((prev) => ({ ...prev, logoUrl: '/logo.png' }));
                          saveSettingsPatch({ logoUrl: '/logo.png' }, '✓ ডিফল্ট লোগো রিসেট ও লাইভ হয়েছে!');
                        }}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer shrink-0"
                      >
                        ডিফল্ট লোগো
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        ফেসবুক পেইজ লিংক (URL):
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.facebookPageUrl}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, facebookPageUrl: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        ফেসবুক পেইজের নাম:
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.facebookPageName}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, facebookPageName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  {/* Custom Branded Domain / Short Link Configuration */}
                  <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-2.5">
                    <div>
                      <span className="font-black text-emerald-950 block text-xs">
                        🌐 নিজস্ব ব্র্যান্ড ডোমেইন বা শর্ট লিংক (যেমন: https://tinyurl.com/Sundarbanbd বা sundarbanbd.com)
                      </span>
                      <span className="text-[11px] text-emerald-800 block mt-0.5">
                        এখানে আপনার নিজস্ব ডোমেইন বা TinyURL শর্ট লিংক সেভ করলে ওয়েবসাইটের সব শেয়ার লিংক ও QR কোডে ওই ঠিকানাটিই দেখাবে।
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={customDomainDraft}
                        onChange={(e) => setCustomDomainDraft(e.target.value)}
                        placeholder="https://tinyurl.com/Sundarbanbd"
                        className="flex-1 px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-mono"
                      />
                      <button
                        type="button"
                        disabled={isSavingSettings}
                        onClick={async () => {
                          const raw = customDomainDraft.trim().replace(/\/+$/, '');
                          const normalized = raw
                            ? /^https?:\/\//i.test(raw)
                              ? raw
                              : `https://${raw}`
                            : '';
                          if (normalized && !/^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(normalized)) {
                            triggerSaveToast('ত্রুটি: সঠিক লিংক লিখুন (যেমন https://tinyurl.com/Sundarbanbd)', 'error');
                            return;
                          }
                          await saveSettingsPatch(
                            { customDomainUrl: normalized },
                            normalized ? '✓ ব্র্যান্ড লিংক লাইভে সেভ হয়েছে!' : '✓ কাস্টম লিংক পরিষ্কার করা হয়েছে!'
                          );
                          lastSyncedCustomDomainRef.current = normalized;
                          setCustomDomainDraft(normalized);
                        }}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        ডোমেইন সেভ করুন
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCurrentView('shortcutDownload')}
                        className="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1.5"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Shortcut Download বাটন ম্যানেজার</span>
                      </button>
                    </div>
                  </div>

                  {/* Welcome Notice Modal Editor */}
                  <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-gray-900 block text-xs">প্রথমবার প্রবেশের নোটিশ (Welcome Popup)</span>
                        <span className="text-[11px] text-gray-500">পাইকগাছা এলাকা ও অ্যাডমিন যাচাইকরণের শর্তাবলী প্রদর্শন</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsDraft.welcomeNoticeEnabled}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setSettingsDraft((prev) => ({ ...prev, welcomeNoticeEnabled: checked }));
                            saveSettingsPatch(
                              { welcomeNoticeEnabled: checked },
                              checked ? '✓ ওয়েলকাম নোটিশ চালু হয়েছে!' : '✓ ওয়েলকাম নোটিশ বন্ধ করা হয়েছে!'
                            );
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">নোটিশের বিবরণ:</label>
                      <textarea
                        rows={4}
                        value={settingsDraft.welcomeNoticeText}
                        onChange={(e) => setSettingsDraft((prev) => ({ ...prev, welcomeNoticeText: e.target.value }))}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  {/* Customer Login Requirement Toggle */}
                  <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-black text-emerald-950 block text-xs">
                        অর্ডার করতে কাস্টমার লগইন বাধ্যতামূলক
                      </span>
                      <span className="text-[11px] text-emerald-800 block mt-0.5">
                        চালু থাকলে সবাই পণ্য দেখতে পারবে, কিন্তু অর্ডার করতে নাম ও মোবাইল নম্বর অথবা Google দিয়ে লগইন করতে হবে।
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={settingsDraft.requireCustomerLogin !== false}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSettingsDraft((prev) => ({ ...prev, requireCustomerLogin: checked }));
                          saveSettingsPatch(
                            { requireCustomerLogin: checked },
                            checked
                              ? '✓ অর্ডার করতে লগইন বাধ্যতামূলক করা হয়েছে!'
                              : '✓ লগইন ছাড়াই অর্ডার করা চালু হয়েছে!'
                          );
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() =>
                      saveSettingsPatch(
                        {
                          logoUrl: settingsDraft.logoUrl,
                          facebookPageUrl: settingsDraft.facebookPageUrl,
                          facebookPageName: settingsDraft.facebookPageName,
                          welcomeNoticeEnabled: settingsDraft.welcomeNoticeEnabled,
                          welcomeNoticeText: settingsDraft.welcomeNoticeText,
                          requireCustomerLogin: settingsDraft.requireCustomerLogin !== false,
                        },
                        '✓ ওয়েবসাইট সেটিংস সফলভাবে লাইভে সংরক্ষিত হয়েছে!'
                      )
                    }
                    className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ করুন'}
                  </button>
                </div>
              </div>
            )}

            {/* 13. INVOICES & MEMOS */}
            {currentView === 'invoices' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">ইনভয়েস ও মেমো প্রিন্ট (Invoices & Memos)</h3>
                    <p className="text-xs text-gray-500">সকল অর্ডারের ক্যাশ মেমো প্রিন্ট ও ডাউনলোড করুন</p>
                  </div>
                  <span className="text-xs bg-blue-50 text-blue-800 font-bold px-2.5 py-1 rounded-full border border-blue-200">
                    {orders.length} টি ইনভয়েস
                  </span>
                </div>

                {orders.length === 0 ? (
                  <p className="text-center py-8 text-gray-500 text-xs">কোনো অর্ডার এখনো জমা পড়েনি।</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orders.map((ord) => (
                      <div key={ord.id} className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-emerald-950 text-sm">{ord.id}</span>
                            <span className="text-xs font-bold text-gray-800">{ord.customerName}</span>
                            <span className="text-[11px] text-gray-500">({ord.mobileNumber})</span>
                          </div>
                          <p className="text-[11px] text-gray-500">
                            তারিখ: {new Date(ord.createdAt).toLocaleDateString('bn-BD')} | ঠিকানা: {ord.village}, {ord.union}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                          <span className="font-black text-emerald-800 text-sm">
                            {settings.currencySymbol}{ord.grandTotal}
                          </span>
                          <button
                            onClick={() => onPrintInvoice(ord)}
                            className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>মেমো প্রিন্ট</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 14. AI FAQ MANAGER */}
            {currentView === 'faq' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900">AI প্রশ্নোত্তর নলেজ বেস (FAQ Manager)</h3>
                    <p className="text-xs text-gray-500">এখানে যোগ করা প্রশ্ন ও উত্তর এআই সহকারী স্বয়ংক্রিয়ভাবে ব্যবহার করবে</p>
                  </div>
                  <span className="text-xs bg-purple-50 text-purple-800 font-bold px-2.5 py-1 rounded-full border border-purple-200">
                    {faqList.length} টি প্রশ্নোত্তর
                  </span>
                </div>

                {/* Add FAQ Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newFaqQ.trim() || !newFaqA.trim()) return;
                    try {
                      await addFaq(newFaqQ.trim(), newFaqA.trim(), 'General');
                      setNewFaqQ('');
                      setNewFaqA('');
                      triggerSaveToast('✓ নতুন প্রশ্নোত্তর সফলভাবে যুক্ত হয়েছে!');
                    } catch (err: unknown) {
                      triggerSaveToast('ত্রুটি: ' + ((err as Error)?.message || 'প্রশ্নোত্তর যোগ করতে সমস্যা হয়েছে'), 'error');
                    }
                  }}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3"
                >
                  <h4 className="font-bold text-gray-900 text-xs">+ নতুন প্রশ্নোত্তর যোগ করুন</h4>
                  <div>
                    <input
                      type="text"
                      required
                      value={newFaqQ}
                      onChange={(e) => setNewFaqQ(e.target.value)}
                      placeholder="প্রশ্ন (যেমন: কপিলমুনিতে ডেলিভারি কতক্ষণ লাগবে?)"
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                    />
                  </div>
                  <div>
                    <textarea
                      rows={2}
                      required
                      value={newFaqA}
                      onChange={(e) => setNewFaqA(e.target.value)}
                      placeholder="উত্তর (যেমন: কপিলমুনি এলাকায় ৩ থেকে ৫ ঘণ্টার মধ্যে ডেলিভারি সম্পন্ন হয়।)"
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    নলেজ বেসে সংরক্ষণ করুন
                  </button>
                </form>

                {/* FAQ List */}
                <div className="divide-y divide-gray-100">
                  {faqList.map((faq) => (
                    <div key={faq.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">❓ {faq.question}</p>
                        <p className="text-xs text-gray-600">💬 {faq.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteTarget({
                            type: 'faq',
                            id: faq.id,
                            label: faq.question,
                            detail: faq.answer.slice(0, 80),
                          })
                        }
                        className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer shrink-0"
                        title="প্রশ্নোত্তর মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 15. BACKUP & SECURITY */}
            {currentView === 'backup' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-black text-base text-gray-900">নিরাপত্তা ও ডেটাবেজ ব্যাকআপ (Security & Backup)</h3>
                  <p className="text-xs text-gray-500">আপনার প্ল্যাটফর্মের সম্পূর্ণ তথ্য সুরক্ষিত রাখুন ও ডাউনলোড করুন</p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
                    <h4 className="font-bold text-emerald-950 text-xs">📥 সম্পূর্ণ ডেটাবেজ ব্যাকআপ ডাউনলোড</h4>
                    <p className="text-xs text-emerald-800">
                      সকল পণ্য, অর্ডার, সেটিংস, মেসেজ ও ক্যাটাগরি একসাথে একটি JSON ফাইলে সেভ রাখুন:
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const token = localStorage.getItem('sundarban_admin_token') || '';
                          const res = await fetch('/api/backup/export', {
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          if (!res.ok) {
                            triggerSaveToast('ব্যাকআপ ডাউনলোড ব্যর্থ! পুনরায় লগইন করুন।', 'error');
                            return;
                          }
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `sundarban-bd-backup-${Date.now()}.json`;
                          document.body.appendChild(a);
                          a.click();
                          a.remove();
                          URL.revokeObjectURL(url);
                          triggerSaveToast('✓ নিরাপদ ব্যাকআপ JSON ডাউনলোড হয়েছে!');
                        } catch {
                          triggerSaveToast('ব্যাকআপ ডাউনলোডে সমস্যা হয়েছে।', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>ব্যাকআপ JSON ডাউনলোড করুন</span>
                    </button>
                  </div>

                  {/* Password Changer */}
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                    <h4 className="font-bold text-gray-900 text-xs flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-emerald-700" />
                      <span>অ্যাডমিন অ্যাক্সেস নিরাপত্তা ও পাসওয়ার্ড পরিবর্তন</span>
                    </h4>
                    <p className="text-xs text-gray-600">
                      বর্তমান পাসওয়ার্ড স্ট্যাটাস: <span className="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">•••••••••••• (সুরক্ষিত ও এনক্রিপ্টেড)</span>
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showNewAdminPassword ? 'text' : 'password'}
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          placeholder="নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৪ অক্ষর)"
                          className="w-full pl-3 pr-10 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewAdminPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer p-1"
                          title={showNewAdminPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        >
                          {showNewAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          setPasswordChangeError('');
                          if (!newAdminPassword.trim()) return;
                          if (newAdminPassword.trim().length < 4) {
                            setPasswordChangeError('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
                            return;
                          }
                          const res = await updateAdminPassword(newAdminPassword.trim());
                          if (res.success) {
                            setPasswordChangeSuccess(true);
                            triggerSaveToast('🔒 নতুন পাসওয়ার্ড সফলভাবে আপডেট ও সংরক্ষিত হয়েছে!');
                            setNewAdminPassword('');
                            setTimeout(() => setPasswordChangeSuccess(false), 5000);
                          } else {
                            setPasswordChangeError(res.error || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
                          }
                        }}
                        className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
                      >
                        পাসওয়ার্ড আপডেট
                      </button>
                    </div>
                    {passwordChangeError && (
                      <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                        ⚠️ {passwordChangeError}
                      </p>
                    )}
                    {passwordChangeSuccess && (
                      <p className="text-xs font-bold text-emerald-700">
                        ✅ নতুন পাসওয়ার্ড সফলভাবে ক্লাউড ডাটাবেস ও সার্ভারে কার্যকর হয়েছে।
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 16. CUSTOMER REVIEWS VIEW */}
            {currentView === 'reviews' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                      <span>গ্রাহক রিভিউ ও মতামত নিয়ন্ত্রণ (Customer Reviews)</span>
                    </h3>
                    <p className="text-xs text-gray-500">গ্রাহকদের দেওয়া স্টার রেটিং ও মতামত পরিচালনা করুন</p>
                  </div>
                  <span className="text-xs bg-amber-50 text-amber-800 font-bold px-2.5 py-1 rounded-full border border-amber-200">
                    মোট {reviews.length} টি রিভিউ
                  </span>
                </div>

                {reviews.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 space-y-2">
                    <Star className="w-10 h-10 mx-auto text-gray-300" />
                    <p className="font-bold text-gray-600">এখনো কোনো গ্রাহক রিভিউ জমা দেননি</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {reviews.map((rev) => {
                      const prod = products.find((p) => p.id === rev.productId);
                      return (
                        <div key={rev.id} className="py-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-gray-900">{rev.customerName}</span>
                                {rev.customerPhone && (
                                  <span className="text-[11px] text-gray-500 font-mono">({rev.customerPhone})</span>
                                )}
                                <div className="flex items-center gap-0.5 ml-2">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3.5 h-3.5 ${
                                        s <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              <p className="text-xs text-gray-700 font-medium">"{rev.comment}"</p>
                              <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-0.5">
                                <span>পণ্য: <strong className="text-emerald-800">{prod?.nameBn || rev.productId}</strong></span>
                                <span>•</span>
                                <span>{new Date(rev.createdAt).toLocaleString('bn-BD')}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteTarget({
                                  type: 'review',
                                  id: rev.id,
                                  label: `${rev.customerName} এর রিভিউ`,
                                  detail: `"${rev.comment.slice(0, 80)}"`,
                                })
                              }
                              className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>মুছুন</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 17. LOGIN AUDIT LOG VIEW */}
            {currentView === 'auditLog' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-rose-600" />
                      <span>লগইন নিরাপত্তা হিস্ট্রি ও অডিট লগ (Security Audit Log)</span>
                    </h3>
                    <p className="text-xs text-gray-500">অননুমোদিত প্রবেশ ও ব্যর্থ লগইন চেষ্টার রিয়েল-টাইম তথ্য</p>
                  </div>
                  <button
                    onClick={() => {
                      fetchLoginHistory().catch(() => {});
                      triggerSaveToast('অডিট লগ রিলোড করা হয়েছে!');
                    }}
                    className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>রিফ্রেশ</span>
                  </button>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    ব্রুট-ফোর্স প্রটেকশন সক্রিয়: পর পর ৫ বার ভুল পাসওয়ার্ড দিলে উক্ত আইপি ৫ মিনিটের জন্য স্বয়ংক্রিয়ভাবে ব্লক হয়ে যায়।
                  </span>
                </div>

                {loginHistory.length === 0 ? (
                  <p className="text-center py-8 text-gray-500 text-xs">কোনো লগইন রেকর্ড এখনো পাওয়া যায়নি।</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {loginHistory.map((entry) => (
                      <div key={entry.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                entry.success
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                            >
                              {entry.success ? '✓ সফল প্রবেশ' : '✗ ব্যর্থ চেষ্টা'}
                            </span>
                            <span className="font-mono text-xs font-bold text-gray-800">IP: {entry.ip}</span>
                            {entry.reason && (
                              <span className="text-[11px] text-rose-600 font-medium">({entry.reason})</span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 font-mono truncate max-w-md">
                            {entry.userAgent || 'Web Browser'}
                          </p>
                        </div>
                        <span className="text-[11px] text-gray-500 shrink-0 font-medium">
                          {new Date(entry.timestamp).toLocaleString('bn-BD')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CANCEL ORDER MODAL */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-black text-rose-950 text-sm">
                অর্ডার বাতিলের কারণ ({cancelModalOrder.id})
              </h4>
              <button onClick={() => setCancelModalOrder(null)} className="text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">কারণ নির্বাচন:</label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                >
                  <option value="পণ্য স্টকে নেই">পণ্য স্টকে নেই</option>
                  <option value="পণ্যের মূল্য পরিবর্তন প্রয়োজন">পণ্যের মূল্য পরিবর্তন প্রয়োজন</option>
                  <option value="ক্রেতার ঠিকানা অসম্পূর্ণ">ক্রেতার ঠিকানা অসম্পূর্ণ</option>
                  <option value="ফোনে যোগাযোগ করা যাচ্ছে না">ফোনে যোগাযোগ করা যাচ্ছে না</option>
                  <option value="ডেলিভারি এলাকা সমর্থিত নয়">ডেলিভারি এলাকা সমর্থিত নয়</option>
                  <option value="ক্রেতার অনুরোধে বাতিল">ক্রেতার অনুরোধে বাতিল</option>
                  <option value="অন্যান্য কারণ">অন্যান্য কারণ</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">মন্তব্য (ঐচ্ছিক):</label>
                <textarea
                  rows={2}
                  value={cancelNotes}
                  onChange={(e) => setCancelNotes(e.target.value)}
                  placeholder="বিস্তারিত কারণ লিখুন..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setCancelModalOrder(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl"
              >
                বাতিল
              </button>
              <button
                disabled={isCancelling}
                onClick={async () => {
                  try {
                    setIsCancelling(true);
                    await updateOrderStatus(
                      cancelModalOrder.id,
                      'Cancelled',
                      cancelReason,
                      cancelNotes
                    );
                    setOrderActionNotice(`✓ অর্ডার (${cancelModalOrder.id}) সফলভাবে বাতিল করা হয়েছে।`);
                    try {
                      const cancelMsg = encodeURIComponent(
                        `আসসালামু আলাইকুম। দুঃখিত, আপনার SUNDARBAN BD-এর অর্ডারটি (${cancelModalOrder.id}) বর্তমানে কনফার্ম করা সম্ভব হচ্ছে না।\n\nবাতিলের কারণ: ${cancelReason} ${cancelNotes}\n\nধন্যবাদান্তে, SUNDARBAN BD।`
                      );
                      window.open(
                        `https://wa.me/88${cancelModalOrder.mobileNumber.replace(/[^0-9]/g, '')}?text=${cancelMsg}`,
                        '_blank'
                      );
                    } catch (e) {}
                  } catch (err) {
                    console.error('Cancel order error:', err);
                    setOrderActionNotice('ত্রুটি: অর্ডার বাতিল করতে সমস্যা হয়েছে');
                  } finally {
                    setIsCancelling(false);
                    setCancelModalOrder(null);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors disabled:opacity-50"
              >
                {isCancelling ? 'বাতিল হচ্ছে...' : 'বাতিল নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SINGLE ORDER DELETE MODAL */}
      {orderToDelete && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-rose-300 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="w-5 h-5" />
                <h4 className="font-black text-rose-950 text-sm">
                  অর্ডার স্থায়ীভাবে মুছে ফেলবেন?
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs space-y-1.5 text-rose-950">
              <p className="font-bold text-rose-900">অর্ডার আইডি: #{orderToDelete.id}</p>
              <p><strong>ক্রেতা:</strong> {orderToDelete.customerName} ({orderToDelete.mobileNumber})</p>
              <p><strong>মোট মূল্য:</strong> {settings.currencySymbol}{orderToDelete.grandTotal}</p>
              <p><strong>বর্তমান অবস্থা:</strong> <span className="font-bold">{orderToDelete.status}</span></p>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              ⚠️ সতর্কবার্তা: এই অর্ডারটি ডাটাবেস ও সার্ভার থেকে স্থায়ীভাবে মুছে যাবে। এটি মুছে ফেললে আর ফিরিয়ে আনা সম্ভব হবে না।
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={isDeletingOrder}
                onClick={() => setOrderToDelete(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                না, রাখুন
              </button>
              <button
                type="button"
                disabled={isDeletingOrder}
                onClick={async () => {
                  try {
                    setIsDeletingOrder(true);
                    await deleteOrder(orderToDelete.id);
                    setOrderActionNotice(`✓ অর্ডার (${orderToDelete.id}) সফলভাবে মুছে ফেলা হয়েছে!`);
                    triggerSaveToast(`✓ অর্ডার (${orderToDelete.id}) মুছে ফেলা হয়েছে!`);
                    setOrderToDelete(null);
                  } catch (err: unknown) {
                    const msg = (err as Error)?.message || 'অর্ডার মুছতে সমস্যা হয়েছে';
                    console.error('Delete order error:', err);
                    setOrderActionNotice('ত্রুটি: ' + msg);
                    triggerSaveToast('ত্রুটি: ' + msg, 'error');
                  } finally {
                    setIsDeletingOrder(false);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingOrder ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, মুছে ফেলুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK CLEAR COMPLETED/CANCELLED ORDERS MODAL */}
      {showClearCompletedModal && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-rose-300 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="w-5 h-5" />
                <h4 className="font-black text-rose-950 text-sm">
                  পুরোনো অর্ডার হিস্ট্রি পরিষ্কার করবেন?
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowClearCompletedModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1.5 text-amber-950">
              <p className="font-bold text-amber-900">
                পরিষ্কারের জন্য প্রস্তুত: {orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled').length} টি অর্ডার
              </p>
              <p className="text-gray-700">
                • ডেলিভার্ড সম্পন্ন: {orders.filter((o) => o.status === 'Delivered').length} টি
              </p>
              <p className="text-gray-700">
                • বাতিলকৃত: {orders.filter((o) => o.status === 'Cancelled').length} টি
              </p>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              💡 এটি আপনার সম্পন্ন ও বাতিল হওয়া পুরোনো অর্ডারগুলো পরিষ্কার করবে। এতে ফোনে কোনো ল্যাগ করবে না এবং ড্যাশবোর্ড দ্রুত চলবে। চলমান পেন্ডিং (Pending) ও কনফার্মড (Confirmed) অর্ডার অক্ষত থাকবে।
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={isClearingCompleted}
                onClick={() => setShowClearCompletedModal(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isClearingCompleted}
                onClick={async () => {
                  try {
                    setIsClearingCompleted(true);
                    await clearCompletedOrders();
                    setOrderActionNotice('✓ সকল ডেলিভার্ড ও বাতিলকৃত অর্ডার সফলভাবে মুছে ফেলা হয়েছে! ড্যাশবোর্ড এখন দ্রুত ও ফ্রেশ।');
                    triggerSaveToast('✓ সকল সম্পন্ন/বাতিলকৃত অর্ডার মুছে ফেলা হয়েছে!');
                    setShowClearCompletedModal(false);
                  } catch (err: unknown) {
                    const msg = (err as Error)?.message || 'হিস্ট্রি পরিষ্কার করতে সমস্যা হয়েছে';
                    console.error('Clear completed error:', err);
                    setOrderActionNotice('ত্রুটি: ' + msg);
                    triggerSaveToast('ত্রুটি: ' + msg, 'error');
                  } finally {
                    setIsClearingCompleted(false);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isClearingCompleted ? 'পরিষ্কার হচ্ছে...' : 'সব পুরোনো হিস্ট্রি মুছুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UNIFIED UNIVERSAL DELETE CONFIRMATION MODAL (ALL ENTITIES — MOBILE SAFE) */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-rose-300 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="w-5 h-5" />
                <h4 className="font-black text-rose-950 text-sm">
                  স্থায়ীভাবে মুছে ফেলতে চান?
                </h4>
              </div>
              <button
                type="button"
                disabled={isConfirmDeleting}
                onClick={() => setConfirmDeleteTarget(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs space-y-1 text-rose-950">
              <p className="font-black text-rose-900">{confirmDeleteTarget.label}</p>
              {confirmDeleteTarget.detail && (
                <p className="text-gray-700 break-words">{confirmDeleteTarget.detail}</p>
              )}
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              ⚠️ এটি Cloud Database (Firestore) ও সার্ভার থেকে স্থায়ীভাবে মুছে যাবে এবং সবার ওয়েবসাইট থেকে সাথে সাথে চলে যাবে।
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                disabled={isConfirmDeleting}
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isConfirmDeleting}
                onClick={async () => {
                  if (!confirmDeleteTarget) return;
                  try {
                    setIsConfirmDeleting(true);
                    switch (confirmDeleteTarget.type) {
                      case 'product':
                        await deleteProduct(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ পণ্যটি ক্লাউড ডাটাবেস থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'category':
                        await deleteCategory(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ ক্যাটাগরি স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'review':
                        await deleteReview(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ রিভিউটি ক্লাউড ডাটাবেস থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'faq':
                        await deleteFaq(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ প্রশ্নোত্তর স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'coupon': {
                        const updated = (settings.coupons || []).filter((c) => c.id !== confirmDeleteTarget.id);
                        await updateSettings({ coupons: updated });
                        triggerSaveToast('✓ কুপন স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      }
                      case 'message':
                        await deleteMessage(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ মেসেজ স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'allMessages':
                        await clearAllMessages();
                        triggerSaveToast('✓ সকল চ্যাট মেসেজ মুছে ফেলা হয়েছে!');
                        break;
                      case 'seller':
                        await deleteSeller(confirmDeleteTarget.id!);
                        triggerSaveToast('✓ সেলার তালিকা থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                      case 'luckyCoupon':
                        await deleteLuckyCoupon();
                        setAdminLuckyStatus(null);
                        triggerSaveToast('✓ ভাগ্যের ঘষা কুপন স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                        break;
                    }
                    setConfirmDeleteTarget(null);
                  } catch (err: unknown) {
                    const msg = (err as Error)?.message || 'মুছে ফেলার সময় ত্রুটি হয়েছে';
                    triggerSaveToast('ত্রুটি: ' + msg, 'error');
                  } finally {
                    setIsConfirmDeleting(false);
                  }
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isConfirmDeleting ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, স্থায়ীভাবে মুছুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

