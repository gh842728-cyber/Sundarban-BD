/**
 * SUNDARBAN BD — পাইকগাছা উপজেলার সকল ইউনিয়ন ও পৌরসভার অফিসিয়াল ডেলিভারি চার্জ তালিকা
 * ব্যবহারকারীর সুনির্দিষ্ট নির্দেশনা অনুযায়ী নির্ধারিত:
 * - ৭নং গদাইপুর ইউনিয়ন: ২০ টাকা
 * - ২নং কপিলমুনি ইউনিয়ন: ৪০ টাকা
 * - পাইকগাছা পৌরসভা: ৪০ টাকা
 * - বাকি সব ইউনিয়ন (রাড়ুলী, লস্কর, হরিঢালী, লতা, দেলুটি, সোলাদানা, গড়ইখালী, চাঁদখালী): আলোচনা সাপেক্ষে
 */

export interface UnionDeliveryOption {
  name: string;
  shortName: string;
  type: 'fixed' | 'negotiable';
  fee: number; // 20 or 40 for fixed; 0 for negotiable
  feeTextBn: string; // '২০ টাকা', '৪০ টাকা', 'আলোচনা সাপেক্ষে'
}

export const OFFICIAL_PHONE_PRIMARY = '01932-813616';
export const OFFICIAL_PHONE_SECONDARY = '01913178633';

export const PAIKGACHA_DELIVERY_UNIONS: UnionDeliveryOption[] = [
  {
    name: '৭নং গদাইপুর ইউনিয়ন',
    shortName: 'গদাইপুর',
    type: 'fixed',
    fee: 20,
    feeTextBn: '২০ টাকা',
  },
  {
    name: 'পাইকগাছা পৌরসভা',
    shortName: 'পৌরসভা',
    type: 'fixed',
    fee: 50,
    feeTextBn: '৫০ টাকা',
  },
  {
    name: '২নং কপিলমুনি ইউনিয়ন',
    shortName: 'কপিলমুনি',
    type: 'fixed',
    fee: 50,
    feeTextBn: '৫০ টাকা',
  },
  {
    name: '৮নং রাড়ুলী ইউনিয়ন',
    shortName: 'রাড়ুলী',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '৬নং লস্কর ইউনিয়ন',
    shortName: 'লস্কর',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '১নং হরিঢালী ইউনিয়ন',
    shortName: 'হরিঢালী',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '৩নং লতা ইউনিয়ন',
    shortName: 'লতা',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '৪নং দেলুটি ইউনিয়ন',
    shortName: 'দেলুটি',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '৫নং সোলাদানা ইউনিয়ন',
    shortName: 'সোলাদানা',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: '১০নং গড়ইখালী ইউনিয়ন',
    shortName: 'গড়ইখালী',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
  {
    name: 'চাঁদখালী ইউনিয়ন',
    shortName: 'চাঁদখালী',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  },
];

export function getUnionDeliveryInfo(unionName: string): UnionDeliveryOption {
  const match = PAIKGACHA_DELIVERY_UNIONS.find(
    (u) =>
      u.name === unionName ||
      u.shortName === unionName ||
      unionName.includes(u.shortName)
  );
  if (match) return match;

  // Default fallback if custom union
  return {
    name: unionName || 'পাইকগাছা',
    shortName: unionName || 'পাইকগাছা',
    type: 'negotiable',
    fee: 0,
    feeTextBn: 'আলোচনা সাপেক্ষে',
  };
}
