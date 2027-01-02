import React, { useState, useMemo } from 'react';
import {
  Image as ImageIcon,
  Upload,
  PlusCircle,
  Edit,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  X,
  Eye,
  EyeOff,
  Tag,
  Sparkles,
  Package,
  Briefcase,
  Layers,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { OfferBanner } from '../../types';
import { uploadMediaImage } from '../../utils/mediaStorage';

interface BannerManagementViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const BannerManagementView: React.FC<BannerManagementViewProps> = ({ onNotify }) => {
  const {
    offerBanners,
    offers,
    products,
    services,
    categories,
    settings,
    addOfferBanner,
    updateOfferBanner,
    deleteOfferBanner,
    updateSettings,
  } = useStore();

  type LinkType = 'offer' | 'product' | 'service' | 'category';
  const DEFAULT_CTA_BY_TYPE: Record<LinkType, string> = {
    offer: 'কম্বো দেখুন',
    product: 'পণ্যটি দেখুন',
    service: 'সার্ভিস দেখুন',
    category: 'ক্যাটাগরি দেখুন',
  };
  const ALL_DEFAULT_CTAS = new Set(['অফার দেখুন', ...Object.values(DEFAULT_CTA_BY_TYPE)]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [ctaText, setCtaText] = useState('কম্বো দেখুন');
  const [imageUrl, setImageUrl] = useState('');
  const [linkType, setLinkType] = useState<LinkType>('offer');
  const [linkedOfferId, setLinkedOfferId] = useState('');
  const [linkedProductId, setLinkedProductId] = useState('');
  const [linkedServiceId, setLinkedServiceId] = useState('__all__');
  const [targetCategory, setTargetCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [autoSlideSec, setAutoSlideSec] = useState('5');
  const [active, setActive] = useState(true);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedBanners = useMemo(
    () =>
      [...(offerBanners || [])].sort(
        (a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)
      ),
    [offerBanners]
  );

  // Build reusable photo gallery from existing offers, products & services
  const galleryPhotos = useMemo(() => {
    const items: { label: string; url: string; source: 'অফার' | 'পণ্য' | 'সার্ভিস' }[] = [];
    const seen = new Set<string>();
    for (const o of offers || []) {
      if (o.imageUrl && !seen.has(o.imageUrl)) {
        seen.add(o.imageUrl);
        items.push({ label: o.title, url: o.imageUrl, source: 'অফার' });
      }
    }
    for (const p of products || []) {
      const img = p.images?.[0];
      if (img && !seen.has(img)) {
        seen.add(img);
        items.push({ label: p.nameBn, url: img, source: 'পণ্য' });
      }
    }
    for (const s of services || []) {
      const img = s.images?.[0];
      if (img && !seen.has(img)) {
        seen.add(img);
        items.push({ label: s.title, url: img, source: 'সার্ভিস' });
      }
    }
    return items.slice(0, 48);
  }, [products, offers, services]);

  const handleSelectLinkType = (nextType: LinkType) => {
    setLinkType(nextType);
    if (!ctaText.trim() || ALL_DEFAULT_CTAS.has(ctaText.trim())) {
      setCtaText(DEFAULT_CTA_BY_TYPE[nextType]);
    }
    if (nextType === 'service' && !linkedServiceId) {
      setLinkedServiceId('__all__');
    }
  };

  const handleAutoFillFromTarget = () => {
    if (linkType === 'offer' && linkedOfferId) {
      const offer = (offers || []).find((o) => o.id === linkedOfferId);
      if (offer) {
        setTitle(offer.title || '');
        if (offer.description) setSubtitle(offer.description.slice(0, 120));
        if (offer.imageUrl) setImageUrl(offer.imageUrl);
        onNotify('✓ কম্বো/অফারের ছবি ও শিরোনাম বসানো হয়েছে!');
      }
    } else if (linkType === 'product' && linkedProductId) {
      const prod = (products || []).find((p) => p.id === linkedProductId);
      if (prod) {
        setTitle(prod.nameBn || '');
        const priceLabel = prod.customPriceLabel?.trim()
          ? prod.customPriceLabel.trim()
          : `মাত্র ৳${prod.salePrice || prod.regularPrice}`;
        setSubtitle(`${priceLabel} — এখনই অর্ডার করুন!`);
        if (prod.images?.[0]) setImageUrl(prod.images[0]);
        onNotify('✓ পণ্যের ছবি, দাম ও নাম বসানো হয়েছে!');
      }
    } else if (linkType === 'service' && linkedServiceId && linkedServiceId !== '__all__') {
      const svc = (services || []).find((s) => s.id === linkedServiceId);
      if (svc) {
        setTitle(svc.title || '');
        setSubtitle((svc.priceNote || svc.description || '').slice(0, 120));
        if (svc.images?.[0]) setImageUrl(svc.images[0]);
        onNotify('✓ সার্ভিসের ছবি ও শিরোনাম বসানো হয়েছে!');
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('');
    setCtaText('কম্বো দেখুন');
    setImageUrl('');
    setLinkType('offer');
    setLinkedOfferId('');
    setLinkedProductId('');
    setLinkedServiceId('__all__');
    setTargetCategory('');
    setSortOrder(String(sortedBanners.length + 1));
    setAutoSlideSec('5');
    setActive(true);
    setShowGalleryPicker(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const handleOpenEdit = (banner: OfferBanner) => {
    setEditingId(banner.id);
    setTitle(banner.title || '');
    setSubtitle(banner.subtitle || '');
    setBadgeText(banner.badgeText || '');
    setCtaText(banner.ctaText || 'অফার দেখুন');
    setImageUrl(banner.imageUrl || '');

    if (banner.linkedServiceId) {
      setLinkType('service');
      setLinkedServiceId(banner.linkedServiceId);
      setLinkedOfferId('');
      setLinkedProductId('');
      setTargetCategory('');
    } else if (banner.linkedOfferId) {
      setLinkType('offer');
      setLinkedOfferId(banner.linkedOfferId);
      setLinkedProductId('');
      setLinkedServiceId('__all__');
      setTargetCategory('');
    } else if (banner.productIds?.length) {
      setLinkType('product');
      setLinkedProductId(banner.productIds[0] || '');
      setLinkedOfferId('');
      setLinkedServiceId('__all__');
      setTargetCategory('');
    } else if (banner.targetCategory) {
      setLinkType('category');
      setTargetCategory(banner.targetCategory);
      setLinkedOfferId('');
      setLinkedProductId('');
      setLinkedServiceId('__all__');
    } else {
      setLinkType('offer');
      setLinkedOfferId('');
      setLinkedProductId('');
      setLinkedServiceId('__all__');
      setTargetCategory('');
    }

    setSortOrder(String(banner.sortOrder ?? 1));
    setAutoSlideSec(String(banner.autoSlideSec ?? 5));
    setActive(banner.active !== false);
    setShowGalleryPicker(false);
    setShowForm(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadMediaImage(file, 'banners');
      setImageUrl(url);
      onNotify('✓ ব্যানারের ছবি সফলভাবে প্রস্তুত হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ছবি আপলোড ব্যর্থ'), 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) {
      onNotify('ত্রুটি: ব্যানারের জন্য একটি ছবি আপলোড করুন বা বাছাই করুন', 'error');
      return;
    }

    if (linkType === 'product' && !linkedProductId) {
      onNotify('ত্রুটি: ব্যানারে যুক্ত করার জন্য একটি নির্দিষ্ট পণ্য বাছাই করুন', 'error');
      return;
    }
    if (linkType === 'category' && !targetCategory) {
      onNotify('ত্রুটি: ব্যানারে যুক্ত করার জন্য একটি ক্যাটাগরি বাছাই করুন', 'error');
      return;
    }

    try {
      setIsSaving(true);
      const payload: Partial<OfferBanner> = {
        title: title.trim() || 'বিশেষ অফার',
        subtitle: subtitle.trim(),
        badgeText: badgeText.trim(),
        ctaText: ctaText.trim() || DEFAULT_CTA_BY_TYPE[linkType],
        imageUrl: imageUrl.trim(),
        linkedOfferId: linkType === 'offer' ? linkedOfferId : '',
        linkedServiceId: linkType === 'service' ? (linkedServiceId || '__all__') : '',
        productIds: linkType === 'product' && linkedProductId ? [linkedProductId] : [],
        targetCategory: linkType === 'category' ? targetCategory : '',
        sortOrder: Number(sortOrder) || 1,
        autoSlideSec: Math.max(2, Number(autoSlideSec) || 5),
        active,
      };

      if (editingId) {
        await updateOfferBanner(editingId, payload);
        onNotify('✓ ব্যানার আপডেট হয়েছে — কাস্টমারদের সাইটে সাথে সাথে লাইভ!');
      } else {
        await addOfferBanner(payload);
        onNotify('✓ নতুন ব্যানার যুক্ত হয়েছে — সাথে সাথে লাইভ!');
      }

      setShowForm(false);
      resetForm();
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ব্যানার সংরক্ষণ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedBanners.length) return;
    const current = sortedBanners[index];
    const swapWith = sortedBanners[targetIdx];
    const orderA = Number(current.sortOrder) || index + 1;
    const orderB = Number(swapWith.sortOrder) || targetIdx + 1;
    const newOrderForCurrent = orderA === orderB ? targetIdx + 1 : orderB;
    const newOrderForSwap = orderA === orderB ? index + 1 : orderA;

    try {
      await Promise.all([
        updateOfferBanner(current.id, { sortOrder: newOrderForCurrent }),
        updateOfferBanner(swapWith.id, { sortOrder: newOrderForSwap }),
      ]);
      onNotify('✓ ব্যানারের প্রদর্শনের ক্রম পরিবর্তন হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ক্রম পরিবর্তন ব্যর্থ'), 'error');
    }
  };

  const handleToggleBannerActive = async (banner: OfferBanner) => {
    try {
      await updateOfferBanner(banner.id, { active: !banner.active });
      onNotify(
        !banner.active
          ? `✓ "${banner.title || 'ব্যানার'}" চালু করা হয়েছে!`
          : `ব্যানারটি সাময়িকভাবে বন্ধ করা হয়েছে।`
      );
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'), 'error');
    }
  };

  const handleToggleGlobalSlider = async () => {
    try {
      const next = settings.offerBannerEnabled === false;
      await updateSettings({ offerBannerEnabled: next });
      onNotify(next ? '✓ হোমপেজ ব্যানার স্লাইডার চালু হয়েছে!' : 'হোমপেজ ব্যানার স্লাইডার বন্ধ করা হয়েছে।');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'সেটিংস সেভ ব্যর্থ'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Control Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-emerald-700" />
            <span>ব্যানার ম্যানেজমেন্ট (Banner Management)</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            ব্যানারে কম্বো/অফার, নির্দিষ্ট পণ্য, সার্ভিস বা ক্যাটাগরি যুক্ত করুন। কাস্টমার ক্লিক করলে সরাসরি সেই পাতা/পপআপে চলে যাবে।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleGlobalSlider}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
              settings.offerBannerEnabled !== false
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-gray-100 text-gray-600 border-gray-300'
            }`}
          >
            {settings.offerBannerEnabled !== false ? '● স্লাইডার চালু (ON)' : '○ স্লাইডার বন্ধ (OFF)'}
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>নতুন ব্যানার যোগ</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-emerald-200 shadow-sm space-y-4 text-xs sm:text-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <h4 className="font-black text-gray-900">
              {editingId ? 'ব্যানার সম্পাদনা করুন' : 'নতুন ব্যানার তৈরি করুন'}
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

          {/* Image Upload + URL + Existing Product/Offer Gallery Picker */}
          <div className="space-y-2">
            <label className="block font-bold text-gray-800 text-xs">
              ব্যানারের ছবি (নিজের ছবি আপলোড বা পণ্য/অফার থেকে বাছাই করুন) <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... অথবা নিচে আপলোড/বাছাই করুন"
                className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
              <label className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer text-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowGalleryPicker((p) => !p)}
                className="px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer text-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>কম্বো/পণ্য/সার্ভিসের ছবি ({galleryPhotos.length})</span>
              </button>
            </div>

            {showGalleryPicker && (
              <div className="bg-slate-50 border border-gray-200 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold text-gray-600">
                  কম্বো, পণ্য বা সার্ভিসের যেকোনো ছবিতে ক্লিক করলে ব্যানারে যুক্ত হবে:
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-52 overflow-y-auto">
                  {galleryPhotos.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setImageUrl(item.url);
                        setShowGalleryPicker(false);
                      }}
                      className={`group relative rounded-lg overflow-hidden border text-left cursor-pointer transition-all ${
                        imageUrl === item.url
                          ? 'border-emerald-600 ring-2 ring-emerald-500'
                          : 'border-gray-200 hover:border-emerald-400'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.label}
                        className="w-full aspect-square object-cover"
                      />
                      <span
                        className={`absolute top-1 left-1 px-1 py-0.5 rounded text-[8px] font-black text-white ${
                          item.source === 'অফার'
                            ? 'bg-rose-600'
                            : item.source === 'সার্ভিস'
                            ? 'bg-teal-600'
                            : 'bg-emerald-700'
                        }`}
                      >
                        {item.source}
                      </span>
                      <span className="block px-1 py-0.5 text-[9px] font-bold truncate bg-white text-gray-700">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {imageUrl && (
              <div className="relative rounded-xl overflow-hidden border border-emerald-200 max-h-44 bg-gray-100">
                <img src={imageUrl} alt="Banner preview" className="w-full h-40 object-cover" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">ব্যানারের শিরোনাম (Title)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: সুন্দরবনের খাঁটি মধুতে বিশাল ছাড়!"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">বাটন লেখা (CTA Text)</label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                placeholder="অফার দেখুন"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* 4-Way Target Selector */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            <label className="block font-extrabold text-gray-800 text-xs">
              ব্যানারে কী যুক্ত করবেন? (ক্লিক করলে যেখানে যাবে)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                { key: 'offer', label: 'কম্বো / অফার', icon: Tag, activeClass: 'bg-rose-600 text-white border-rose-700' },
                { key: 'product', label: 'নির্দিষ্ট পণ্য', icon: Package, activeClass: 'bg-emerald-700 text-white border-emerald-800' },
                { key: 'service', label: 'সার্ভিস', icon: Briefcase, activeClass: 'bg-teal-600 text-white border-teal-700' },
                { key: 'category', label: 'ক্যাটাগরি', icon: Layers, activeClass: 'bg-blue-600 text-white border-blue-700' },
              ] as const).map(({ key, label, icon: Icon, activeClass }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectLinkType(key)}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    linkType === key
                      ? activeClass
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {linkType === 'offer' && (
              <div className="space-y-1.5">
                <select
                  value={linkedOfferId}
                  onChange={(e) => setLinkedOfferId(e.target.value)}
                  className="w-full px-3 py-2 border border-rose-300 rounded-xl text-xs bg-white font-semibold"
                >
                  <option value="">সকল চালু থাকা কম্বো/অফার পেজ</option>
                  {(offers || []).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} {o.active ? '(চালু)' : '(বন্ধ)'}
                    </option>
                  ))}
                </select>
                {linkedOfferId && (
                  <button
                    type="button"
                    onClick={handleAutoFillFromTarget}
                    className="text-[11px] font-bold text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>এই কম্বো/অফারের ছবি ও নাম ব্যানারে অটো-বসান</span>
                  </button>
                )}
              </div>
            )}

            {linkType === 'product' && (
              <div className="space-y-1.5">
                <select
                  value={linkedProductId}
                  onChange={(e) => setLinkedProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-emerald-300 rounded-xl text-xs bg-white font-semibold"
                >
                  <option value="">— একটি পণ্য বাছাই করুন —</option>
                  {(products || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBn} — {p.customPriceLabel?.trim() || `৳${p.salePrice || p.regularPrice}`}
                    </option>
                  ))}
                </select>
                {linkedProductId && (
                  <button
                    type="button"
                    onClick={handleAutoFillFromTarget}
                    className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>এই পণ্যের ছবি, দাম ও নাম ব্যানারে অটো-বসান</span>
                  </button>
                )}
              </div>
            )}

            {linkType === 'service' && (
              <div className="space-y-1.5">
                <select
                  value={linkedServiceId}
                  onChange={(e) => setLinkedServiceId(e.target.value)}
                  className="w-full px-3 py-2 border border-teal-300 rounded-xl text-xs bg-white font-semibold"
                >
                  <option value="__all__">সব সার্ভিসসমূহ সেকশন</option>
                  {(services || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} {s.active ? '(চালু)' : '(বন্ধ)'}
                    </option>
                  ))}
                </select>
                {linkedServiceId && linkedServiceId !== '__all__' && (
                  <button
                    type="button"
                    onClick={handleAutoFillFromTarget}
                    className="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>এই সার্ভিসের ছবি ও শিরোনাম ব্যানারে অটো-বসান</span>
                  </button>
                )}
              </div>
            )}

            {linkType === 'category' && (
              <select
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value)}
                className="w-full px-3 py-2 border border-blue-300 rounded-xl text-xs bg-white font-semibold"
              >
                <option value="">— একটি ক্যাটাগরি বাছাই করুন —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.nameBn}>
                    {c.nameBn}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">
                ব্যানার ব্যাজ লেখা (ঐচ্ছিক, যেমন: কম্বো প্যাক / হট ডিল)
              </label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="ফাঁকা রাখলে নিজে থেকেই দেখাবে"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">সংক্ষিপ্ত বিবরণ (Subtitle)</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="ক্লিক করে বিস্তারিত দেখে নিন..."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">প্রদর্শনের ক্রম (Order)</label>
              <input
                type="number"
                min="1"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">অটো স্লাইড সময় (সেকেন্ড)</label>
              <input
                type="number"
                min="2"
                max="30"
                value={autoSlideSec}
                onChange={(e) => setAutoSlideSec(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold"
              />
            </div>
            <label className="col-span-2 sm:col-span-1 flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer text-xs font-bold text-emerald-950">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>ব্যানার চালু রাখুন (ON)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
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
              disabled={isSaving || isUploading}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : editingId ? 'ব্যানার আপডেট করুন' : 'ব্যানার সেভ করুন'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Banners List */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-3">
        <h4 className="font-black text-sm text-gray-900">
          সক্রিয় ও সংরক্ষিত ব্যানার ({sortedBanners.length} টি)
        </h4>

        {sortedBanners.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs space-y-2 border-2 border-dashed border-gray-200 rounded-xl">
            <ImageIcon className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">এখনো কোনো ব্যানার যোগ করা হয়নি</p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              প্রথম ব্যানার যোগ করুন
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedBanners.map((banner, idx) => {
              const linkedOffer = banner.linkedOfferId
                ? (offers || []).find((o) => o.id === banner.linkedOfferId)
                : undefined;
              const linkedProduct = banner.productIds?.[0]
                ? (products || []).find((p) => p.id === banner.productIds?.[0])
                : undefined;
              const linkedService =
                banner.linkedServiceId && banner.linkedServiceId !== '__all__'
                  ? (services || []).find((s) => s.id === banner.linkedServiceId)
                  : undefined;

              return (
                <div
                  key={banner.id}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    banner.active ? 'bg-white border-emerald-200' : 'bg-gray-50 border-gray-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-24 h-14 rounded-lg overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5 text-xs">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-black text-[10px]">
                          #{idx + 1}
                        </span>
                        <h5 className="font-black text-gray-900 truncate">{banner.title || 'ব্যানার'}</h5>
                      </div>
                      {banner.subtitle && (
                        <p className="text-[11px] text-gray-500 truncate">{banner.subtitle}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-gray-600">
                        <span>স্লাইড: {banner.autoSlideSec || 5}s</span>
                        {banner.linkedServiceId && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                            <Briefcase className="w-2.5 h-2.5" />
                            {linkedService ? linkedService.title : 'সব সার্ভিসসমূহ'}
                          </span>
                        )}
                        {!banner.linkedServiceId && linkedOffer && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                            <Tag className="w-2.5 h-2.5" />
                            {linkedOffer.title}
                          </span>
                        )}
                        {!banner.linkedServiceId && !linkedOffer && linkedProduct && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                            <Package className="w-2.5 h-2.5" />
                            {linkedProduct.nameBn}
                          </span>
                        )}
                        {!banner.linkedServiceId && !linkedOffer && !linkedProduct && banner.targetCategory && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                            <Layers className="w-2.5 h-2.5" />
                            {banner.targetCategory}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                      title="উপরে তুলুন"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedBanners.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                      title="নিচে নামান"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleBannerActive(banner)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer flex items-center gap-1 ${
                        banner.active
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-gray-200 text-gray-700 border-gray-300'
                      }`}
                    >
                      {banner.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{banner.active ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(banner)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
                      title="এডিট"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === banner.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteOfferBanner(banner.id);
                              setConfirmDeleteId(null);
                              onNotify('✓ ব্যানারটি স্থায়ীভাবে মুছে ফেলা হয়েছে!');
                            } catch (err: unknown) {
                              onNotify('ত্রুটি: ' + ((err as Error)?.message || 'মুছতে ব্যর্থ'), 'error');
                            }
                          }}
                          className="px-2 py-1 bg-rose-600 text-white text-[10px] font-black rounded-lg cursor-pointer"
                        >
                          নিশ্চিত
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 bg-gray-200 text-gray-700 text-[10px] font-bold rounded-lg cursor-pointer"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(banner.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
