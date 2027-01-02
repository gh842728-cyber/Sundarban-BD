import { Offer, Product, WebsiteSettings } from '../types';

export interface ResolvedComboItem {
  key: string;
  isCustom: boolean;
  product?: Product;
  name: string;
  unitLabel: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  regularUnitPrice: number;
  lineRegular: number;
  lineSale: number;
  outOfStock: boolean;
}

export interface ComboBreakdown {
  items: ResolvedComboItem[];
  storeItems: ResolvedComboItem[];
  customItems: ResolvedComboItem[];
  itemCount: number;
  totalUnits: number;
  sumRegular: number;
  sumSale: number;
  packPrice: number;
  compareAtPrice: number;
  savedAmount: number;
  discountPercent: number;
  isExpired: boolean;
  daysLeft: number | null;
  hasOutOfStock: boolean;
  freeDelivery: boolean;
  summaryText: string;
}

export function getOfferNormalizedItems(
  offer: Offer
): { productId: string; quantity: number; customPrice?: number }[] {
  if (Array.isArray(offer.comboItems) && offer.comboItems.length > 0) {
    return offer.comboItems
      .filter((ci) => ci && ci.productId)
      .map((ci) => ({
        productId: String(ci.productId),
        quantity: Math.max(1, Math.floor(Number(ci.quantity) || 1)),
        ...(ci.customPrice !== undefined && Number(ci.customPrice) >= 0
          ? { customPrice: Number(ci.customPrice) }
          : {}),
      }));
  }
  if (Array.isArray(offer.productIds) && offer.productIds.length > 0) {
    return offer.productIds.map((pid) => ({ productId: String(pid), quantity: 1 }));
  }
  return [];
}

export function getComboBreakdown(offer: Offer, products: Product[]): ComboBreakdown {
  const prodMap = new Map<string, Product>();
  for (const p of products) {
    prodMap.set(p.id, p);
  }

  const normalized = getOfferNormalizedItems(offer);
  const storeItems: ResolvedComboItem[] = [];
  for (const entry of normalized) {
    const prod = prodMap.get(entry.productId);
    if (!prod || prod.status === 'draft' || prod.isHidden) continue;
    const reg = Number(prod.regularPrice || prod.salePrice || 0);
    const sale =
      entry.customPrice !== undefined && !isNaN(entry.customPrice)
        ? entry.customPrice
        : Number(prod.salePrice || reg || 0);
    storeItems.push({
      key: `prod:${prod.id}`,
      isCustom: false,
      product: prod,
      name: prod.nameBn,
      unitLabel: prod.unit || 'পিস',
      imageUrl: prod.images?.[0] || '/logo.png',
      quantity: entry.quantity,
      unitPrice: sale,
      regularUnitPrice: reg,
      lineRegular: reg * entry.quantity,
      lineSale: sale * entry.quantity,
      outOfStock: Number(prod.stockQuantity) < entry.quantity,
    });
  }

  const customItems: ResolvedComboItem[] = [];
  if (Array.isArray(offer.customItems)) {
    for (const c of offer.customItems) {
      if (!c || !String(c.name || '').trim()) continue;
      const qty = Math.max(1, Math.floor(Number(c.quantity) || 1));
      const price = Math.max(0, Number(c.price) || 0);
      customItems.push({
        key: `custom:${c.id}`,
        isCustom: true,
        name: String(c.name).trim(),
        unitLabel: String(c.unitLabel || '').trim(),
        imageUrl: c.imageUrl || offer.imageUrl || '/logo.png',
        quantity: qty,
        unitPrice: price,
        regularUnitPrice: price,
        lineRegular: price * qty,
        lineSale: price * qty,
        outOfStock: false,
      });
    }
  }

  const items = [...storeItems, ...customItems];
  const sumRegular = items.reduce((s, i) => s + i.lineRegular, 0);
  const sumSale = items.reduce((s, i) => s + i.lineSale, 0);
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);

  const explicitOfferPrice =
    offer.offerPrice !== undefined && Number(offer.offerPrice) > 0
      ? Number(offer.offerPrice)
      : undefined;
  const packPrice = explicitOfferPrice !== undefined ? explicitOfferPrice : sumSale;

  const explicitRegular =
    offer.regularPrice !== undefined && Number(offer.regularPrice) > packPrice
      ? Number(offer.regularPrice)
      : 0;
  const compareAtPrice = Math.max(
    explicitRegular,
    sumRegular > packPrice ? sumRegular : 0,
    sumSale > packPrice ? sumSale : 0
  );

  const savedAmount = compareAtPrice > packPrice ? compareAtPrice - packPrice : 0;
  const discountPercent =
    savedAmount > 0 && compareAtPrice > 0
      ? Math.round((savedAmount / compareAtPrice) * 100)
      : Number(offer.discountPercent) > 0
      ? Number(offer.discountPercent)
      : 0;

  let isExpired = false;
  let daysLeft: number | null = null;
  if (offer.validUntil) {
    const end = new Date(`${offer.validUntil}T23:59:59`);
    if (!isNaN(end.getTime())) {
      const diffMs = end.getTime() - Date.now();
      if (diffMs < 0) {
        isExpired = true;
        daysLeft = 0;
      } else {
        daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      }
    }
  }

  const hasOutOfStock = items.some((i) => i.outOfStock);
  const summaryText = items
    .map((i) =>
      i.unitLabel && i.isCustom
        ? `${i.name} (${i.unitLabel}) ×${i.quantity}`
        : `${i.name} ×${i.quantity}`
    )
    .join(', ');

  return {
    items,
    storeItems,
    customItems,
    itemCount: items.length,
    totalUnits,
    sumRegular,
    sumSale,
    packPrice,
    compareAtPrice,
    savedAmount,
    discountPercent,
    isExpired,
    daysLeft,
    hasOutOfStock,
    freeDelivery: Boolean(offer.freeDelivery),
    summaryText,
  };
}

