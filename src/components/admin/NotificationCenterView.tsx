import React, { useState, useEffect } from 'react';
import {
  Bell,
  Volume2,
  CheckCheck,
  Trash2,
  ShoppingBag,
  AlertTriangle,
  Info,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  playOrderAlertSound,
  requestNotificationPermission,
  getNotificationPermissionStatus,
  showBrowserNotification,
} from '../../utils/notificationSound';

interface NotificationCenterViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenOrder: (orderId?: string) => void;
}

export const NotificationCenterView: React.FC<NotificationCenterViewProps> = ({
  onNotify,
  onOpenOrder,
}) => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
  } = useStore();

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'default' | 'unsupported'>(() =>
    getNotificationPermissionStatus()
  );

  useEffect(() => {
    setPermStatus(getNotificationPermissionStatus());
  }, []);

  const handleEnableBrowserPush = async () => {
    const ok = await requestNotificationPermission();
    const updated = getNotificationPermissionStatus();
    setPermStatus(updated);
    if (ok) {
      showBrowserNotification('🔔 SUNDARBAN BD অ্যালার্ট সক্রিয়!', {
        body: 'এখন থেকে নতুন অর্ডার এলে ব্রাউজার ব্যাকগ্রাউন্ড থাকলেও নোটিফিকেশন পাবেন।',
        tag: 'sundarban-test-notif',
      });
      onNotify('✓ ব্রাউজার ও ব্যাকগ্রাউন্ড নোটিফিকেশন সফলভাবে চালু হয়েছে!');
    } else if (updated === 'denied') {
      onNotify('ত্রুটি: ব্রাউজার সেটিংস থেকে Notification Allow করে দিন।', 'error');
    } else {
      onNotify('নোটিফিকেশন অনুমতি পাওয়া যায়নি।', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Notification Controls */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-600" />
              <span>নোটিফিকেশন সেন্টার (Notification Center)</span>
              {unreadNotificationCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-black">
                  {unreadNotificationCount} নতুন
                </span>
              )}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              প্রতিটি নতুন অর্ডার ও কম স্টক সতর্কবার্তা তাৎক্ষণিক সাউন্ড এবং ব্রাউজার নোটিফিকেশনসহ এখানে সংরক্ষিত থাকে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playOrderAlertSound();
                onNotify('🔔 অ্যালার্ট সাউন্ড বাজানো হয়েছে!');
              }}
              className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>সাউন্ড টেস্ট</span>
            </button>

            <button
              type="button"
              onClick={handleEnableBrowserPush}
              className={`px-3 py-1.5 font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer border ${
                permStatus === 'granted'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-700'
              }`}
            >
              {permStatus === 'granted' ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ব্রাউজার অ্যালার্ট চালু ✓</span>
                </>
              ) : permStatus === 'denied' ? (
                <span>অনুমতি ব্লকড (সেটিংস দেখুন)</span>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  <span>ব্যাকগ্রাউন্ড নোটিফিকেশন চালু করুন</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bulk Actions */}
        {notifications.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-600 font-semibold">
              মোট {notifications.length} টি নোটিফিকেশন ({unreadNotificationCount} টি অপঠিত)
            </span>
            <div className="flex items-center gap-2">
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await markAllNotificationsRead();
                    onNotify('✓ সকল নোটিফিকেশন পঠিত হিসেবে চিহ্নিত হয়েছে।');
                  }}
                  className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-lg border border-emerald-200 flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>সব পঠিত করুন</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await clearNotifications();
                  onNotify('✓ সকল নোটিফিকেশন মুছে ফেলা হয়েছে।');
                }}
                className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg border border-rose-200 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>সব মুছুন</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Feed */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-2.5">
        {notifications.length === 0 ? (
          <div className="text-center py-10 text-gray-500 text-xs space-y-2">
            <Bell className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">কোনো নোটিফিকেশন নেই</p>
            <p className="text-[11px]">নতুন অর্ডার এলে বা পণ্যের স্টক কমে গেলে এখানে স্বয়ংক্রিয়ভাবে অ্যালার্ট দেখাবে।</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors ${
                n.read
                  ? 'bg-white border-gray-200'
                  : 'bg-amber-50/70 border-amber-300 shadow-2xs'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.type === 'order'
                      ? 'bg-emerald-100 text-emerald-800'
                      : n.type === 'stock'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {n.type === 'order' ? (
                    <ShoppingBag className="w-4 h-4" />
                  ) : n.type === 'stock' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <Info className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!n.read && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                    <h4 className="font-black text-gray-900">{n.title}</h4>
                    <span className="text-[10px] text-gray-500">
                      {new Date(n.createdAt).toLocaleString('bn-BD', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="text-gray-700 font-medium">{n.message}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {n.orderId && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.read) markNotificationRead(n.id).catch(() => {});
                      onOpenOrder(n.orderId);
                    }}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <span>অর্ডার দেখুন</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg text-[11px] cursor-pointer"
                  >
                    পঠিত
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteNotification(n.id)}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 cursor-pointer"
                  title="মুছুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
