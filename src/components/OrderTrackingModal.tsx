import React, { useState, useEffect } from 'react';
import { X, Search, CheckCircle, Truck, XCircle, AlertCircle, Phone, RotateCcw } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOrderId?: string;
  initialPhone?: string;
  onReorderSuccess?: () => void;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  isOpen,
  onClose,
  initialOrderId = '',
  initialPhone = '',
  onReorderSuccess,
}) => {
  const { orders, settings, recentOrderIds, reorderFromOrder } = useStore();
  const [searchOrderId, setSearchOrderId] = useState(initialOrderId);
  const [searchPhone, setSearchPhone] = useState(initialPhone);
  const [matchedOrder, setMatchedOrder] = useState<Order | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [reorderNotice, setReorderNotice] = useState('');

  useEffect(() => {
    if (initialOrderId) {
      setSearchOrderId(initialOrderId);
      if (initialPhone) setSearchPhone(initialPhone);
      // Auto search
      const found = orders.find(
        (o) =>
          o.id.toLowerCase() === initialOrderId.trim().toLowerCase() &&
          (!initialPhone || o.mobileNumber.includes(initialPhone.trim()))
      );
      if (found) {
        setMatchedOrder(found);
        setHasSearched(true);
      }
    }
  }, [initialOrderId, initialPhone, orders]);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);
    const cleanId = searchOrderId.trim().toLowerCase();
    const cleanPhone = searchPhone.trim().replace(/[^0-9]/g, '');

    const found = orders.find((o) => {
      const matchId = o.id.toLowerCase() === cleanId || o.id.toLowerCase() === `#${cleanId}`;
      const matchPhone = !cleanPhone || o.mobileNumber.replace(/[^0-9]/g, '').includes(cleanPhone);
      return matchId && matchPhone;
    });

    setMatchedOrder(found || null);
  };

  const getStepIndex = (status: OrderStatus) => {
    return TIMELINE_STEPS.indexOf(status);
  };

  const currentStepIdx = matchedOrder ? getStepIndex(matchedOrder.status) : -1;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-100 my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-300" />
            <h2 className="text-base sm:text-lg font-black">লাইভ অর্ডার ট্র্যাকিং</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  অর্ডার আইডি <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={searchOrderId}
                  onChange={(e) => setSearchOrderId(e.target.value)}
                  placeholder="যেমন: #SB1025"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>অর্ডারের অবস্থা ট্র্যাক করুন</span>
            </button>

            {recentOrderIds.length > 0 && (
              <div className="pt-2 border-t border-gray-200/80 space-y-1.5">
                <span className="text-[11px] font-bold text-gray-600 block">
                  আপনার সাম্প্রতিক অর্ডারসমূহ (ট্যাপ করে দেখুন ও পুনরায় অর্ডার করুন):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {recentOrderIds.map((rid) => (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => {
                        setSearchOrderId(rid);
                        setReorderNotice('');
                        setHasSearched(true);
                        const found = orders.find(
                          (o) =>
                            o.id.toLowerCase() === rid.toLowerCase() ||
                            o.id.toLowerCase() === `#${rid.replace(/^#/, '').toLowerCase()}`
                        );
                        setMatchedOrder(found || null);
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-mono font-bold text-emerald-900 cursor-pointer"
                    >
                      {rid}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Search Result */}
          {matchedOrder ? (
            <div className="space-y-4">
              {/* Order status card */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-emerald-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-500">অর্ডার আইডি</span>
                    <h3 className="text-lg font-black text-emerald-900">{matchedOrder.id}</h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      matchedOrder.status === 'Delivered'
                        ? 'bg-emerald-600 text-white'
                        : matchedOrder.status === 'Cancelled'
                        ? 'bg-rose-600 text-white'
                        : matchedOrder.status === 'Confirmed'
                        ? 'bg-blue-600 text-white'
                        : 'bg-amber-500 text-gray-950'
                    }`}
                  >
                    {matchedOrder.status}
                  </span>
                </div>

                {/* If Cancelled: Show Reason and details */}
                {matchedOrder.status === 'Cancelled' ? (
                  <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl space-y-1 text-rose-900 text-xs sm:text-sm">
                    <div className="flex items-center gap-1.5 font-bold text-rose-700">
                      <XCircle className="w-4 h-4" />
                      <span>অর্ডার বাতিলের কারণ:</span>
                    </div>
                    <p className="font-semibold text-rose-950">
                      {matchedOrder.cancellationReason || 'অ্যাডমিন কর্তৃক বাতিল'}
                    </p>
                    {matchedOrder.cancellationNotes && (
                      <p className="text-xs text-rose-800 italic">
                        মন্তব্য: {matchedOrder.cancellationNotes}
                      </p>
                    )}
                  </div>
                ) : (
                  /* Timeline for active orders */
                  <div className="pt-2">
                    <div className="relative flex items-center justify-between">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const isDone = idx <= currentStepIdx;
                        const isCurrent = idx === currentStepIdx;
                        return (
                          <div key={step} className="flex flex-col items-center z-10 flex-1">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                isDone
                                  ? 'bg-emerald-700 text-white shadow-xs'
                                  : 'bg-gray-200 text-gray-400'
                              } ${isCurrent ? 'ring-4 ring-emerald-200 animate-pulse' : ''}`}
                            >
                              {isDone ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span className="text-[10px] text-gray-700 mt-1 font-medium text-center truncate max-w-[50px] sm:max-w-none">
                              {step === 'Pending'
                                ? 'জমা'
                                : step === 'Confirmed'
                                ? 'কনফার্ম'
                                : step === 'Processing'
                                ? 'প্রসেসিং'
                                : step === 'Packed'
                                ? 'প্যাকিং'
                                : step === 'Out for Delivery'
                                ? 'ডেলিভারি'
                                : 'ডেলিভার্ড'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Order Info Breakdown */}
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">ক্রেতা:</span>
                  <span className="font-bold text-gray-900">{matchedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ঠিকানা:</span>
                  <span className="font-medium text-gray-900 text-right">
                    {matchedOrder.village}, {matchedOrder.union}, {matchedOrder.upazila}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">পণ্যসমূহ:</span>
                  <span className="font-semibold text-gray-900 text-right">
                    {matchedOrder.items.map((i) => `${i.productNameBn} (${i.quantity})`).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-gray-200 font-bold text-sm text-emerald-950">
                  <span>সর্বমোট প্রদেয়:</span>
                  <span>
                    {settings.currencySymbol}
                    {matchedOrder.grandTotal} ({matchedOrder.paymentMethod})
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-gray-500">পেমেন্ট অবস্থা:</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      matchedOrder.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : matchedOrder.paymentStatus === 'Failed'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {matchedOrder.paymentStatus === 'Paid'
                      ? 'Paid (যাচাইকৃত ✓)'
                      : matchedOrder.paymentStatus === 'Failed'
                      ? 'Failed (বাতিল/ব্যর্থ)'
                      : 'Pending (যাচাই বাকি)'}
                  </span>
                </div>
                {matchedOrder.transactionId && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Transaction ID:</span>
                    <span className="font-mono font-bold text-gray-900">{matchedOrder.transactionId}</span>
                  </div>
                )}
              </div>

              {reorderNotice && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900">
                  {reorderNotice}
                </div>
              )}

              {/* 1-Click Reorder CTA */}
              <button
                type="button"
                onClick={() => {
                  const res = reorderFromOrder(matchedOrder);
                  if (res.addedCount === 0) {
                    setReorderNotice('দুঃখিত! এই অর্ডারের পণ্যগুলো বর্তমানে স্টকে নেই।');
                    return;
                  }
                  if (res.skippedOutOfStock.length > 0) {
                    setReorderNotice(
                      `✓ ${res.addedCount} টি পণ্য কার্টে যোগ হয়েছে (${res.skippedOutOfStock.join(', ')} স্টক শেষ থাকায় বাদ গেছে)।`
                    );
                  }
                  onClose();
                  if (onReorderSuccess) onReorderSuccess();
                }}
                className="w-full py-3 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-amber-300" />
                <span>🔄 এক ক্লিকে আবার অর্ডার করুন (Reorder)</span>
              </button>
            </div>
          ) : hasSearched ? (
            <div className="p-6 text-center text-gray-500 space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="font-semibold text-gray-800">কোনো অর্ডার পাওয়া যায়নি</p>
              <p className="text-xs text-gray-500">
                দয়া করে সঠিক অর্ডার আইডি (যেমন: #SB1025) ও মোবাইল নম্বর দিয়ে পুনরায় চেষ্টা করুন।
              </p>
            </div>
          ) : null}

          {/* Need help footer */}
          {settings.whatsappNumber && (
            <div className="text-center pt-2">
              <a
                href={buildWhatsAppChatUrl(settings.whatsappNumber, `আসসালামু আলাইকুম! আমার অর্ডারটি সম্পর্কে জানতে চাই।`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-900 font-semibold"
              >
                <Phone className="w-3.5 h-3.5" />
                অর্ডার নিয়ে কোনো সমস্যা? WhatsApp-এ যোগাযোগ করুন: {cleanBdPhoneNumber(settings.whatsappNumber)}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
