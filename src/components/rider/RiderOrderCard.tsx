import React, { useState } from 'react';
import {
  Phone,
  MessageCircle,
  Navigation,
  Copy,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Bike,
  AlertCircle,
  Package,
  Store,
} from 'lucide-react';
import { RiderOrder } from '../../types';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../../utils/phoneUtils';
import {
  PENDING_STATUSES,
  formatFullAddress,
  formatMoney,
  formatRelativeTimeBn,
  getPaymentMethodLabelBn,
  getStatusLabelBn,
} from './riderUtils';
import { SlideToConfirm } from './SlideToConfirm';

interface RiderOrderCardProps {
  order: RiderOrder;
  busy: boolean;
  onStartDelivery: (order: RiderOrder) => void;
  onConfirmDeliver: (order: RiderOrder) => void;
  onCancelOrder: (order: RiderOrder) => void;
  onCopyAddress: (address: string) => void;
  onOpenDetail: (order: RiderOrder) => void;
  storeName?: string;
}

export const RiderOrderCard: React.FC<RiderOrderCardProps> = ({
  order,
  busy,
  onStartDelivery,
  onConfirmDeliver,
  onCancelOrder,
  onCopyAddress,
  onOpenDetail,
  storeName = 'SUNDARBAN BD স্টোর',
}) => {
  const [itemsExpanded, setItemsExpanded] = useState(order.status === 'Out for Delivery');

  const phoneClean = cleanBdPhoneNumber(order.mobileNumber).replace(/-/g, '');
  const fullAddress = formatFullAddress(order);
  const isPending = PENDING_STATUSES.has(order.status);
  const isOnWay = order.status === 'Out for Delivery';
  const isDelivered = order.status === 'Delivered';
  const isCod = order.paymentMethod === 'Cash on Delivery';
  const isPaid = order.paymentStatus === 'Paid';
  const itemCount = (order.items || []).reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
  const mapsUrl = fullAddress
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`
    : '';

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden transition-shadow hover:shadow-sm">
      {/* Header Row — Clickable to open full detail sheet */}
      <button
        type="button"
        onClick={() => onOpenDetail(order)}
        className="w-full text-left px-4 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-slate-100 hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              #{order.id.replace(/^#/, '')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{formatRelativeTimeBn(order.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold whitespace-nowrap ${
                isOnWay
                  ? 'text-amber-700'
                  : isDelivered
                  ? 'text-emerald-700'
                  : isPending
                  ? 'text-slate-700'
                  : 'text-rose-700'
              }`}
            >
              {getStatusLabelBn(order.status)}
            </span>
          </div>
          <h3 className="text-[15px] font-bold text-slate-900 truncate">{order.customerName}</h3>
        </div>

        <div className="text-right shrink-0">
          <p className="text-lg font-extrabold text-slate-950 tabular-nums leading-tight">
            {formatMoney(order.grandTotal)}
          </p>
          <p
            className={`text-[11px] font-semibold mt-0.5 whitespace-nowrap ${
              isPaid ? 'text-emerald-700' : isCod ? 'text-amber-700' : 'text-slate-600'
            }`}
          >
            {isPaid ? 'পরিশোধিত' : isCod ? 'ক্যাশ নিতে হবে' : getPaymentMethodLabelBn(order.paymentMethod)}
          </p>
        </div>
      </button>

      {/* Active 3-Step Delivery Progress Bar */}
      {isOnWay && (
        <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-200/70">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-1.5">
            <span className="text-emerald-800">পিকআপ সম্পন্ন</span>
            <span className="text-amber-800 font-bold">ডেলিভারির পথে</span>
            <span className="text-slate-400">হস্তান্তর</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-1.5 rounded-full bg-emerald-600" />
            <div className="h-1.5 rounded-full bg-amber-500" />
            <div className="h-1.5 rounded-full bg-slate-200" />
          </div>
        </div>
      )}

      {/* Pickup → Drop-off Visual Route Timeline */}
      <div className="px-4 py-3.5 space-y-3">
        <div className="relative pl-6 space-y-3.5">
          {/* Vertical dashed route connector */}
          <span
            aria-hidden="true"
            className="absolute left-[7px] top-3 bottom-3 w-px border-l border-dashed border-slate-300"
          />

          {/* Pickup Node */}
          <div className="relative flex items-center justify-between gap-2">
            <span
              aria-hidden="true"
              className="absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 border-emerald-700 bg-white flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">পিকআপ পয়েন্ট</p>
              <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">{storeName}</span>
              </p>
            </div>
            <span className="text-[11px] text-slate-500 shrink-0 tabular-nums whitespace-nowrap">
              {itemCount}টি পণ্য
            </span>
          </div>

          {/* Drop-off Node */}
          <div className="relative flex items-start justify-between gap-2.5">
            <span
              aria-hidden="true"
              className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-emerald-700 flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-500">ডেলিভারি ঠিকানা</p>
              <p className="text-[13px] font-medium text-slate-900 leading-snug">
                {fullAddress || 'ঠিকানা উল্লেখ নেই'}
              </p>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">{order.mobileNumber}</p>
            </div>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-800 hover:text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                aria-label="Google Maps-এ দিকনির্দেশনা"
              >
                <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                <span>ম্যাপ</span>
              </a>
            )}
          </div>
        </div>

        {/* Customer note alert */}
        {order.notes && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 border border-amber-200/70 px-3 py-2 text-xs text-amber-950">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">{order.notes}</p>
          </div>
        )}

        {/* Collapsible Items Summary */}
        <div className="border-t border-slate-100 pt-2.5">
          <button
            type="button"
            onClick={() => setItemsExpanded((v) => !v)}
            className="w-full flex items-center justify-between py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              <span>পণ্য তালিকা ({(order.items || []).length} আইটেম)</span>
            </span>
            {itemsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {itemsExpanded && (
            <div className="mt-2 divide-y divide-slate-100 rounded-xl bg-slate-50 px-3">
              {(order.items || []).map((item, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-800 truncate">
                    {item.productNameBn}
                    {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                    {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                  </span>
                  <span className="font-semibold text-slate-950 shrink-0 tabular-nums">
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Communication Strip — 44px touch targets */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <a
            href={`tel:${phoneClean}`}
            className="min-h-[44px] px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>কল</span>
          </a>
          <a
            href={buildWhatsAppChatUrl(
              order.mobileNumber,
              `আসসালামু আলাইকুম ${order.customerName}! SUNDARBAN BD থেকে আপনার অর্ডার ${order.id} ডেলিভারির জন্য যোগাযোগ করছি।`
            )}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            disabled={!fullAddress}
            onClick={() => onCopyAddress(fullAddress)}
            className="min-h-[44px] px-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>কপি</span>
          </button>
        </div>

        {/* Primary Courier Slide-to-Confirm Action */}
        {(isPending || isOnWay) && (
          <div className="flex items-center gap-2 pt-1">
            <div className="flex-1 min-w-0">
              {isPending ? (
                <SlideToConfirm
                  label="স্লাইড করে পিকআপ ও যাত্রা শুরু"
                  confirmedLabel="পথে বের হচ্ছেন..."
                  tone="primary"
                  disabled={busy}
                  icon={<Bike className="w-5 h-5" />}
                  onConfirm={() => onStartDelivery(order)}
                />
              ) : (
                <SlideToConfirm
                  label="স্লাইড করে ডেলিভারি সম্পন্ন"
                  confirmedLabel="নিশ্চিত হচ্ছে..."
                  tone="success"
                  disabled={busy}
                  icon={<CheckCircle2 className="w-5 h-5" />}
                  onConfirm={() => onConfirmDeliver(order)}
                />
              )}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => onCancelOrder(order)}
              className="min-h-[54px] min-w-[50px] px-2.5 rounded-2xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-500 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer shrink-0"
              title="বাতিল বা সমস্যা রিপোর্ট করুন"
              aria-label="বাতিল করুন"
            >
              <XCircle className="w-4 h-4" />
              <span className="text-[10px] font-bold">বাতিল</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
