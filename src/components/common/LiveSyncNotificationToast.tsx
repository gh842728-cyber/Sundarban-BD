import React, { useEffect } from 'react';
import { Bell, ShoppingBag, X, CheckCircle2, Volume2, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { playOrderAlertSound } from '../../utils/notificationSound';

interface LiveSyncNotificationToastProps {
  onOpenAdminOrders?: () => void;
  onOpenTracking?: (orderId: string, phone: string) => void;
}

export const LiveSyncNotificationToast: React.FC<LiveSyncNotificationToastProps> = ({
  onOpenAdminOrders,
  onOpenTracking,
}) => {
  const { latestOrderAlert, clearOrderAlert, productSyncNotification, clearProductSyncNotification, isAdmin } = useStore();

  // Auto-dismiss order alert after 90 seconds (so admin never misses it) + repeat chime
  useEffect(() => {
    if (latestOrderAlert) {
      let chimeCount = 0;
      const chimeInterval = setInterval(() => {
        chimeCount++;
        if (chimeCount <= 3) {
          playOrderAlertSound();
        }
      }, 10000);

      const dismissTimer = setTimeout(() => {
        clearOrderAlert();
      }, 90000);

      return () => {
        clearInterval(chimeInterval);
        clearTimeout(dismissTimer);
      };
    }
  }, [latestOrderAlert, clearOrderAlert]);

  // Auto-dismiss product sync alert after 6 seconds
  useEffect(() => {
    if (productSyncNotification) {
      const timer = setTimeout(() => {
        clearProductSyncNotification();
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [productSyncNotification, clearProductSyncNotification]);

  return (
    <div className="fixed top-4 right-3 sm:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {/* 1. NEW ORDER LIVE ALERT (Highest priority) */}
      {latestOrderAlert && (
        <div className="pointer-events-auto bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 border-2 border-amber-400 text-white rounded-2xl shadow-2xl p-4 animate-bounce-subtle backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-gray-950 flex items-center justify-center shrink-0 shadow-md">
                <Bell className="w-5 h-5 animate-swing" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    নতুন লাইভ অর্ডার!
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                </div>
                <h4 className="font-extrabold text-sm text-white">
                  {latestOrderAlert.id} • ৳{latestOrderAlert.grandTotal}
                </h4>
                <p className="text-xs text-emerald-200">
                  গ্রাহক: <span className="text-white font-medium">{latestOrderAlert.customerName}</span> ({latestOrderAlert.union || 'পাইকগাছা'})
                </p>
                <p className="text-[11px] text-emerald-300/80">
                  ফোন: {latestOrderAlert.mobileNumber}
                </p>
              </div>
            </div>

            <button
              onClick={clearOrderAlert}
              className="p-1 text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-emerald-800/80 flex items-center justify-between gap-2">
            <button
              onClick={() => playOrderAlertSound()}
              className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
              title="সাউন্ড আবার বাজান"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>সাউন্ড বাজান</span>
            </button>

            {isAdmin && onOpenAdminOrders ? (
              <button
                onClick={() => {
                  clearOrderAlert();
                  onOpenAdminOrders();
                }}
                className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>অর্ডার দেখুন ও কনফার্ম করুন</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : onOpenTracking ? (
              <button
                onClick={() => {
                  clearOrderAlert();
                  onOpenTracking(latestOrderAlert.id, latestOrderAlert.mobileNumber);
                }}
                className="px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>অর্ডার ট্র্যাক</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* 2. PRODUCT LIVE SYNC TOAST */}
      {productSyncNotification && (
        <div className="pointer-events-auto bg-slate-900/95 border border-emerald-500/50 text-white rounded-2xl shadow-xl p-3.5 flex items-center justify-between gap-3 backdrop-blur-md animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-700/80 text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-bold text-white flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>পণ্য তালিকা সিঙ্ক হয়েছে</span>
              </p>
              <p className="text-[11px] text-gray-300">{productSyncNotification}</p>
            </div>
          </div>
          <button
            onClick={clearProductSyncNotification}
            className="p-1 text-gray-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
