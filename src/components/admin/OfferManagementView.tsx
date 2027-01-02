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
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Offer } from '../../types';
import { uploadMediaImage } from '../../utils/mediaStorage';

interface OfferManagementViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const OfferManagementView: React.FC<OfferManagementViewProps> = ({ onNotify }) => {
  const { offers, products, settings, addOffer, updateOffer, deleteOffer } = useStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('বিশেষ অফার');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);

  const [prodSearch, setProdSearch] = useState('');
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

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('বিশেষ অফার');
    setDescription('');
    setImageUrl('');
    setOfferPrice('');
    setRegularPrice('');
    setDiscountPercent('');
    setSelectedProductIds([]);
    setSortOrder(String(sortedOffers.length + 1));
    setActive(true);
    setProdSearch('');
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const handleOpenEdit = (offer: Offer) => {
    setEditingId(offer.id);
    setTitle(offer.title || '');
    setSubtitle(offer.subtitle || '');
    setBadgeText(offer.badgeText || 'বিশেষ অফার');
    setDescription(offer.description || '');
    setImageUrl(offer.imageUrl || '');
    setOfferPrice(offer.offerPrice !== undefined ? String(offer.offerPrice) : '');
    setRegularPrice(offer.regularPrice !== undefined ? String(offer.regularPrice) : '');
    setDiscountPercent(offer.discountPercent !== undefined ? String(offer.discountPercent) : '');
    setSelectedProductIds(Array.isArray(offer.productIds) ? offer.productIds : []);
    setSortOrder(String(offer.sortOrder ?? 1));
    setActive(offer.active !== false);
    setShowForm(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadMediaImage(file, 'offers');
      setImageUrl(url);
      onNotify('✓ অফারের ছবি প্রস্তুত হয়েছে!');
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ছবি আপলোড ব্যর্থ'), 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const toggleProductPick = (prodId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(prodId) ? prev.filter((id) => id !== prodId) : [...prev, prodId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('ত্রুটি: অফারের নাম লিখুন', 'error');
      return;
    }

    const op = offerPrice.trim() ? Number(offerPrice) : undefined;
    const rp = regularPrice.trim() ? Number(regularPrice) : undefined;
    let dp = discountPercent.trim() ? Number(discountPercent) : undefined;
    if (dp === undefined && rp && op && rp > op) {
      dp = Math.round(((rp - op) / rp) * 100);
    }

    try {
      setIsSaving(true);
      const payload: Partial<Offer> = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        badgeText: badgeText.trim() || 'বিশেষ অফার',
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        ...(op !== undefined && !isNaN(op) ? { offerPrice: op } : {}),
        ...(rp !== undefined && !isNaN(rp) ? { regularPrice: rp } : {}),
        ...(dp !== undefined && !isNaN(dp) ? { discountPercent: dp } : {}),
        productIds: selectedProductIds,
        active,
        sortOrder: Number(sortOrder) || 1,
      };

      if (editingId) {
        await updateOffer(editingId, payload);
        onNotify('✓ অফার আপডেট হয়েছে — কাস্টমার সাইটে সাথে সাথে কার্যকর!');
      } else {
        await addOffer(payload);
        onNotify('✓ নতুন অফার তৈরি হয়েছে — সাথে সাথে লাইভ!');
      }

      setShowForm(false);
      resetForm();
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'অফার সেভ করা যায়নি'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleOfferActive = async (offer: Offer) => {
    try {
      await updateOffer(offer.id, { active: !offer.active });
      onNotify(
        !offer.active
          ? `✓ "${offer.title}" অফার চালু করা হয়েছে — কাস্টমার এখন দেখতে পাবে!`
          : `"${offer.title}" অফারটি বন্ধ করা হয়েছে — কাস্টমার দেখতে পাবে না।`
      );
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-rose-600" />
            <span>কম্বো বাজার ও অফার ম্যানেজমেন্ট (Combo & Offers)</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            এখানে চালু (ON) করা প্রতিটি কম্বো প্যাক ও অফার সরাসরি হোমপেজের <strong>&ldquo;কম্বো বাজার প্যাক&rdquo;</strong> অংশে সুন্দরভাবে দেখাবে।
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>নতুন অফার তৈরি করুন</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-rose-200 shadow-sm space-y-4 text-xs sm:text-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <h4 className="font-black text-gray-900">
              {editingId ? 'অফার সম্পাদনা করুন' : 'নতুন অফার যুক্ত করুন'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">
                অফারের নাম (Title) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: সপ্তাহান্তের বিশেষ মেগা অফার"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1 text-xs">ব্যাজ লেখা (Badge)</label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="যেমন: সীমিত সময়ের অফার"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1 text-xs">সাবটাইটেল (Subtitle)</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="যেমন: বাছাইকৃত তাজা পণ্যে সর্বোচ্চ ছাড়"
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1 text-xs">অফারের বিস্তারিত বিবরণ</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="অফারের শর্তাবলি বা বিস্তারিত লিখুন..."
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">অফার মূল্য (৳)</label>
              <input
                type="number"
                min="0"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="৪৯৯"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-emerald-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">আগের মূল্য (৳)</label>
              <input
                type="number"
                min="0"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="৬৫০"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1 text-xs">ছাড় (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="১৫"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-rose-700"
              />
            </div>
          </div>

          {/* Offer Photo */}
          <div className="space-y-2">
            <label className="block font-bold text-gray-700 text-xs">অফারের ছবি (URL বা আপলোড)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... অথবা আপলোড করুন"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs"
              />
              <label className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer text-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'আপলোড...' : 'ছবি আপলোড'}</span>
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
                alt="Offer preview"
                className="w-36 h-24 rounded-xl object-cover border border-rose-200"
              />
            )}
          </div>

          {/* Multi-Product Selector */}
          <div className="bg-slate-50 border border-gray-200 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-xs text-gray-900 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-700" />
                <span>অফারের সাথে পণ্য যুক্ত করুন ({selectedProductIds.length} টি নির্বাচিত)</span>
              </span>
              <div className="relative">
                <input
                  type="text"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="পণ্য খুঁজুন..."
                  className="pl-7 pr-2.5 py-1 text-xs border border-gray-300 rounded-lg bg-white"
                />
                <Search className="w-3 h-3 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredProducts.map((p) => {
                const checked = selectedProductIds.includes(p.id);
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
                      onChange={() => toggleProductPick(p.id)}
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
                        {settings.currencySymbol}{p.salePrice} / {p.unit}
                      </p>
                    </div>
                  </label>
                );
              })}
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
                <span>অফার চালু রাখুন (ON)</span>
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
                disabled={isSaving || isUploading}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{isSaving ? 'সেভ হচ্ছে...' : editingId ? 'অফার আপডেট করুন' : 'অফার সেভ করুন'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Existing Offers List */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-black text-sm text-gray-900">
            সকল অফার ({sortedOffers.length} টি) — চালু: {sortedOffers.filter((o) => o.active).length} টি
          </h4>
        </div>

        {sortedOffers.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs space-y-2 border-2 border-dashed border-gray-200 rounded-xl">
            <Tag className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">এখনো কোনো বিশেষ অফার তৈরি করা হয়নি</p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              প্রথম অফার তৈরি করুন
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedOffers.map((offer) => (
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
                      <Tag className="w-6 h-6" />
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
                      {offer.discountPercent ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px]">
                          -{offer.discountPercent}%
                        </span>
                      ) : null}
                    </div>
                    {offer.subtitle && (
                      <p className="text-[11px] text-gray-600 truncate">{offer.subtitle}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                      <span className="font-bold text-emerald-800">
                        যুক্ত পণ্য: {offer.productIds?.length || 0} টি
                      </span>
                      {offer.offerPrice !== undefined && (
                        <span>
                          • অফার মূল্য: <strong>{settings.currencySymbol}{offer.offerPrice}</strong>
                        </span>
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
                    <span>{offer.active ? 'ON (চালু)' : 'OFF (বন্ধ)'}</span>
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
                            onNotify('✓ অফারটি স্থায়ীভাবে মুছে ফেলা হয়েছে!');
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
