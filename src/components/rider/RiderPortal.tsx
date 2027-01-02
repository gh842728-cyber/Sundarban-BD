import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bike,
  Phone,
  MessageCircle,
  MapPin,
  RefreshCw,
  LogOut,
  KeyRound,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Package,
  AlertCircle,
  X,
  Navigation,
} from 'lucide-react';
import { RiderOrder } from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../../utils/phoneUtils';

const RIDER_TOKEN_KEY = 'sundarban_rider_token';
const RIDER_NAME_KEY = 'sundarban_rider_name';

type RiderTab = 'pending' | 'onway' | 'done';

const PENDING_STATUSES = new Set(['Pending', 'Confirmed', 'Processing', 'Packed']);
const CANCEL_REASONS = [
  'কাস্টমার ফোন ধরেননি',
  'কাস্টমার অর্ডার বাতিল করেছেন',
  'ঠিকানা খুঁজে পাওয়া যায়নি',
  'অন্য সময় ডেলিভারি চান',
];

export const RiderPortal: React.FC = () => {
  const { settings } = useStore();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(RIDER_TOKEN_KEY));
  const [riderName, setRiderName] = useState<string>(() => localStorage.getItem(RIDER_NAME_KEY) || '');
  const [verifying, setVerifying] = useState<boolean>(() => Boolean(localStorage.getItem(RIDER_TOKEN_KEY)));

  // Login form
  const [loginName, setLoginName] = useState(() => localStorage.getItem(RIDER_NAME_KEY) || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Orders
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [activeTab, setActiveTab] = useState<RiderTab>('pending');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Confirm delivered / cancel modal
  const [confirmDeliver, setConfirmDeliver] = useState<RiderOrder | null>(null);
  const [codCollected, setCodCollected] = useState(true);
  const [cancelOrder, setCancelOrder] = useState<RiderOrder | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);

  // Password change modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showChangePw, setShowChangePw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const fetchOrders = useCallback(
    async (overrideToken?: string) => {
      const useToken = overrideToken || token;
      if (!useToken) return;
      try {
        setLoadingOrders(true);
        const res = await fetch('/api/rider/orders', {
          headers: { Authorization: `Bearer ${useToken}` },
        });
        if (res.status === 401) {
          localStorage.removeItem(RIDER_TOKEN_KEY);
          setToken(null);
          return;
        }
        const data = await res.json();
        if (Array.isArray(data?.orders)) {
          setOrders(data.orders);
        }
      } catch {
        showToast('অর্ডার লোড করা যায়নি, ইন্টারনেট চেক করুন।', 'error');
      } finally {
        setLoadingOrders(false);
      }
    },
    [token, showToast]
  );

  // Verify existing token on mount
  useEffect(() => {
    const saved = localStorage.getItem(RIDER_TOKEN_KEY);
    if (!saved) {
      setVerifying(false);
      return;
    }
    fetch('/api/rider/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: saved }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.valid) {
          setToken(saved);
          if (data.riderName) {
            setRiderName(data.riderName);
            localStorage.setItem(RIDER_NAME_KEY, data.riderName);
          }
          void fetchOrders(saved);
        } else {
          localStorage.removeItem(RIDER_TOKEN_KEY);
          setToken(null);
        }
      })
      .catch(() => {})
      .finally(() => setVerifying(false));
  }, [fetchOrders]);

  // Auto-refresh orders every 30s while logged in
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      void fetchOrders(token);
    }, 30000);
    return () => clearInterval(interval);
  }, [token, fetchOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPassword.trim()) {
      setLoginError('রাইডার পাসওয়ার্ড লিখুন।');
      return;
    }
    try {
      setLoginLoading(true);
      setLoginError('');
      const res = await fetch('/api/rider/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: loginPassword.trim(),
          identifier: loginName.trim(),
          riderName: loginName.trim() || 'রাইডার',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setLoginError(data?.error || 'লগইন করা যায়নি।');
        return;
      }
      localStorage.setItem(RIDER_TOKEN_KEY, data.token);
      localStorage.setItem(RIDER_NAME_KEY, data.riderName || 'রাইডার');
      setToken(data.token);
      setRiderName(data.riderName || 'রাইডার');
      setLoginPassword('');
      void fetchOrders(data.token);
    } catch {
      setLoginError('সার্ভারের সাথে সংযোগ পাওয়া যায়নি।');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    const cur = token;
    localStorage.removeItem(RIDER_TOKEN_KEY);
    setToken(null);
    setOrders([]);
    if (cur) {
      await fetch('/api/rider/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cur}` },
      }).catch(() => {});
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    status: 'Out for Delivery' | 'Delivered' | 'Cancelled',
    options?: { note?: string; codCollected?: boolean }
  ) => {
    if (!token) return;
    try {
      setBusyOrderId(orderId);
      const res = await fetch(`/api/rider/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          note: options?.note || '',
          codCollected: options?.codCollected,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'আপডেট ব্যর্থ হয়েছে।');
      }
      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.id === data.order.id ? data.order : o)));
      }
      const label =
        status === 'Delivered'
          ? 'ডেলিভারি সম্পন্ন হয়েছে'
          : status === 'Out for Delivery'
          ? 'ডেলিভারির পথে হিসেবে আপডেট হয়েছে'
          : 'অর্ডার বাতিল নোট সংরক্ষিত হয়েছে';
      showToast(label, 'success');
      setConfirmDeliver(null);
      setCancelOrder(null);
    } catch (err: any) {
      showToast(err?.message || 'স্ট্যাটাস আপডেট করা যায়নি।', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (newPw.trim().length < 4) {
      setPwMsg({ type: 'error', text: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' });
      return;
    }
    try {
      setPwBusy(true);
      setPwMsg(null);
      const res = await fetch('/api/rider/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currentPw.trim(),
          newPassword: newPw.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।');
      }
      setPwMsg({ type: 'success', text: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!' });
      setCurrentPw('');
      setNewPw('');
      setTimeout(() => {
        setPwModalOpen(false);
        setPwMsg(null);
      }, 1500);
    } catch (err: any) {
      setPwMsg({ type: 'error', text: err?.message || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' });
    } finally {
      setPwBusy(false);
    }
  };

  const pendingOrders = useMemo(() => orders.filter((o) => PENDING_STATUSES.has(o.status)), [orders]);
  const onWayOrders = useMemo(() => orders.filter((o) => o.status === 'Out for Delivery'), [orders]);
  const doneOrders = useMemo(
    () => orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled' || o.status === 'Returned'),
    [orders]
  );

  const visibleOrders =
    activeTab === 'pending' ? pendingOrders : activeTab === 'onway' ? onWayOrders : doneOrders;

  const dailySummary = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    const isToday = (iso?: string) => {
      if (!iso) return false;
      const dt = new Date(iso);
      return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
    };

    let todayDelivered = 0;
    let todayCodCollected = 0;
    let pendingCod = 0;

    for (const o of orders) {
      const isCod = o.paymentMethod === 'Cash on Delivery';
      const total = Number(o.grandTotal) || 0;
      if (o.status === 'Delivered' && isToday(o.updatedAt || o.createdAt)) {
        todayDelivered += 1;
        if (isCod && o.paymentStatus === 'Paid') {
          todayCodCollected += total;
        }
      }
      if (
        (PENDING_STATUSES.has(o.status) || o.status === 'Out for Delivery') &&
        isCod &&
        o.paymentStatus !== 'Paid'
      ) {
        pendingCod += total;
      }
    }

    return { todayDelivered, todayCodCollected, pendingCod };
  }, [orders]);

  if (verifying) {
    return (
      <div className="min-h-screen bg-emerald-950 flex items-center justify-center text-white text-sm font-bold p-4">
        SBD Rider লোড হচ্ছে...
      </div>
    );
  }

  // Login Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2">
            <BrandLogo size="md" customLogoUrl={settings.logoUrl} />
            <div className="inline-flex items-center gap-1.5 text-emerald-800 text-xs font-bold pt-1">
              <Bike className="w-4 h-4" />
              <span>SUNDARBAN BD ডেলিভারি রাইডার</span>
            </div>
            <h1 className="text-xl font-black text-gray-900">রাইডার প্যানেল লগইন</h1>
            <p className="text-xs text-gray-500">
              অ্যাডমিনের দেওয়া আপনার নাম বা মোবাইল নম্বর এবং আলাদা পাসওয়ার্ড দিন
            </p>
          </div>

          {settings.riderEnabled === false && (
            <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-xl p-3 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>রাইডার প্যানেলটি বর্তমানে বন্ধ রাখা হয়েছে। ভবিষ্যতে ব্যবহার করতে অ্যাডমিন → রাইডার থেকে চালু করে নিন।</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">রাইডারের নাম বা মোবাইল নম্বর</label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="যেমন: করিম অথবা 017..."
                autoComplete="username"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">রাইডার পাসওয়ার্ড</label>
              <div className="relative">
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="পাসওয়ার্ড লিখুন"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-gray-800 cursor-pointer"
                  aria-label="পাসওয়ার্ড দেখান"
                >
                  {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              {loginLoading ? 'যাচাই হচ্ছে...' : 'রাইডার প্যানেলে প্রবেশ করুন'}
            </button>
          </form>

          <p className="text-[11px] text-center text-gray-500">
            পাসওয়ার্ড ভুলে গেলে অ্যাডমিন প্যানেল (রাইডার সেকশন) থেকে আপনার পাসওয়ার্ড নতুন করে সেট করে নিন।
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-emerald-900 text-white px-4 py-3 shadow-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bike className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm font-black truncate">SBD Rider</h1>
              <p className="text-[11px] text-emerald-200 truncate">{riderName || 'ডেলিভারি রাইডার'}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void fetchOrders()}
              disabled={loadingOrders}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setPwMsg(null);
                setPwModalOpen(true);
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="পাসওয়ার্ড পরিবর্তন"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white transition-colors cursor-pointer"
              title="লগআউট"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-3 pt-4 space-y-4">
        {/* Daily COD Summary Strip */}
        <section className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl border border-gray-200 p-3 text-center shadow-2xs">
            <p className="text-[10px] sm:text-[11px] font-bold text-gray-500">আজকের ডেলিভারি</p>
            <p className="text-lg sm:text-xl font-black text-emerald-800 tabular-nums mt-0.5">
              {dailySummary.todayDelivered}
            </p>
          </div>
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-3 text-center shadow-2xs">
            <p className="text-[10px] sm:text-[11px] font-bold text-emerald-800">আজকের ক্যাশ সংগ্রহ</p>
            <p className="text-lg sm:text-xl font-black text-emerald-950 tabular-nums mt-0.5">
              ৳{dailySummary.todayCodCollected}
            </p>
          </div>
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-3 text-center shadow-2xs">
            <p className="text-[10px] sm:text-[11px] font-bold text-amber-900">বাকি ক্যাশ (COD)</p>
            <p className="text-lg sm:text-xl font-black text-amber-950 tabular-nums mt-0.5">
              ৳{dailySummary.pendingCod}
            </p>
          </div>
        </section>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
              activeTab === 'pending'
                ? 'bg-emerald-800 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            অপেক্ষমান ({pendingOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('onway')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
              activeTab === 'onway'
                ? 'bg-amber-400 text-gray-950'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            পথে আছে ({onWayOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('done')}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
              activeTab === 'done'
                ? 'bg-slate-800 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            সম্পন্ন ({doneOrders.length})
          </button>
        </div>

        {/* Orders List */}
        {loadingOrders && orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
            অর্ডার লোড হচ্ছে...
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
            <Package className="w-8 h-8 text-gray-400 mx-auto" />
            <p className="text-sm font-bold text-gray-700">এই তালিকায় কোনো অর্ডার নেই</p>
            <p className="text-xs text-gray-500">নতুন অর্ডার এলে রিফ্রেশ বাটনে চাপ দিন।</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleOrders.map((order) => {
              const phoneClean = cleanBdPhoneNumber(order.mobileNumber).replace(/-/g, '');
              const fullAddress = [
                order.houseRoadAddress,
                order.village,
                order.union,
                order.upazila,
                order.district,
              ]
                .filter(Boolean)
                .join(', ');
              const isCod = order.paymentMethod === 'Cash on Delivery';
              const isPaid = order.paymentStatus === 'Paid';
              const isBusy = busyOrderId === order.id;

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 shadow-2xs"
                >
                  {/* Top metadata row (unboxed) */}
                  <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-gray-900 tabular-nums">
                        {order.id} · {order.customerName}
                      </p>
                      <p className="text-xs text-gray-500 tabular-nums">
                        {order.mobileNumber} · {order.status}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-gray-500">
                        {isPaid ? 'পরিশোধিত' : isCod ? 'ক্যাশ নিতে হবে' : order.paymentMethod}
                      </p>
                      <p className="text-lg font-black text-emerald-800 tabular-nums">
                        ৳{order.grandTotal}
                      </p>
                    </div>
                  </div>

                  {/* Address + 1-tap Google Maps Shortcut */}
                  <div className="flex items-start justify-between gap-2 text-xs sm:text-sm text-gray-800">
                    <div className="flex items-start gap-2 min-w-0">
                      <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span className="leading-snug">{fullAddress || 'ঠিকানা উল্লেখ নেই'}</span>
                    </div>
                    {fullAddress && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold shrink-0 whitespace-nowrap"
                        title="Google Maps-এ ঠিকানা দেখুন"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>ম্যাপ</span>
                      </a>
                    )}
                  </div>

                  {/* Items summary */}
                  <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-xs text-gray-700">
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          {item.productNameBn}
                          {item.selectedSize ? ` (${item.selectedSize})` : ''}
                          {item.selectedColor ? ` - ${item.selectedColor}` : ''}
                        </span>
                        <span className="font-bold text-gray-900 shrink-0 tabular-nums">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                    ))}
                    {order.notes && (
                      <p className="pt-1.5 border-t border-gray-200 text-amber-900 font-medium">
                        নোট: {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Direct Call & WhatsApp */}
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`tel:${phoneClean}`}
                      className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>কল করুন</span>
                    </a>
                    <a
                      href={buildWhatsAppChatUrl(
                        order.mobileNumber,
                        `আসসালামু আলাইকুম ${order.customerName}! SUNDARBAN BD থেকে আপনার অর্ডার ${order.id} ডেলিভারির জন্য যোগাযোগ করছি।`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Status Actions */}
                  {(PENDING_STATUSES.has(order.status) || order.status === 'Out for Delivery') && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {PENDING_STATUSES.has(order.status) && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void updateOrderStatus(order.id, 'Out for Delivery')}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                        >
                          ডেলিভারির পথে বের হলাম
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setCodCollected(true);
                          setConfirmDeliver(order);
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>ডেলিভারি সম্পন্ন</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setCancelReason(CANCEL_REASONS[0]);
                          setCancelOrder(order);
                        }}
                        className="py-2.5 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        title="বাতিল বা পাওয়া যায়নি"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Confirm Delivered Modal */}
      {confirmDeliver && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConfirmDeliver(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-gray-900">
              ডেলিভারি সম্পন্ন নিশ্চিত করুন
            </h3>
            <p className="text-xs text-gray-600 tabular-nums">
              অর্ডার {confirmDeliver.id} · {confirmDeliver.customerName} · মোট ৳{confirmDeliver.grandTotal}
            </p>
            {confirmDeliver.paymentMethod === 'Cash on Delivery' && (
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={codCollected}
                  onChange={(e) => setCodCollected(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>ক্যাশ টাকা (৳{confirmDeliver.grandTotal}) বুঝে পেয়েছি</span>
              </label>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeliver(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={busyOrderId === confirmDeliver.id}
                onClick={() =>
                  void updateOrderStatus(confirmDeliver.id, 'Delivered', {
                    codCollected,
                    note:
                      confirmDeliver.paymentMethod === 'Cash on Delivery'
                        ? codCollected
                          ? `ক্যাশ ৳${confirmDeliver.grandTotal} সংগ্রহ করা হয়েছে`
                          : 'ডেলিভারি সম্পন্ন (টাকা বকেয়া)'
                        : 'ডেলিভারি সম্পন্ন হয়েছে',
                  })
                }
                className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
              >
                নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setCancelOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-gray-900">বাতিল / পাওয়া যায়নি কারণ</h3>
            <div className="space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <label
                  key={reason}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-800 cursor-pointer hover:bg-gray-50"
                >
                  <input
                    type="radio"
                    name="riderCancelReason"
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="accent-rose-600"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={busyOrderId === cancelOrder.id}
                onClick={() =>
                  void updateOrderStatus(cancelOrder.id, 'Cancelled', { note: cancelReason })
                }
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                বাতিল করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPwModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-black text-gray-900">রাইডার পাসওয়ার্ড পরিবর্তন</h3>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">বর্তমান পাসওয়ার্ড</label>
                <input
                  type={showChangePw ? 'text' : 'password'}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">নতুন পাসওয়ার্ড</label>
                <div className="relative">
                  <input
                    type={showChangePw ? 'text' : 'password'}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    required
                    minLength={4}
                    className="w-full px-3 py-2.5 pr-10 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowChangePw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-500 cursor-pointer"
                  >
                    {showChangePw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {pwMsg && (
                <p
                  className={`text-xs font-bold p-2.5 rounded-xl ${
                    pwMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  {pwMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={pwBusy}
                className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
              >
                {pwBusy ? 'সংরক্ষণ হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold text-white ${
            toast.type === 'success' ? 'bg-emerald-800' : 'bg-rose-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
};
