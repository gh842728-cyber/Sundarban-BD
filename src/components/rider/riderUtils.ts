import { OrderStatus, RiderOrder } from '../../types';

export const PENDING_STATUSES = new Set<OrderStatus>(['Pending', 'Confirmed', 'Processing', 'Packed']);

export const CANCEL_REASONS = [
  'কাস্টমার ফোন ধরেননি',
  'কাস্টমার অর্ডার বাতিল করেছেন',
  'ঠিকানা খুঁজে পাওয়া যায়নি',
  'অন্য সময় ডেলিভারি চান',
  'পণ্য নিতে অস্বীকার করেছেন',
];

export function formatFullAddress(order: RiderOrder): string {
  return [order.houseRoadAddress, order.village, order.union, order.upazila, order.district]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
}

export function formatShortArea(order: RiderOrder): string {
  return [order.village, order.union, order.upazila]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
}

export function getStatusLabelBn(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'নতুন অর্ডার';
    case 'Confirmed':
      return 'নিশ্চিত';
    case 'Processing':
      return 'প্রস্তুত হচ্ছে';
    case 'Packed':
      return 'প্যাক করা হয়েছে';
    case 'Out for Delivery':
      return 'ডেলিভারির পথে';
    case 'Delivered':
      return 'ডেলিভারি সম্পন্ন';
    case 'Cancelled':
      return 'বাতিল';
    case 'Returned':
      return 'রিটার্ন';
    default:
      return status;
  }
}

export function getPaymentMethodLabelBn(method: RiderOrder['paymentMethod']): string {
  if (method === 'Cash on Delivery') return 'ক্যাশ অন ডেলিভারি';
  if (method === 'bKash') return 'বিকাশ';
  if (method === 'Nagad') return 'নগদ';
  return method;
}

export function formatRelativeTimeBn(iso?: string): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'এইমাত্র';
  if (diffMin < 60) return `${diffMin} মি. আগে`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} দিন আগে`;
  try {
    return new Date(ts).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' });
  } catch {
    return new Date(ts).toLocaleDateString();
  }
}

export function formatDateTimeBn(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return '';
  try {
    return dt.toLocaleString('bn-BD', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return dt.toLocaleString();
  }
}

export function isSameLocalDay(iso?: string): boolean {
  if (!iso) return false;
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return false;
  const now = new Date();
  return (
    dt.getFullYear() === now.getFullYear() &&
    dt.getMonth() === now.getMonth() &&
    dt.getDate() === now.getDate()
  );
}

export function getInitials(name: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'SB';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function formatMoney(amount: number): string {
  const num = Number(amount) || 0;
  return `৳${num.toLocaleString('en-US')}`;
}
