import React from 'react';
import { X, CheckCircle2, MessageSquare, Truck, Copy, Check } from 'lucide-react';
import { Order } from '../types';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './common/BrandLogo';
import { buildWhatsAppChatUrl } from '../utils/phoneUtils';

interface OrderSuccessModalProps {
  order: Order | null;
  onClose: () => void;
  onTrackOrder: (orderId: string, phone: string) => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  onClose,
  onTrackOrder,
}) => {
  const { settings } = useStore();
  const [copied, setCopied] = React.useState(false);

  if (!order) return null;

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate WhatsApp message string
  const itemsText = order.items
    .map((item) => `• ${item.productNameBn} (${item.quantity} ${item.unit}) - ৳${item.price * item.quantity}`)
    .join('\n');

  const isNegotiable = order.deliveryChargeType === 'negotiable' || order.deliveryCharge === 0;
  const deliveryText = isNegotiable ? 'আলোচনা সাপেক্ষে' : `৳${order.deliveryCharge}`;
  const totalText = isNegotiable ? `৳${order.grandTotal} (+ ডেলিভারি চার্জ আলোচনা সাপেক্ষে)` : `৳${order.grandTotal}`;

  const rawMessage =
    `আসসালামু আলাইকুম, আমি SUNDARBAN BD-তে একটি নতুন অর্ডার করেছি।\n\n` +
    `📦 *অর্ডার আইডি:* ${order.id}\n` +
    `👤 *ক্রেতার নাম:* ${order.customerName}\n` +
    `📱 *মোবাইল:* ${order.mobileNumber}\n` +
    `📍 *ঠিকানা:* ${order.houseRoadAddress}, ${order.village}, ${order.union}, ${order.upazila}, ${order.district}\n\n` +
    `🛒 *পণ্যের বিবরণ:*\n${itemsText}\n\n` +
    `🚚 *ডেলিভারি চার্জ:* ${deliveryText}\n` +
    `💰 *সর্বমোট প্রদেয়:* ${totalText}\n` +
    `💳 *পেমেন্ট:* ${order.paymentMethod}\n\n` +
    `অনুগ্রহ করে অর্ডারটি দ্রুত যাচাই করে কনফার্ম করুন। ধন্যবাদ!`;

  const whatsappUrl = buildWhatsAppChatUrl(settings.whatsappNumber, rawMessage);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-100 my-6">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white p-6 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex justify-center mb-2">
            <BrandLogo size="md" customLogoUrl={settings.logoUrl} />
          </div>

          <div className="w-12 h-12 bg-amber-400 text-emerald-950 rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <h2 className="text-xl font-black">অর্ডার সফলভাবে জমা হয়েছে!</h2>
          <p className="text-xs text-emerald-200 mt-1">
            আপনার অর্ডারটি আমাদের Admin পর্যালোচনায় রয়েছে
          </p>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Order ID Badge */}
          <div className="bg-emerald-50 border-2 border-emerald-600/30 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-gray-500 font-semibold block">আপনার নির্দিষ্ট অর্ডার আইডি:</span>
              <span className="text-2xl font-black text-emerald-900 tracking-wider">
                {order.id}
              </span>
            </div>
            <button
              onClick={handleCopyOrderId}
              className="px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-1.5 shadow-xs hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'কপি হয়েছে' : 'আইডি কপি'}</span>
            </button>
          </div>

          {/* Quick Order Breakdown */}
          <div className="bg-gray-50 p-4 rounded-2xl space-y-2 text-xs sm:text-sm text-gray-700 border border-gray-200">
            <div className="flex justify-between">
              <span className="text-gray-500">ক্রেতার নাম:</span>
              <span className="font-bold text-gray-900">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">মোবাইল:</span>
              <span className="font-bold text-gray-900">{order.mobileNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">ডেলিভারি ঠিকানা:</span>
              <span className="font-semibold text-gray-900 text-right truncate max-w-[200px]">
                {order.village}, {order.union}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">ডেলিভারি চার্জ:</span>
              <span className={`font-bold ${isNegotiable ? 'text-amber-800' : 'text-gray-900'}`}>
                {deliveryText}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>কুপন ছাড়{order.couponCode ? ` (${order.couponCode})` : ''}:</span>
                <span>-{settings.currencySymbol}{order.discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">পেমেন্ট মেথড:</span>
              <span className="font-bold text-emerald-700">{order.paymentMethod}</span>
            </div>
            {order.transactionId && (
              <div className="flex justify-between">
                <span className="text-gray-500">Transaction ID:</span>
                <span className="font-mono font-bold text-gray-900">{order.transactionId}</span>
              </div>
            )}
            {order.paymentSenderNumber && (
              <div className="flex justify-between">
                <span className="text-gray-500">প্রেরক নম্বর:</span>
                <span className="font-mono font-semibold text-gray-800">{order.paymentSenderNumber}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-gray-500">পেমেন্ট অবস্থা:</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                  order.paymentStatus === 'Paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : order.paymentStatus === 'Failed'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {order.paymentStatus === 'Paid'
                  ? 'Paid (যাচাইকৃত ✓)'
                  : order.paymentStatus === 'Failed'
                  ? 'Failed (বাতিল/ব্যর্থ)'
                  : 'Pending (যাচাই বাকি)'}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200 text-sm sm:text-base font-black text-gray-900">
              <span>সর্বমোট প্রদেয়:</span>
              <span className="text-right text-emerald-800">
                {settings.currencySymbol}{order.grandTotal}
                {isNegotiable ? (
                  <span className="block text-[11px] font-bold text-amber-800">
                    + ডেলিভারি চার্জ (আলোচনা সাপেক্ষে)
                  </span>
                ) : null}
              </span>
            </div>
          </div>

          {/* WhatsApp & Call Notification Buttons */}
          <div className="space-y-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3.5 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <MessageSquare className="w-5 h-5 text-white" />
              <span>হোয়াটসঅ্যাপে অ্যাডমিনকে জানান ({settings.whatsappNumber || '01932-813616'})</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="tel:01932813616"
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer truncate"
              >
                <span>📞 কল ১: 01932-813616</span>
              </a>

              <a
                href="tel:01913178633"
                className="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer truncate"
              >
                <span>📞 কল ২: 01913178633</span>
              </a>
            </div>

            <button
              onClick={() => {
                onClose();
                onTrackOrder(order.id, order.mobileNumber);
              }}
              className="w-full py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>অর্ডার লাইভ ট্র্যাক করুন</span>
            </button>
          </div>

          <p className="text-[11px] text-center text-gray-500">
            অ্যাডমিন দ্রুত আপনার ফোন নম্বরে যোগাযোগ করে অর্ডার নিশ্চিত করবেন।
          </p>
        </div>
      </div>
    </div>
  );
};