/**
 * Converts a Combo Offer (existing store products + custom standalone items) into a single
 * bundle Product so cart & direct checkout order everything together at the custom pack price.
 */
export function buildComboProduct(offer: Offer, products: Product[]): Product {
  const breakdown = getComboBreakdown(offer, products);
  const fallbackImg = breakdown.items[0]?.imageUrl || '/logo.png';
  const now = new Date().toISOString();
  const stockLimit =
    offer.stockLimit !== undefined && Number(offer.stockLimit) > 0
      ? Math.floor(Number(offer.stockLimit))
      : 99;

  return {
    id: `combo:${offer.id}`,
    nameBn: `কম্বো প্যাক: ${offer.title}`,
    nameEn: `Combo Pack: ${offer.title}`,
    description: breakdown.summaryText
      ? `কম্বো প্যাকে থাকছে: ${breakdown.summaryText}`
      : offer.description || offer.subtitle || offer.title,
    regularPrice: breakdown.compareAtPrice > 0 ? breakdown.compareAtPrice : breakdown.packPrice,
    salePrice: breakdown.packPrice,
    discountPercent: breakdown.discountPercent || undefined,
    category: 'কম্বো বাজার',
    stockQuantity: breakdown.hasOutOfStock || breakdown.isExpired ? 0 : stockLimit,
    unit: 'Bundle',
    images: [offer.imageUrl || fallbackImg],
    isAvailable: !breakdown.hasOutOfStock && !breakdown.isExpired && offer.active,
    status: 'published',
    isComboBundle: true,
    comboOfferId: offer.id,
    comboSummary: breakdown.summaryText,
    freeDelivery: Boolean(offer.freeDelivery),
    createdAt: offer.createdAt || now,
    updatedAt: offer.updatedAt || now,
  };
}

export interface FreeDeliveryStatus {
  isFree: boolean;
  reason: 'combo' | 'threshold' | 'disabled' | 'none';
  threshold: number;
  amountNeeded: number;
  progressPercent: number;
  enabled: boolean;
}

export function getFreeDeliveryStatus(
  itemTotal: number,
  hasFreeDeliveryItem: boolean,
  settings: WebsiteSettings
): FreeDeliveryStatus {
  const enabled = settings.deliveryCharges?.freeDeliveryEnabled !== false;
  const threshold = Math.max(0, Number(settings.deliveryCharges?.freeDeliveryMin ?? 1500));

  if (hasFreeDeliveryItem) {
    return {
      isFree: true,
      reason: 'combo',
      threshold,
      amountNeeded: 0,
      progressPercent: 100,
      enabled,
    };
  }

  if (!enabled || threshold <= 0) {
    return {
      isFree: false,
      reason: 'disabled',
      threshold: 0,
      amountNeeded: 0,
      progressPercent: 0,
      enabled: false,
    };
  }

  if (itemTotal >= threshold) {
    return {
      isFree: true,
      reason: 'threshold',
      threshold,
      amountNeeded: 0,
      progressPercent: 100,
      enabled: true,
    };
  }

  return {
    isFree: false,
    reason: 'none',
    threshold,
    amountNeeded: Math.max(0, threshold - itemTotal),
    progressPercent: Math.min(100, Math.round((itemTotal / threshold) * 100)),
    enabled: true,
  };
}
