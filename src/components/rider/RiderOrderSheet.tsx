import React from 'react';
import {
  X,
  Phone,
  MessageCircle,
  Navigation,
  Copy,
  CheckCircle2,
  XCircle,
  Bike,
  Clock,
  MapPin,
} from 'lucide-react';
import { RiderOrder } from '../../types';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../../utils/phoneUtils';
import {
  PENDING_STATUSES,
  formatDateTimeBn,
  formatFullAddress,
  formatMoney,
  getPaymentMethodLabelBn,
  getStatusLabelBn,
} from './riderUtils';

interface RiderOrderSheetProps {
  order: RiderOrder | null;
  busy: boolean;
  onClose: () => void;
  onStartDelivery: (order: RiderOrder) => void;
  onConfirmDeliver: (order: RiderOrder) => void;
  onCancelOrder: (order: RiderOrder) => void;
  onCopyAddress: (address: string) => void;
}

export const RiderOrderSheet: React.FC<RiderOrderSheetProps> = ({
  order,
  busy,
  onClose,
  onStartDelivery,
  onConfirmDeliver,
  onCancelOrder,
  onCopyAddress,
}) => {
  if (!order) return null;

  const fullAddress = formatFullAddress(order);
  const phoneClean = cleanBdPhoneNumber(order.mobileNumber).replace(/-/g, '');
  const isPending = PENDING_STATUSES.has(order.status);
  const isOnWay = order.status === 'Out for Delivery';
  const isCod = order.paymentMethod === 'Cash on Delivery';
  const isPaid = order.paymentStatus === 'Paid';
  const mapsUrl = fullAddress
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 mx-auto mt-2.5 mb-1 shrink-0" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              #{order.id.replace(/^#/, '')} · {getStatusLabelBn(order.status)}
            </p>
            <h3 className="text-base font-bold text-slate-950 truncate">{order.customerName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-full hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {/* Amount Summary Banner */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">{getPaymentMethodLabelBn(order.paymentMethod)}</p>
              <p
                className={`text-sm font-bold ${
                  isPaid ? 'text-emerald-700' : isCod ? 'text-amber-700' : 'text-slate-700'
                }`}
              >
                {isPaid ? 'পেমেন্ট পরিশোধিত' : isCod ? 'কাস্টমারের কাছ থেকে ক্যাশ নিন' : 'পেমেন্ট যাচাই করুন'}
              </p>
            </div>
            <p className="text-2xl font-extrabold text-slate-950 tabular-nums">
              {formatMoney(order.grandTotal)}
            </p>
          </div>

          {/* Address & Contact */}
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5 text-sm text-slate-800">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-medium">{fullAddress || 'ঠিকানা উল্লেখ নেই'}</p>
                <p className="text-xs text-slate-500 tabular-nums mt-1">{order.mobileNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              <a
                href={`tel:${phoneClean}`}
                className="min-h-[44px] rounded-xl bg-slate-900 text-white text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5"
              >
                <Phone className="w-4 h-4" />
                <span>কল</span>
              </a>
              <a
                href={buildWhatsAppChatUrl(
                  order.mobileNumber,
                  `আসসালামু আলাইকুম ${order.customerName}! SUNDARBAN BD থেকে আপনার অর্ডার ${order.id} ডেলিভারির জন্য যোগাযোগ করছি।`
                )}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] rounded-xl bg-emerald-50 text-emerald-900 text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
              {mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] rounded-xl bg-slate-100 text-slate-800 text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5"
                >
                  <Navigation className="w-4 h-4 text-emerald-700" />
                  <span>ম্যাপ</span>
                </a>
              ) : (
                <span className="min-h-[44px] rounded-xl bg-slate-50 text-slate-300 text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5">
                  <Navigation className="w-4 h-4" />
                  <span>ম্যাপ</span>
                </span>
              )}
              <button
                type="button"
                disabled={!fullAddress}
                onClick={() => onCopyAddress(fullAddress)}
                className="min-h-[44px] rounded-xl bg-slate-100 text-slate-800 text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 disabled:opacity-40 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>কপি</span>
              </button>
            </div>
          </div>

          {/* Customer Note */}
          {order.notes && (
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-3.5 py-2.5 text-xs text-amber-950">
              <span className="font-bold">কাস্টমারের নোট: </span>
              {order.notes}
            </div>
          )}

          {/* Items & Price Breakdown */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500">অর্ডারের পণ্য ও হিসাব</h4>
            <div className="divide-y divide-slate-100 rounded-2xl bg-slate-50 px-3.5">
              {(order.items || []).map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{item.productNameBn}</p>
                    <p className="text-slate-500 tabular-nums">
                      {item.quantity} {item.unit}
                      {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                      {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    </p>
                  </div>
                  <p className="font-bold text-slate-900 tabular-nums shrink-0">
                    {formatMoney((Number(item.price) || 0) * (Number(item.quantity) || 1))}
                  </p>
                </div>
              ))}
            </div>

            <div className="px-1 pt-2 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>পণ্যের মূল্য</span>
                <span className="tabular-nums font-medium text-slate-800">{formatMoney(order.itemTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>ডেলিভারি চার্জ</span>
                <span className="tabular-nums font-medium text-slate-800">
                  {order.deliveryChargeType === 'negotiable'
                    ? 'আলোচনা সাপেক্ষে'
                    : formatMoney(order.deliveryCharge)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>ডিসকাউন্ট</span>
                  <span className="tabular-nums font-semibold">-{formatMoney(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-950">
                <span>সর্বমোট</span>
                <span className="tabular-nums">{formatMoney(order.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Status History Timeline */}
          {(order.statusHistory || []).length > 0 && (
            <div className="space-y-2.5 pb-2">
              <h4 className="text-xs font-bold text-slate-500">অর্ডার টাইমলাইন</h4>
              <div className="relative pl-5 space-y-3">
                <span aria-hidden="true" className="absolute left-[5px] top-2 bottom-2 w-px bg-slate-200" />
                {[...order.statusHistory].reverse().map((step, idx) => (
                  <div key={idx} className="relative text-xs">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-5 top-1 w-2.5 h-2.5 rounded-full ${
                        idx === 0 ? 'bg-emerald-700' : 'bg-slate-300'
                      }`}
                    />
                    <p className="font-semibold text-slate-900">{getStatusLabelBn(step.status)}</p>
                    {step.note && <p className="text-slate-600 mt-0.5">{step.note}</p>}
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 tabular-nums">
                      <Clock className="w-3 h-3" />
                      <span>{formatDateTimeBn(step.timestamp)}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA */}
        {(isPending || isOnWay) && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex items-center gap-2.5 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {isPending ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onClose();
                  onStartDelivery(order);
                }}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bike className="w-4 h-4" />
                <span>পিকআপ করে পথে বের হন</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onClose();
                  onConfirmDeliver(order);
                }}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>ডেলিভারি সম্পন্ন করুন</span>
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClose();
                onCancelOrder(order);
              }}
              className="min-h-[48px] px-3.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>বাতিল</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
