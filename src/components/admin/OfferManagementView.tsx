import React, { useState, useMemo } from 'react';
import {
  Tag,
  PlusCircle,
  Edit,
  Trash2,
  Upload,
  CheckCircle,
  X,
  Search,
  Power,
  Package,
  Truck,
  Plus,
  Minus,
  Calendar,
  Sparkles,
  ImagePlus,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Offer } from '../../types';
import { uploadMediaImage } from '../../utils/mediaStorage';
import { getComboBreakdown } from '../../utils/comboUtils';

interface OfferManagementViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface SelectedStoreComboItem {
  productId: string;
  quantity: number;
  customPrice?: number;
}

interface CustomComboItemDraft {
  id: string;
  name: string;
  unitLabel: string;
  quantity: number;
  price: number;
  imageUrl: string;
}

const BADGE_PRESETS = ['কম্বো প্যাক', 'সুপার সেভার', 'ফ্যামিলি বাজার', 'ফ্রি ডেলিভারি', 'সীমিত সময়'];

export const OfferManagementView: React.FC<OfferManagementViewProps> = ({ onNotify }) => {
  const { offers, products, settings, addOffer, updateOffer, deleteOffer } = useStore();
  const currency = settings.currencySymbol || '৳';

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('কম্বো প্যাক');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');

  // Existing store products with custom qty + custom unit price
  const [comboItems, setComboItems] = useState<SelectedStoreComboItem[]>([]);
  // Standalone custom items NOT in the main product catalog (with separate photo!)
  const [customItems, setCustomItems] = useState<CustomComboItemDraft[]>([]);

  const [freeDelivery, setFreeDelivery] = useState(false);
  const [stockLimit, setStockLimit] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);

  // Picker UI states
  const [itemTab, setItemTab] = useState<'store' | 'custom'>('store');
  const [prodSearch, setProdSearch] = useState('');

  // New custom item draft fields
  const [newCustomName, setNewCustomName] = useState('');
  const [newCustomUnit, setNewCustomUnit] = useState('১ প্যাক');
  const [newCustomQty, setNewCustomQty] = useState('1');
  const [newCustomPrice, setNewCustomPrice] = useState('');
  const [newCustomImg, setNewCustomImg] = useState('');
  const [isUploadingCustomImg, setIsUploadingCustomImg] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedOffers = useMemo(
    () =>
      [...(offers || [])].sort(
        (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)
      ),
    [offers]
  );

  const productsMap = useMemo(() => {
    const map = new Map<string, (typeof products)[number]>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, prodSearch]);

  // Live sum of all selected store items + custom standalone items
  const liveTotals = useMemo(() => {
    let storeRegularSum = 0;
    let storeCustomSum = 0;
    for (const ci of comboItems) {
      const p = productsMap.get(ci.productId);
      if (!p) continue;
      const qty = Math.max(1, Number(ci.quantity) || 1);
      const reg = Number(p.regularPrice || p.salePrice || 0);
      const effectiveUnit =
        ci.customPrice !== undefined && !isNaN(ci.customPrice)
          ? Number(ci.customPrice)
          : Number(p.salePrice || reg || 0);
      storeRegularSum += reg * qty;
      storeCustomSum += effectiveUnit * qty;
    }
    let customSum = 0;
    for (const c of customItems) {
      customSum += (Number(c.price) || 0) * Math.max(1, Number(c.quantity) || 1);
    }
    const totalRegular = storeRegularSum + customSum;
    const totalEffective = storeCustomSum + customSum;
    return {
      totalRegular,
      totalEffective,
      totalItemsCount: comboItems.length + customItems.length,
    };
  }, [comboItems, customItems, productsMap]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('কম্বো প্যাক');
    setDescription('');
    setImageUrl('');
    setOfferPrice('');
    setRegularPrice('');
    setDiscountPercent('');
    setComboItems([]);
    setCustomItems([]);
    setFreeDelivery(false);
    setStockLimit('');
    setValidUntil('');
    setSortOrder(String(sortedOffers.length + 1));
    setActive(true);
    setItemTab('store');
    setProdSearch('');
    setNewCustomName('');
    setNewCustomUnit('১ প্যাক');
    setNewCustomQty('1');
    setNewCustomPrice('');
    setNewCustomImg('');
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const handleOpenEdit = (offer: Offer) => {
    setEditingId(offer.id);
    setTitle(offer.title || '');
    setSubtitle(offer.subtitle || '');
    setBadgeText(offer.badgeText || 'কম্বো প্যাক');
    setDescription(offer.description || '');
    setImageUrl(offer.imageUrl || '');
    setOfferPrice(offer.offerPrice !== undefined ? String(offer.offerPrice) : '');
    setRegularPrice(offer.regularPrice !== undefined ? String(offer.regularPrice) : '');
    setDiscountPercent(offer.discountPercent !== undefined ? String(offer.discountPercent) : '');

    if (Array.isArray(offer.comboItems) && offer.comboItems.length > 0) {
      setComboItems(
        offer.comboItems.map((ci) => ({
          productId: ci.productId,
          quantity: Math.max(1, Number(ci.quantity) || 1),
          ...(ci.customPrice !== undefined ? { customPrice: Number(ci.customPrice) } : {}),
        }))
      );
    } else if (Array.isArray(offer.productIds) && offer.productIds.length > 0) {
      setComboItems(offer.productIds.map((pid) => ({ productId: pid, quantity: 1 })));
    } else {
      setComboItems([]);
    }

    setCustomItems(
      Array.isArray(offer.customItems)
        ? offer.customItems.map((c) => ({
            id: c.id || `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: c.name || '',
            unitLabel: c.unitLabel || '',
            quantity: Math.max(1, Number(c.quantity) || 1),
            price: Math.max(0, Number(c.price) || 0),
            imageUrl: c.imageUrl || '',
          }))
        : []
    );

    setFreeDelivery(Boolean(offer.freeDelivery));
    setStockLimit(offer.stockLimit ? String(offer.stockLimit) : '');
    setValidUntil(offer.validUntil || '');
    setSortOrder(String(offer.sortOrder ?? 1));
    setActive(offer.active !== false);
    setItemTab('store');
    setShowForm(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadMediaImage(file, 'offers');
      setImageUrl(url);
      onNotify('✓ কম্বোর প্রধান ছবি প্রস্তুত হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ছবি আপলোড ব্যর্থ'), 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCustomItemImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingCustomImg(true);
      const url = await uploadMediaImage(file, 'offers');
      setNewCustomImg(url);
      onNotify('✓ আলাদা পণ্যের ছবি প্রস্তুত হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ছবি আপলোড ব্যর্থ'), 'error');
    } finally {
      setIsUploadingCustomImg(false);
    }
  };

  const toggleStoreProduct = (prodId: string) => {
    setComboItems((prev) => {
      const exists = prev.some((i) => i.productId === prodId);
      if (exists) return prev.filter((i) => i.productId !== prodId);
      const p = productsMap.get(prodId);
      return [
        ...prev,
        {
          productId: prodId,
          quantity: 1,
          customPrice: p ? Number(p.salePrice || p.regularPrice || 0) : undefined,
        },
      ];
    });
  };

  const updateStoreComboQty = (prodId: string, delta: number) => {
    setComboItems((prev) =>
      prev.map((i) =>
        i.productId === prodId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i
      )
    );
  };

  const updateStoreComboPrice = (prodId: string, priceStr: string) => {
    setComboItems((prev) =>
      prev.map((i) =>
        i.productId === prodId
          ? { ...i, customPrice: priceStr === '' ? undefined : Math.max(0, Number(priceStr) || 0) }
          : i
      )
    );
  };

  const handleAddCustomItem = () => {
    const cleanName = newCustomName.trim();
    const qty = Math.max(1, Math.floor(Number(newCustomQty) || 1));
    const price = Math.max(0, Number(newCustomPrice) || 0);
    if (!cleanName) {
      onNotify('ত্রুটি: আলাদা পণ্যের নাম লিখুন', 'error');
      return;
    }
    setCustomItems((prev) => [
      ...prev,
      {
        id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        unitLabel: newCustomUnit.trim() || 'পিস',
        quantity: qty,
        price,
        imageUrl: newCustomImg.trim(),
      },
    ]);
    setNewCustomName('');
    setNewCustomUnit('১ প্যাক');
    setNewCustomQty('1');
    setNewCustomPrice('');
    setNewCustomImg('');
    onNotify('✓ আলাদা পণ্য কম্বোতে যুক্ত হয়েছে!');
  };

  const applyQuickDiscount = (percent: number) => {
    const base = liveTotals.totalEffective > 0 ? liveTotals.totalEffective : liveTotals.totalRegular;
    if (base <= 0) {
      onNotify('আগে কম্বোতে কমপক্ষে ১টি পণ্য যুক্ত করুন', 'error');
      return;
    }
    const discounted = Math.max(0, Math.round(base * (1 - percent / 100)));
    setRegularPrice(String(Math.round(liveTotals.totalRegular > base ? liveTotals.totalRegular : base)));
    setOfferPrice(String(discounted));
    setDiscountPercent(String(percent));
  };

  const applyExactSumAsPrice = () => {
    if (liveTotals.totalEffective <= 0) return;
    setRegularPrice(
      String(Math.round(liveTotals.totalRegular > liveTotals.totalEffective ? liveTotals.totalRegular : liveTotals.totalEffective))
    );
    setOfferPrice(String(Math.round(liveTotals.totalEffective)));
    const pct =
      liveTotals.totalRegular > liveTotals.totalEffective
        ? Math.round(((liveTotals.totalRegular - liveTotals.totalEffective) / liveTotals.totalRegular) * 100)
        : 0;
    setDiscountPercent(pct > 0 ? String(pct) : '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('ত্রুটি: কম্বো / অফারের নাম লিখুন', 'error');
      return;
    }

    const op = offerPrice.trim()
      ? Number(offerPrice)
      : liveTotals.totalEffective > 0
      ? Math.round(liveTotals.totalEffective)
      : undefined;
    const rp = regularPrice.trim()
      ? Number(regularPrice)
      : liveTotals.totalRegular > (op || 0)
      ? Math.round(liveTotals.totalRegular)
      : undefined;
    let dp = discountPercent.trim() ? Number(discountPercent) : undefined;
    if (dp === undefined && rp && op && rp > op) {
      dp = Math.round(((rp - op) / rp) * 100);
    }

    try {
      setIsSaving(true);
      const cleanComboItems = comboItems.map((ci) => ({
        productId: ci.productId,
        quantity: Math.max(1, Number(ci.quantity) || 1),
        ...(ci.customPrice !== undefined && !isNaN(ci.customPrice)
          ? { customPrice: Math.max(0, Number(ci.customPrice)) }
          : {}),
      }));
      const cleanCustomItems = customItems.map((c) => ({
        id: c.id,
        name: c.name.trim(),
        unitLabel: c.unitLabel.trim(),
        quantity: Math.max(1, Number(c.quantity) || 1),
        price: Math.max(0, Number(c.price) || 0),
        ...(c.imageUrl.trim() ? { imageUrl: c.imageUrl.trim() } : {}),
      }));

      const payload: Partial<Offer> = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        badgeText: badgeText.trim() || 'কম্বো প্যাক',
        description: description.trim(),
        imageUrl:
          imageUrl.trim() ||
          cleanCustomItems.find((c) => c.imageUrl)?.imageUrl ||
          productsMap.get(cleanComboItems[0]?.productId || '')?.images?.[0] ||
          '',
        ...(op !== undefined && !isNaN(op) ? { offerPrice: op } : {}),
        ...(rp !== undefined && !isNaN(rp) ? { regularPrice: rp } : {}),
        ...(dp !== undefined && !isNaN(dp) ? { discountPercent: dp } : {}),
        productIds: cleanComboItems.map((ci) => ci.productId),
        comboItems: cleanComboItems,
        customItems: cleanCustomItems,
        freeDelivery,
        ...(stockLimit.trim() && Number(stockLimit) > 0
          ? { stockLimit: Math.floor(Number(stockLimit)) }
          : { stockLimit: 0 }),
        validUntil: validUntil.trim(),
        active,
        sortOrder: Number(sortOrder) || 1,
      };

      if (editingId) {
        await updateOffer(editingId, payload);
        onNotify('✓ কম্বো প্যাক আপডেট হয়েছে — কাস্টমার সাইটে সাথে সাথে লাইভ!');
      } else {
        await addOffer(payload);
        onNotify('✓ নতুন কম্বো প্যাক তৈরি হয়েছে — সাথে সাথে লাইভ!');
      }

      setShowForm(false);
      resetForm();
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'কম্বো সেভ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleOfferActive = async (offer: Offer) => {
    try {
      await updateOffer(offer.id, { active: !offer.active });
      onNotify(
        !offer.active
          ? `✓ "${offer.title}" চালু করা হয়েছে — কাস্টমার এখন দেখতে ও অর্ডার করতে পারবে!`
          : `"${offer.title}" বন্ধ করা হয়েছে।`
      );
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-rose-600" />
            <span>প্রফেশনাল কম্বো বাজার ও অফার ম্যানেজমেন্ট</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            বর্তমান পণ্য ও <strong>আলাদা ছবিযুক্ত নতুন পণ্য</strong>—দুটোই নিজের মতো দাম ও পরিমাণ দিয়ে একসাথে কম্বো বানান, ফ্রি ডেলিভারি দিন এবং কাস্টমার ১ ক্লিকেই পুরো কম্বো একসাথে ডাইরেক্ট অর্ডার করতে পারবে!
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>নতুন কম্বো / অফার যোগ</span>
        </button>
      </div>

      {/* Add / Edit Professional Combo Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-emerald-300 shadow-md space-y-4 text-xs sm:text-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <h4 className="font-black text-gray-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{editingId ? 'কম্বো প্যাক সম্পাদনা করুন' : 'নতুন প্রফেশনাল কম্বো প্যাক তৈরি করুন'}</span>
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">
                কম্বো / অফারের নাম <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: ফ্যামিলি বাজার সুপার কম্বো প্যাক"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">ব্যাজ লেখা (Badge)</label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="কম্বো প্যাক"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {BADGE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBadgeText(preset)}
                    className="px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">সাবটাইটেল</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="যেমন: এক প্যাকে পুরো মাসের বাজার — ফ্রি ডেলিভারি!"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">বিস্তারিত বিবরণ / শর্তাবলি</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="সংক্ষিপ্ত তথ্য বা শর্তাবলি..."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Main Combo Cover Photo */}
          <div className="space-y-2">
            <label className="block font-bold text-gray-700 text-xs">
              কম্বোর মূল কভার ছবি (ফাঁকা রাখলে ভেতরের পণ্যের ছবি অটো বসবে)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... অথবা আপলোড করুন"
                className="flex-1 min-w-[180px] px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
              <label className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer text-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'আপলোড...' : 'কভার ছবি আপলোড'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Combo cover preview"
                className="w-32 h-20 rounded-xl object-cover border border-rose-200"
              />
            )}
          </div>

          {/* TWO-MODE ITEM BUILDER: Existing Store Products OR Separate Custom Items */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-xs sm:text-sm text-gray-900 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-700" />
                <span>কম্বোতে কী কী পণ্য থাকবে? ({liveTotals.totalItemsCount} টি আইটেম)</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setItemTab('store')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
                    itemTab === 'store'
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  বর্তমান পণ্য ({comboItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setItemTab('custom')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
                    itemTab === 'custom'
                      ? 'bg-amber-500 text-gray-950 border-amber-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  + আলাদা/নতুন পণ্য ({customItems.length})
                </button>
              </div>
            </div>

            {itemTab === 'store' ? (
              <div className="space-y-2.5">
                <div className="relative">
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="দোকানের পণ্য খুঁজুন..."
                    className="w-full pl-8 pr-3 py-2 text-xs border border-gray-300 rounded-xl bg-white"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                  {filteredProducts.map((p) => {
                    const checked = comboItems.some((ci) => ci.productId === p.id);
                    return (
                      <label
                        key={p.id}
                        className={`p-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-400'
                            : 'bg-white border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStoreProduct(p.id)}
                          className="w-4 h-4 accent-emerald-700 shrink-0"
                        />
                        <img
                          src={p.images?.[0] || '/logo.png'}
                          alt={p.nameBn}
                          className="w-9 h-9 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="font-bold text-gray-900 truncate">{p.nameBn}</p>
                          <p className="text-[10px] text-emerald-800 font-bold">
                            {currency}{p.salePrice} / {p.unit}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2.5">
                <p className="text-[11px] font-bold text-amber-950">
                  দোকানের মূল তালিকার বাইরে যেকোনো আলাদা পণ্য ও তার আলাদা ছবি ও দাম এখানে যোগ করুন:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustomName}
                    onChange={(e) => setNewCustomName(e.target.value)}
                    placeholder="পণ্যের নাম (যেমন: স্পেশাল মিনিকেট চাল)"
                    className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={newCustomUnit}
                    onChange={(e) => setNewCustomUnit(e.target.value)}
                    placeholder="ওজন / প্যাক (যেমন: ২ কেজি, ১ লিটার)"
                    className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    value={newCustomQty}
                    onChange={(e) => setNewCustomQty(e.target.value)}
                    placeholder="সংখ্যা (Qty)"
                    className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                  />
                  <input
                    type="number"
                    min="0"
                    value={newCustomPrice}
                    onChange={(e) => setNewCustomPrice(e.target.value)}
                    placeholder={`প্রতি পিসের দাম (${currency})`}
                    className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newCustomImg}
                    onChange={(e) => setNewCustomImg(e.target.value)}
                    placeholder="পণ্যের ছবির লিংক বা পাশে আপলোড করুন"
                    className="flex-1 min-w-[160px] px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                  />
                  <label className="px-3 py-2 bg-white hover:bg-amber-100 border border-amber-400 text-amber-950 rounded-xl font-bold flex items-center gap-1 cursor-pointer text-xs">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{isUploadingCustomImg ? 'আপলোড...' : 'আলাদা ছবি'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCustomItemImageUpload}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-gray-950 font-black rounded-xl text-xs cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>কম্বোতে যোগ</span>
                  </button>
                </div>
                {newCustomImg && (
                  <img
                    src={newCustomImg}
                    alt="Custom item preview"
                    className="w-16 h-16 rounded-lg object-cover border border-amber-300"
                  />
                )}
              </div>
            )}

            {/* Selected Items Editor (Per-item Qty + Per-item Custom Price!) */}
            {liveTotals.totalItemsCount > 0 && (
              <div className="bg-white border border-emerald-200 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-emerald-950">
                    নির্বাচিত আইটেমসমূহ — প্রতিটির সংখ্যা ও দাম নিজের মতো বদলাতে পারবেন:
                  </span>
                  <span className="font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    মোট হিসাব: {currency}{Math.round(liveTotals.totalEffective)}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {comboItems.map((ci) => {
                    const p = productsMap.get(ci.productId);
                    if (!p) return null;
                    const unitVal = ci.customPrice !== undefined ? ci.customPrice : p.salePrice;
                    return (
                      <div
                        key={`s-${ci.productId}`}
                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <img
                            src={p.images?.[0] || '/logo.png'}
                            alt={p.nameBn}
                            className="w-8 h-8 rounded object-cover border border-gray-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{p.nameBn}</p>
                            <span className="text-[10px] text-emerald-700 font-semibold">দোকানের পণ্য</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center border border-gray-300 rounded-lg bg-white overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateStoreComboQty(ci.productId, -1)}
                              className="px-1.5 py-1 hover:bg-gray-100 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-black tabular-nums">{ci.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateStoreComboQty(ci.productId, 1)}
                              className="px-1.5 py-1 hover:bg-gray-100 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-500">{currency}</span>
                            <input
                              type="number"
                              min="0"
                              value={unitVal}
                              onChange={(e) => updateStoreComboPrice(ci.productId, e.target.value)}
                              className="w-16 px-1.5 py-1 border border-gray-300 rounded-lg bg-white text-xs font-bold text-emerald-900"
                              title="কম্বোতে এই পণ্যের দাম"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleStoreProduct(ci.productId)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="বাদ দিন"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {customItems.map((c) => (
                    <div
                      key={`c-${c.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-amber-50/70 border border-amber-200 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <img
                          src={c.imageUrl || '/logo.png'}
                          alt={c.name}
                          className="w-8 h-8 rounded object-cover border border-amber-300 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">
                            {c.name} {c.unitLabel ? `(${c.unitLabel})` : ''}
                          </p>
                          <span className="text-[10px] text-amber-800 font-semibold">আলাদা পণ্য</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center border border-amber-300 rounded-lg bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setCustomItems((prev) =>
                                prev.map((it) =>
                                  it.id === c.id ? { ...it, quantity: Math.max(1, it.quantity - 1) } : it
                                )
                              )
                            }
                            className="px-1.5 py-1 hover:bg-amber-50 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-black tabular-nums">{c.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomItems((prev) =>
                                prev.map((it) =>
                                  it.id === c.id ? { ...it, quantity: it.quantity + 1 } : it
                                )
                              )
                            }
                            className="px-1.5 py-1 hover:bg-amber-50 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-gray-500">{currency}</span>
                          <input
                            type="number"
                            min="0"
                            value={c.price}
                            onChange={(e) =>
                              setCustomItems((prev) =>
                                prev.map((it) =>
                                  it.id === c.id
                                    ? { ...it, price: Math.max(0, Number(e.target.value) || 0) }
                                    : it
                                )
                              )
                            }
                            className="w-16 px-1.5 py-1 border border-amber-300 rounded-lg bg-white text-xs font-bold text-amber-950"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setCustomItems((prev) => prev.filter((it) => it.id !== c.id))}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          title="বাদ দিন"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pricing Calculator + Quick Discounts */}
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-xs text-emerald-950">
                কম্বো প্যাকের চূড়ান্ত মূল্য (নিজের মতো সেট করুন)
              </span>
              {liveTotals.totalEffective > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={applyExactSumAsPrice}
                    className="px-2 py-0.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[10px] font-bold cursor-pointer hover:bg-emerald-100"
                  >
                    মোট={currency}{Math.round(liveTotals.totalEffective)} বসান
                  </button>
                  {[5, 10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => applyQuickDiscount(pct)}
                      className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black cursor-pointer"
                    >
                      -{pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-gray-700 mb-1 text-[11px]">
                  কম্বো মূল্য ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder={liveTotals.totalEffective > 0 ? String(Math.round(liveTotals.totalEffective)) : '৪৯৯'}
                  className="w-full px-3 py-2 border border-emerald-400 rounded-xl bg-white text-xs font-black text-emerald-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1 text-[11px]">
                  আগের মূল্য ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  placeholder={liveTotals.totalRegular > 0 ? String(Math.round(liveTotals.totalRegular)) : '৬৫০'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1 text-[11px]">
                  ছাড় (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="১৫"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs font-bold text-rose-700"
                />
              </div>
            </div>
          </div>

          {/* Free Delivery + Expiry + Pack Stock Limit */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-teal-50 border-2 border-teal-300 cursor-pointer">
              <input
                type="checkbox"
                checked={freeDelivery}
                onChange={(e) => setFreeDelivery(e.target.checked)}
                className="w-4 h-4 accent-teal-700 shrink-0"
              />
              <div className="min-w-0">
                <span className="font-black text-xs text-teal-950 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-teal-700" />
                  <span>ফ্রি ডেলিভারি দিন</span>
                </span>
                <span className="text-[10px] text-teal-800 block">
                  এই কম্বো অর্ডারে ডেলিভারি ৳০ হবে
                </span>
              </div>
            </label>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-[11px] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gray-500" />
                <span>মেয়াদ শেষের তারিখ (ঐচ্ছিক)</span>
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-[11px]">
                সীমিত প্যাক সংখ্যা (ঐচ্ছিক)
              </label>
              <input
                type="number"
                min="0"
                value={stockLimit}
                onChange={(e) => setStockLimit(e.target.value)}
                placeholder="যেমন: ২০ প্যাক"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-gray-700">ক্রম:</span>
                <input
                  type="number"
                  min="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-16 px-2 py-1 border border-gray-300 rounded-lg font-bold"
                />
              </div>

              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer text-xs font-bold text-emerald-950">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>কম্বো চালু রাখুন (ON)</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSaving || isUploading || isUploadingCustomImg}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{isSaving ? 'সেভ হচ্ছে...' : editingId ? 'কম্বো আপডেট করুন' : 'কম্বো সেভ করুন'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Existing Combos / Offers List */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-black text-sm text-gray-900">
            সকল কম্বো ও অফার ({sortedOffers.length} টি) — চালু: {sortedOffers.filter((o) => o.active).length} টি
          </h4>
        </div>

        {sortedOffers.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs space-y-2 border-2 border-dashed border-gray-200 rounded-xl">
            <Tag className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">এখনো কোনো কম্বো প্যাক তৈরি করা হয়নি</p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              প্রথম কম্বো তৈরি করুন
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedOffers.map((offer) => {
              const bd = getComboBreakdown(offer, products);
              return (
                <div
                  key={offer.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    offer.active ? 'bg-white border-emerald-200' : 'bg-gray-50 border-gray-200 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {offer.imageUrl ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.title}
                        className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200">
                        <Package className="w-6 h-6" />
                      </div>
                    )}

                    <div className="min-w-0 space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="font-black text-gray-900 text-sm truncate">{offer.title}</h5>
                        {offer.badgeText && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                            {offer.badgeText}
                          </span>
                        )}
                        {bd.discountPercent > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px]">
                            -{bd.discountPercent}%
                          </span>
                        )}
                        {offer.freeDelivery && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 font-black text-[10px]">
                            <Truck className="w-2.5 h-2.5" />
                            ফ্রি ডেলিভারি
                          </span>
                        )}
                        {bd.isExpired && (
                          <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-black text-[10px]">
                            মেয়াদ শেষ
                          </span>
                        )}
                      </div>
                      {bd.summaryText && (
                        <p className="text-[11px] text-gray-600 truncate">{bd.summaryText}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                        <span className="font-bold text-emerald-800">
                          আইটেম: {bd.itemCount} টি ({bd.totalUnits} পিস)
                        </span>
                        <span>
                          • প্যাক মূল্য: <strong className="text-gray-900">{currency}{bd.packPrice}</strong>
                        </span>
                        {bd.savedAmount > 0 && (
                          <span className="text-rose-600 font-bold">
                            • সাশ্রয় {currency}{bd.savedAmount}
                          </span>
                        )}
                        {offer.validUntil && !bd.isExpired && (
                          <span className="text-amber-800 font-semibold">• মেয়াদ: {offer.validUntil}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleOfferActive(offer)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer flex items-center gap-1.5 transition-colors ${
                        offer.active
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                          : 'bg-gray-200 hover:bg-gray-300 text-gray-700 border-gray-300'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{offer.active ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(offer)}
                      className="p-2 text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-xl cursor-pointer"
                      title="এডিট"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    {confirmDeleteId === offer.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteOffer(offer.id);
                              setConfirmDeleteId(null);
                              onNotify('✓ কম্বো প্যাকটি স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                            } catch (err: unknown) {
                              onNotify('ত্রুটি: ' + ((err as Error)?.message || 'মুছতে ব্যর্থ'), 'error');
                            }
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 text-white text-xs font-black rounded-lg cursor-pointer"
                        >
                          নিশ্চিত
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 bg-gray-200 text-gray-700 text-xs font-bold rounded-lg cursor-pointer"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(offer.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
