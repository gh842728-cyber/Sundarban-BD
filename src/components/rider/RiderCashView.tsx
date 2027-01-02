import React, { useMemo, useState } from 'react';
import { Wallet, CheckCircle2, XCircle, ChevronRight, Package } from 'lucide-react';
import { RiderOrder } from '../../types';
import {
  PENDING_STATUSES,
  formatDateTimeBn,
  formatMoney,
  formatShortArea,
  getPaymentMethodLabelBn,
  getStatusLabelBn,
  isSameLocalDay,
} from './riderUtils';

interface RiderCashViewProps {
  orders: RiderOrder[];
  onOpenDetail: (order: RiderOrder) => void;
}

export const RiderCashView: React.FC<RiderCashViewProps> = ({ orders, onOpenDetail }) => {
  const [period, setPeriod] = useState<'today' | 'all'>('today');
  const [historyFilter, setHistoryFilter] = useState<'delivered' | 'cancelled'>('delivered');

  const stats = useMemo(() => {
    const matchPeriod = (o: RiderOrder) =>
      period === 'all' ? true : isSameLocalDay(o.updatedAt || o.createdAt);

    let deliveredCount = 0;
    let cancelledCount = 0;
    let codCollected = 0;
    let codPending = 0;
    let onlineDelivered = 0;
    let totalDeliveryCharge = 0;

    for (const o of orders) {
      const isCod = o.paymentMethod === 'Cash on Delivery';
      const total = Number(o.grandTotal) || 0;
      const charge = Number(o.deliveryCharge) || 0;

      if (
        (PENDING_STATUSES.has(o.status) || o.status === 'Out for Delivery') &&
        isCod &&
        o.paymentStatus !== 'Paid'
      ) {
        codPending += total;
      }

      if (!matchPeriod(o)) continue;

      if (o.status === 'Delivered') {
        deliveredCount += 1;
        totalDeliveryCharge += charge;
        if (isCod && o.paymentStatus === 'Paid') {
          codCollected += total;
        } else if (!isCod) {
          onlineDelivered += total;
        }
      } else if (o.status === 'Cancelled' || o.status === 'Returned') {
        cancelledCount += 1;
      }
    }

    return {
      deliveredCount,
      cancelledCount,
      codCollected,
      codPending,
      onlineDelivered,
      totalDeliveryCharge,
    };
  }, [orders, period]);

  const historyRows = useMemo(() => {
    const filtered = orders.filter((o) => {
      const isDel = o.status === 'Delivered';
      const isCan = o.status === 'Cancelled' || o.status === 'Returned';
      if (historyFilter === 'delivered' && !isDel) return false;
      if (historyFilter === 'cancelled' && !isCan) return false;
      if (period === 'today') return isSameLocalDay(o.updatedAt || o.createdAt);
      return true;
    });
    return filtered.sort((a, b) =>
      (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
    );
  }, [orders, historyFilter, period]);

  return (
    <div className="space-y-5">
      {/* Period Switcher */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-950">ক্যাশ ও ডেলিভারি হিসাব</h2>
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setPeriod('today')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              period === 'today' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            আজকে
          </button>
          <button
            type="button"
            onClick={() => setPeriod('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              period === 'all' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            সব সময়
          </button>
        </div>
      </div>

      {/* Primary Cash Wallet Card */}
      <section className="rounded-3xl bg-emerald-950 text-white p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-emerald-200 font-medium flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-amber-400" />
              <span>{period === 'today' ? 'আজকের সংগ্রহকৃত ক্যাশ (COD)' : 'মোট সংগ্রহকৃত ক্যাশ (COD)'}</span>
            </p>
            <p className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight">
              {formatMoney(stats.codCollected)}
            </p>
            <p className="text-xs text-emerald-200/90">
              দিনশেষে অ্যাডমিনের কাছে এই ক্যাশ জমা দিতে হবে
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15">
          <div>
            <p className="text-[11px] text-emerald-200">সম্পন্ন অর্ডার</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">{stats.deliveredCount}</p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-200">বাকি ক্যাশ (COD)</p>
            <p className="text-xl font-bold text-amber-300 tabular-nums mt-0.5">
              {formatMoney(stats.codPending)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-200">বাতিল</p>
            <p className="text-xl font-bold text-rose-300 tabular-nums mt-0.5">{stats.cancelledCount}</p>
          </div>
        </div>
      </section>

      {/* Clean Breakdown List */}
      <section className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100">
        <div className="px-4 py-3.5 flex items-center justify-between gap-3 text-sm">
          <span className="text-slate-600">অর্ডারের মোট ডেলিভারি চার্জ</span>
          <span className="font-bold text-slate-950 tabular-nums">
            {formatMoney(stats.totalDeliveryCharge)}
          </span>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between gap-3 text-sm">
          <span className="text-slate-600">অনলাইন পেমেন্ট ডেলিভারি (ক্যাশ ছাড়া)</span>
          <span className="font-bold text-emerald-800 tabular-nums">
            {formatMoney(stats.onlineDelivered)}
          </span>
        </div>
      </section>

      {/* History List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">ডেলিভারি ইতিহাস</h3>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setHistoryFilter('delivered')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                historyFilter === 'delivered'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সম্পন্ন ({stats.deliveredCount})
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('cancelled')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                historyFilter === 'cancelled'
                  ? 'bg-white text-rose-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাতিল ({stats.cancelledCount})
            </button>
          </div>
        </div>

        {historyRows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 py-10 px-4 text-center space-y-1.5">
            <Package className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              {period === 'today' ? 'আজকে এই তালিকায় কোনো অর্ডার নেই' : 'কোনো অর্ডার পাওয়া যায়নি'}
            </p>
            {period === 'today' && (
              <button
                type="button"
                onClick={() => setPeriod('all')}
                className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer pt-1"
              >
                সব সময়ের হিসাব দেখুন
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
            {historyRows.map((o) => {
              const isDel = o.status === 'Delivered';
              const isCodPaid = o.paymentMethod === 'Cash on Delivery' && o.paymentStatus === 'Paid';
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onOpenDetail(o)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isDel ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {isDel ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {o.customerName}
                      </p>
                      <p className="text-xs text-slate-500 truncate tabular-nums">
                        #{o.id.replace(/^#/, '')} · {formatShortArea(o) || formatDateTimeBn(o.updatedAt || o.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-950 tabular-nums">
                        {formatMoney(o.grandTotal)}
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          isDel ? (isCodPaid ? 'text-emerald-700' : 'text-slate-500') : 'text-rose-600'
                        }`}
                      >
                        {isDel
                          ? isCodPaid
                            ? 'ক্যাশ সংগৃহীত'
                            : getPaymentMethodLabelBn(o.paymentMethod)
                          : getStatusLabelBn(o.status)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
