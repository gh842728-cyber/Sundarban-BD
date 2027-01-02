import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Package,
  RefreshCw,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { Order } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';

interface CustomerOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackOrder: (orderId: string, phone?: string) => void;
}

export const CustomerOrdersModal: React.FC<CustomerOrdersModalProps> = ({
  isOpen,
  onClose,
  onTrackOrder,
}) => {
  const { activeCustomerProfile, getCustomerAuthToken, openLoginModal, settings } = useStore();
  const { t, formatPrice, lang } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!activeCustomerProfile) {
      setOrders([]);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const token = await getCustomerAuthToken();
      const res = await fetch('/api/customer/orders', {
        headers: { 'X-Customer-Token': token },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error || t('অর্ডার তালিকা লোড করা যায়নি।', 'Failed to load orders.')
        );
      }
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
    } catch (err: any) {
      setError(
        err?.message || t('অর্ডার তালিকা লোড করা যায়নি।', 'Failed to load orders.')
      );
    } finally {
      setLoading(false);
    }
  }, [activeCustomerProfile, getCustomerAuthToken, t]);

  useEffect(() => {
    if (isOpen) {
      void loadOrders();
    }
  }, [isOpen, loadOrders]);

  if (!isOpen) return null;

  const getStatusStyle = (status: Order['status']) => {
    switch (status) {
      case 'Delivered':
        return { cls: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: CheckCircle2, labelBn: 'ডেলিভারি সম্পন্ন', labelEn: 'Delivered' };
      case 'Out for Delivery':
        return { cls: 'bg-amber-100 text-amber-900 border-amber-200', icon: Truck, labelBn: 'ডেলিভারির পথে', labelEn: 'Out for Delivery' };
      case 'Cancelled':
      case 'Returned':
        return { cls: 'bg-rose-100 text-rose-800 border-rose-200', icon: XCircle, labelBn: status === 'Cancelled' ? 'বাতিল' : 'রিটার্ন', labelEn: status };
      default:
        return { cls: 'bg-slate-100 text-slate-800 border-slate-200', icon: Clock, labelBn: status === 'Pending' ? 'অপেক্ষমান' : status, labelEn: status };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-emerald-900 text-white px-5 py-4 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Package className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-black truncate">
                {t('আমার অর্ডারসমূহ', 'My Orders')}
              </h2>
              {activeCustomerProfile && (
                <p className="text-[11px] text-emerald-200 truncate">
                  {activeCustomerProfile.displayName}
                  {activeCustomerProfile.phone
                    ? ` · ${activeCustomerProfile.phone}`
                    : activeCustomerProfile.email
                    ? ` · ${activeCustomerProfile.email}`
                    : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeCustomerProfile && (
              <button
                type="button"
                onClick={() => void loadOrders()}
                disabled={loading}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title={t('রিফ্রেশ করুন', 'Refresh')}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label={t('বন্ধ করুন', 'Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50">
          {!activeCustomerProfile ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
              <LogIn className="w-8 h-8 text-emerald-700 mx-auto" />
              <h3 className="font-black text-gray-900">
                {t('আপনার অর্ডার দেখতে লগইন করুন', 'Sign in to view your orders')}
              </h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                {t(
                  'নিরাপত্তার জন্য শুধুমাত্র আপনার নাম ও নম্বর অথবা Google অ্যাকাউন্ট দিয়ে করা অর্ডারগুলোই এখানে দেখা যাবে।',
                  'For privacy, only orders placed with your phone or Google account appear here.'
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openLoginModal();
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold cursor-pointer"
              >
                {t('লগইন করুন (নম্বর / Google)', 'Sign in (Phone / Google)')}
              </button>
            </div>
          ) : loading && orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
              {t('আপনার অর্ডার লোড হচ্ছে...', 'Loading your orders...')}
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center space-y-2">
              <Package className="w-8 h-8 text-gray-400 mx-auto" />
              <p className="text-sm font-black text-gray-800">
                {t('এখনো কোনো অর্ডার পাওয়া যায়নি', 'No orders found yet')}
              </p>
              <p className="text-xs text-gray-500">
                {t(
                  'এই অ্যাকাউন্ট দিয়ে অর্ডার করলে সাথে সাথে এখানে স্ট্যাটাসসহ দেখতে পাবেন।',
                  'Orders placed with this account will appear here with live status updates.'
                )}
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const st = getStatusStyle(order.status);
              const StatusIcon = st.icon;
              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 pb-2.5">
                    <div>
                      <p className="text-sm font-black text-gray-900 tabular-nums">
                        {order.id}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString(
                          lang === 'en' ? 'en-US' : 'bn-BD',
                          { year: 'numeric', month: 'short', day: 'numeric' }
                        )}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.cls}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{t(st.labelBn, st.labelEn)}</span>
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-gray-700">
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {item.productNameBn}
                          {item.selectedSize ? ` (${item.selectedSize})` : ''}
                          {item.selectedColor ? ` - ${item.selectedColor}` : ''}
                        </span>
                        <span className="shrink-0 font-bold text-gray-900 tabular-nums">
                          {item.quantity} {item.unit} · {formatPrice(item.price * item.quantity, settings.currencySymbol)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <div className="text-xs">
                      <span className="text-gray-500">{t('সর্বমোট: ', 'Total: ')}</span>
                      <span className="text-sm font-black text-emerald-800 tabular-nums">
                        {formatPrice(order.grandTotal, settings.currencySymbol)}
                      </span>
                      <span className="ml-2 text-[11px] text-gray-500">
                        ({order.paymentMethod} · {order.paymentStatus})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTrackOrder(order.id, order.mobileNumber);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{t('ট্র্যাক করুন', 'Track')}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
