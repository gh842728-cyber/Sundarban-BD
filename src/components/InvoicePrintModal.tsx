import React from 'react';
import { X, Printer, MessageCircle, ShieldCheck } from 'lucide-react';
import { Order } from '../types';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './common/BrandLogo';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

interface InvoicePrintModalProps {
  order: Order | null;
  onClose: () => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({ order, onClose }) => {
  const { settings } = useStore();

  if (!order) return null;

  const brandName = settings.brandName || 'SUNDARBAN BD';
  const primaryPhone = cleanBdPhoneNumber(settings.officialPhone || '01932-813616');
  const secondaryPhone = cleanBdPhoneNumber(settings.secondaryPhone || '01913178633');
  const currency = settings.currencySymbol || '৳';

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppMemo = () => {
    const itemLines = (order.items || [])
      .map(
        (item, i) =>
          `${i + 1}. ${item.productNameBn} (${item.quantity} ${item.unit}) — ${currency}${
            item.price * item.quantity
          }`
      )
      .join('\n');
    const deliveryLine =
      order.deliveryChargeType === 'negotiable' || order.deliveryCharge === 0
        ? 'আলোচনা সাপেক্ষে'
        : `${currency}${order.deliveryCharge}`;
    const discountLine =
      order.discountAmount > 0 ? `\nছাড়: -${currency}${order.discountAmount}` : '';
    const memoText = [
      `🧾 *${brandName} — অফিসিয়াল ক্যাশ মেমো*`,
      `অর্ডার আইডি: ${order.id}`,
      `তারিখ: ${new Date(order.createdAt).toLocaleDateString('bn-BD')}`,
      `গ্রাহক: ${order.customerName} (${order.mobileNumber})`,
      `ঠিকানা: ${[order.houseRoadAddress, order.village, order.union, order.upazila, order.district]
        .filter(Boolean)
        .join(', ')}`,
      '',
      '*পণ্যের তালিকা:*',
      itemLines,
      '',
      `সাবটোটাল: ${currency}${order.itemTotal}`,
      `ডেলিভারি চার্জ: ${deliveryLine}${discountLine}`,
      `*সর্বমোট: ${currency}${order.grandTotal}*`,
      `পেমেন্ট: ${order.paymentMethod} (${order.paymentStatus})`,
      `স্ট্যাটাস: ${order.status}`,
      '',
      `হটলাইন: ${primaryPhone}${secondaryPhone && secondaryPhone !== primaryPhone ? ` / ${secondaryPhone}` : ''}`,
      `${brandName}-এর সাথে কেনাকাটার জন্য ধন্যবাদ!`,
    ].join('\n');

    window.open(
      buildWhatsAppChatUrl(order.mobileNumber, memoText),
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:p-0 print:bg-white animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200 print:border-none print:shadow-none print:w-full print:max-w-none my-6">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="bg-gray-900 text-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-xs sm:text-sm truncate">ইনভয়েস / ক্যাশ মেমো</span>
            <span className="text-xs bg-gray-800 text-amber-300 px-2 py-0.5 rounded-full shrink-0">
              {order.id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleWhatsAppMemo}
              className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-gray-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp রসিদ</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">প্রিন্ট করুন</span>
              <span className="sm:hidden">প্রিন্ট</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="p-6 sm:p-8 space-y-6 bg-white text-gray-900 print:p-8" id="printable-invoice">
          {/* Top Invoice Header */}
          <div className="flex items-start justify-between border-b-2 border-emerald-900 pb-5">
            <div className="flex items-center gap-3">
              <BrandLogo size="lg" customLogoUrl={settings.logoUrl} />
              <div>
                <h1 className="text-2xl font-black text-emerald-950 tracking-tight">
                  {brandName}
                </h1>
                <p className="text-xs text-gray-600 font-semibold">
                  {settings.tagline || 'বাংলাদেশের অনলাইন মার্কেটপ্লেস'}
                </p>
                <p className="text-[11px] text-gray-500">
                  মোবাইল: {primaryPhone}
                  {secondaryPhone && secondaryPhone !== primaryPhone ? ` / ${secondaryPhone}` : ''}
                </p>
              </div>
            </div>

            <div className="text-right space-y-1">
              <span className="inline-block bg-emerald-100 text-emerald-900 font-black text-xs px-2.5 py-1 rounded-md uppercase tracking-wider">
                Official Cash Memo
              </span>
              <p className="text-sm font-black text-gray-900">{order.id}</p>
              <p className="text-xs text-gray-500">
                তারিখ: {new Date(order.createdAt).toLocaleDateString('bn-BD')}
              </p>
            </div>
          </div>

          {/* Customer & Shipping Information */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div>
              <p className="font-bold text-gray-500 uppercase text-[10px] tracking-wider mb-1">
                গ্রাহকের বিবরণ:
              </p>
              <p className="font-black text-sm text-gray-900">{order.customerName}</p>
              <p className="text-gray-700 font-semibold mt-0.5">মোবাইল: {order.mobileNumber}</p>
            </div>

            <div>
              <p className="font-bold text-gray-500 uppercase text-[10px] tracking-wider mb-1">
                ডেলিভারি ঠিকানা:
              </p>
              <p className="text-gray-800 font-medium">
                {order.houseRoadAddress}, {order.village}
              </p>
              <p className="text-gray-800 font-semibold">
                {order.union}, {order.upazila}, {order.district}
              </p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300 bg-gray-100 text-gray-700">
                  <th className="py-2.5 px-3 font-bold">ক্রম</th>
                  <th className="py-2.5 px-3 font-bold">পণ্যের বিবরণ</th>
                  <th className="py-2.5 px-3 font-bold text-center">পরিমাণ ও একক</th>
                  <th className="py-2.5 px-3 font-bold text-right">একক মূল্য</th>
                  <th className="py-2.5 px-3 font-bold text-right">মোট মূল্য</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-semibold text-gray-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-gray-900">{item.productNameBn}</td>
                    <td className="py-2.5 px-3 text-center text-gray-700 font-medium">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right text-gray-700">
                      {settings.currencySymbol}
                      {item.price}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-gray-900">
                      {settings.currencySymbol}
                      {item.price * item.quantity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cost Summary */}
          <div className="flex justify-end pt-2">
            <div className="w-64 space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>পণ্যের সাবটোটাল:</span>
                <span className="font-semibold text-gray-900">
                  {settings.currencySymbol}
                  {order.itemTotal}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>ডেলিভারি চার্জ:</span>
                <span className="font-semibold text-gray-900">
                  {order.deliveryChargeType === 'negotiable' || order.deliveryCharge === 0
                    ? 'আলোচনা সাপেক্ষে'
                    : `${settings.currencySymbol}${order.deliveryCharge}`}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>ছাড়{order.couponCode ? ` (${order.couponCode})` : ' (কুপন)'}:</span>
                  <span>
                    -{settings.currencySymbol}
                    {order.discountAmount}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-sm sm:text-base font-black text-emerald-950 pt-2 border-t-2 border-gray-900">
                <span>সর্বমোট প্রদেয়:</span>
                <span className="text-right">
                  {settings.currencySymbol}{order.grandTotal}
                  {order.deliveryChargeType === 'negotiable' || order.deliveryCharge === 0 ? (
                    <span className="block text-[10px] font-bold text-amber-800">
                      (+ ডেলিভারি আলোচনা সাপেক্ষে)
                    </span>
                  ) : ''}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-[11px] text-gray-500 font-medium">
                <span>পেমেন্ট মেথড:</span>
                <span className="font-bold text-gray-800">{order.paymentMethod}</span>
              </div>
              {order.transactionId && (
                <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                  <span>TrxID:</span>
                  <span className="font-mono font-bold text-gray-800">{order.transactionId}</span>
                </div>
              )}
              {order.paymentSenderNumber && (
                <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                  <span>প্রেরক নম্বর:</span>
                  <span className="font-mono font-semibold text-gray-800">{order.paymentSenderNumber}</span>
                </div>
              )}
              <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                <span>পেমেন্ট স্ট্যাটাস:</span>
                <span className="font-bold text-gray-800">{order.paymentStatus}</span>
              </div>
              <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                <span>বর্তমান স্ট্যাটাস:</span>
                <span className="font-bold text-emerald-800">{order.status}</span>
              </div>
            </div>
          </div>

          {/* Bottom Stamp & Signature */}
          <div className="pt-8 flex items-end justify-between border-t border-gray-200 text-xs text-gray-500">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>SUNDARBAN BD অফিসিয়াল রসিদ</span>
              </div>
              <p className="text-[10px]">পণ্য হাতে পাওয়ার পর মূল্য পরিশোধ নিশ্চিত করুন।</p>
            </div>

            <div className="text-center">
              <div className="w-32 border-b border-gray-400 mb-1"></div>
              <span className="text-[10px] font-semibold text-gray-600">কর্তৃপক্ষের স্বাক্ষর</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
