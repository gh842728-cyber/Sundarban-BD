import React, { useState, useMemo, useEffect } from 'react';
import {
  PlusCircle,
  Edit,
  Trash2,
  Upload,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  X,
  Briefcase,
  BookOpen,
  Cake,
  Phone,
  MessageCircle,
  Facebook,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ServiceItem } from '../../types';
import { uploadMediaImage } from '../../utils/mediaStorage';

interface ServicesManagementViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const STARTER_TEMPLATES = [
  {
    key: 'books',
    label: 'বই বিক্রি',
    icon: BookOpen,
    title: 'বই বিক্রি ও হোম ডেলিভারি',
    description:
      'ইসলামিক, গল্প, উপন্যাস ও শিক্ষামূলক বিভিন্ন বই পাওয়া যায়। পছন্দের বইয়ের তালিকা বা ছবি দেখতে নিচের বাটনে সরাসরি যোগাযোগ করুন।',
    priceNote: 'সাশ্রয়ী মূল্যে',
    whatsappMessage: 'আসসালামু আলাইকুম! আমি বই কেনার বিষয়ে জানতে চাই।',
  },
  {
    key: 'cake',
    label: 'কেক অর্ডার',
    icon: Cake,
    title: 'কাস্টম কেক ও বেকারি অর্ডার',
    description:
      'জন্মদিন, বিবাহবার্ষিকী ও যেকোনো অনুষ্ঠানের জন্য তাজা ও সুস্বাদু কাস্টম কেক অর্ডার নেওয়া হয়। নমুনা দেখে সরাসরি যোগাযোগ করুন।',
    priceNote: 'ডিজাইন অনুযায়ী মূল্য',
    whatsappMessage: 'আসসালামু আলাইকুম! আমি একটি কেক অর্ডার করতে চাই।',
  },
  {
    key: 'custom',
    label: 'নতুন সার্ভিস',
    icon: Briefcase,
    title: '',
    description: '',
    priceNote: '',
    whatsappMessage: '',
  },
];

export const ServicesManagementView: React.FC<ServicesManagementViewProps> = ({ onNotify }) => {
  const { services, settings, addService, updateService, deleteService, updateSettings } = useStore();

  const [sectionEnabled, setSectionEnabled] = useState(settings.servicesSection?.enabled !== false);
  const [layoutMode, setLayoutMode] = useState<'compact' | 'banner' | 'full'>(
    settings.servicesSection?.layoutMode || 'compact'
  );
  const [sectionTitle, setSectionTitle] = useState(
    settings.servicesSection?.sectionTitle || 'আমাদের বিশেষ সার্ভিসসমূহ'
  );
  const [sectionSubtitle, setSectionSubtitle] = useState(
    settings.servicesSection?.sectionSubtitle ||
      'প্রয়োজনীয় সার্ভিস সম্পর্কে জানতে বা অর্ডার করতে সরাসরি হোয়াটসঅ্যাপ, কল অথবা ফেসবুকে যোগাযোগ করুন।'
  );
  const [savingSection, setSavingSection] = useState(false);

  useEffect(() => {
    setSectionEnabled(settings.servicesSection?.enabled !== false);
    setLayoutMode(settings.servicesSection?.layoutMode || 'compact');
    if (settings.servicesSection?.sectionTitle !== undefined) {
      setSectionTitle(settings.servicesSection.sectionTitle);
    }
    if (settings.servicesSection?.sectionSubtitle !== undefined) {
      setSectionSubtitle(settings.servicesSection.sectionSubtitle);
    }
  }, [
    settings.servicesSection?.enabled,
    settings.servicesSection?.layoutMode,
    settings.servicesSection?.sectionTitle,
    settings.servicesSection?.sectionSubtitle,
  ]);

  // Service Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceNote, setPriceNote] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('1');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedServices = useMemo(
    () => [...(services || [])].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [services]
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setPriceNote('');
    setImages([]);
    setImageUrlDraft('');
    setWhatsappNumber('');
    setWhatsappMessage('');
    setPhoneNumber('');
    setFacebookUrl('');
    setActive(true);
    setSortOrder(String(sortedServices.length + 1));
  };

  const openWithTemplate = (tplKey: string) => {
    resetForm();
    const tpl = STARTER_TEMPLATES.find((t) => t.key === tplKey);
    if (tpl) {
      setTitle(tpl.title);
      setDescription(tpl.description);
      setPriceNote(tpl.priceNote);
      setWhatsappMessage(tpl.whatsappMessage);
    }
    setShowForm(true);
  };

  const openEdit = (svc: ServiceItem) => {
    setEditingId(svc.id);
    setTitle(svc.title || '');
    setDescription(svc.description || '');
    setPriceNote(svc.priceNote || '');
    setImages(Array.isArray(svc.images) ? [...svc.images] : []);
    setImageUrlDraft('');
    setWhatsappNumber(svc.whatsappNumber || '');
    setWhatsappMessage(svc.whatsappMessage || '');
    setPhoneNumber(svc.phoneNumber || '');
    setFacebookUrl(svc.facebookUrl || '');
    setActive(svc.active !== false);
    setSortOrder(String(svc.sortOrder ?? 1));
    setShowForm(true);
  };

  const handleSaveSectionMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSection(true);
      await updateSettings({
        servicesSection: {
          enabled: sectionEnabled,
          layoutMode,
          sectionTitle: sectionTitle.trim() || 'আমাদের বিশেষ সার্ভিসসমূহ',
          sectionSubtitle: sectionSubtitle.trim(),
        },
      });
      onNotify('সার্ভিস সেকশনের হেডিং ও স্ট্যাটাস সেভ হয়েছে!');
    } catch (err: any) {
      onNotify(err?.message || 'সেভ করা যায়নি', 'error');
    } finally {
      setSavingSection(false);
    }
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const room = Math.max(0, 6 - images.length);
    if (room === 0) {
      onNotify('প্রতি সার্ভিসে সর্বোচ্চ ৬ টি ছবি দেওয়া যাবে।', 'error');
      e.target.value = '';
      return;
    }
    try {
      setIsUploading(true);
      const uploaded: string[] = [];
      for (const file of files.slice(0, room)) {
        const url = await uploadMediaImage(file, 'offers');
        if (url) uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded].slice(0, 6));
      onNotify(`${uploaded.length} টি ছবি যুক্ত হয়েছে!`);
    } catch (err: any) {
      onNotify(err?.message || 'ছবি আপলোড ব্যর্থ হয়েছে।', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlDraft.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      onNotify('সঠিক http:// বা https:// ছবির লিংক দিন।', 'error');
      return;
    }
    if (images.length >= 6) {
      onNotify('সর্বোচ্চ ৬ টি ছবি দেওয়া যাবে।', 'error');
      return;
    }
    setImages((prev) => [...prev, url]);
    setImageUrlDraft('');
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('সার্ভিসের নাম লিখুন।', 'error');
      return;
    }
    try {
      setIsSaving(true);
      const payload: Partial<ServiceItem> = {
        title: title.trim(),
        description: description.trim(),
        priceNote: priceNote.trim(),
        images,
        whatsappNumber: whatsappNumber.trim(),
        whatsappMessage: whatsappMessage.trim(),
        phoneNumber: phoneNumber.trim(),
        facebookUrl: facebookUrl.trim(),
        active,
        sortOrder: Number(sortOrder) || 1,
      };
      if (editingId) {
        await updateService(editingId, payload);
        onNotify('সার্ভিস আপডেট হয়েছে — সাইটে সাথে সাথে লাইভ!');
      } else {
        await addService(payload);
        onNotify('নতুন সার্ভিস যুক্ত হয়েছে — সাইটে সাথে সাথে লাইভ!');
      }
      setShowForm(false);
      resetForm();
    } catch (err: any) {
      onNotify(err?.message || 'সার্ভিস সেভ করা যায়নি', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (svc: ServiceItem) => {
    try {
      await updateService(svc.id, { active: svc.active === false });
      onNotify(svc.active === false ? 'সার্ভিস চালু হয়েছে!' : 'সার্ভিস লুকানো হয়েছে!');
    } catch (err: any) {
      onNotify(err?.message || 'পরিবর্তন ব্যর্থ', 'error');
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= sortedServices.length) return;
    const a = sortedServices[index];
    const b = sortedServices[swapIdx];
    try {
      await updateService(a.id, { sortOrder: swapIdx + 1 });
      await updateService(b.id, { sortOrder: index + 1 });
      onNotify('ক্রম পরিবর্তন হয়েছে!');
    } catch (err: any) {
      onNotify(err?.message || 'ক্রম পরিবর্তন ব্যর্থ', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteService(id);
      setConfirmDeleteId(null);
      onNotify('সার্ভিস মুছে ফেলা হয়েছে!');
    } catch (err: any) {
      onNotify(err?.message || 'মুছে ফেলা যায়নি', 'error');
    }
  };

  return (
    <div className="space-y-5 text-xs sm:text-sm">
      {/* Header & Section Toggle */}
      <form
        onSubmit={handleSaveSectionMeta}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-black text-gray-900">ডাইনামিক সার্ভিস ও পোর্টফোলিও</h3>
            <p className="text-xs text-gray-500">
              কোডিং ছাড়াই যেকোনো সার্ভিস (যেমন: বই বিক্রি, কেক অর্ডার) যোগ করুন — সরাসরি WhatsApp, কল ও ফেসবুক বাটনসহ।
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={sectionEnabled}
            disabled={savingSection}
            onClick={async () => {
              const next = !sectionEnabled;
              setSectionEnabled(next);
              try {
                setSavingSection(true);
                await updateSettings({
                  servicesSection: {
                    enabled: next,
                    layoutMode,
                    sectionTitle: sectionTitle.trim() || 'আমাদের বিশেষ সার্ভিসসমূহ',
                    sectionSubtitle: sectionSubtitle.trim(),
                  },
                });
                onNotify(next ? 'সার্ভিস সেকশন ওয়েবসাইটে চালু হয়েছে!' : 'সার্ভিস সেকশন বন্ধ করা হয়েছে!');
              } catch (err: any) {
                setSectionEnabled(!next);
                onNotify(err?.message || 'আপডেট করা যায়নি', 'error');
              } finally {
                setSavingSection(false);
              }
            }}
            className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer disabled:opacity-50"
          >
            <span className="text-xs font-black text-gray-800">
              {sectionEnabled ? 'ওয়েবসাইটে চালু' : 'ওয়েবসাইটে বন্ধ'}
            </span>
            <span
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                sectionEnabled ? 'bg-emerald-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  sectionEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Layout Size Selector (Compact vs Full) */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-gray-200 rounded-xl p-3">
          <div>
            <p className="text-xs font-black text-gray-800">সার্ভিস কার্ডের সাইজ</p>
            <p className="text-[11px] text-gray-500">ছোট রাখলে মোবাইলে খুব সুন্দর সাজানো দেখাবে।</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['compact', 'banner', 'full'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                disabled={savingSection}
                onClick={async () => {
                  setLayoutMode(mode);
                  try {
                    setSavingSection(true);
                    await updateSettings({
                      servicesSection: {
                        enabled: sectionEnabled,
                        layoutMode: mode,
                        sectionTitle: sectionTitle.trim() || 'আমাদের বিশেষ সার্ভিসসমূহ',
                        sectionSubtitle: sectionSubtitle.trim(),
                      },
                    });
                    onNotify(
                      mode === 'compact'
                        ? 'ছোট কার্ড (Compact) চালু হয়েছে!'
                        : mode === 'banner'
                        ? 'ব্যানার স্টাইল (Banner) চালু হয়েছে!'
                        : 'বড় কার্ড (Full) চালু হয়েছে!'
                    );
                  } catch (err: any) {
                    onNotify(err?.message || 'পরিবর্তন ব্যর্থ', 'error');
                  } finally {
                    setSavingSection(false);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  layoutMode === mode
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                }`}
              >
                {mode === 'compact'
                  ? 'ছোট কার্ড'
                  : mode === 'banner'
                  ? 'ব্যানার স্টাইল'
                  : 'বড় কার্ড'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700">সেকশনের শিরোনাম</label>
            <input
              type="text"
              value={sectionTitle}
              onChange={(e) => setSectionTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700">সংক্ষিপ্ত পরিচিতি</label>
            <input
              type="text"
              value={sectionSubtitle}
              onChange={(e) => setSectionSubtitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSection}
          className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
        >
          {savingSection ? 'সেভ হচ্ছে...' : 'হেডিং সেভ করুন'}
        </button>
      </form>

      {/* Starter Buttons (No Logo Design!) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-black text-gray-900">নতুন সার্ভিস যোগ করুন</h4>
          <span className="text-xs text-gray-500 tabular-nums">মোট {sortedServices.length} টি</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {STARTER_TEMPLATES.map((tpl) => {
            const Icon = tpl.icon;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => openWithTemplate(tpl.key)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold cursor-pointer transition-colors"
              >
                <Icon className="w-4 h-4 text-emerald-700" />
                <span>+ {tpl.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveService}
          className="bg-white rounded-2xl border border-emerald-300 p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h4 className="font-black text-base text-gray-900">
              {editingId ? 'সার্ভিস সম্পাদনা' : 'নতুন সার্ভিসের তথ্য'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700">সার্ভিসের নাম *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: বই বিক্রি / কেক অর্ডার"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700">মূল্য নোট (ঐচ্ছিক)</label>
              <input
                type="text"
                value={priceNote}
                onChange={(e) => setPriceNote(e.target.value)}
                placeholder="যেমন: ৳৩০০ থেকে শুরু / আলোচনা সাপেক্ষে"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700">সার্ভিসের বিবরণ</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="এই সার্ভিস সম্পর্কে বিস্তারিত লিখুন..."
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Gallery Images */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-gray-700">
                নমুনা ছবি গ্যালারি ({images.length}/6)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-950 text-xs font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isUploading}
                  onChange={handleUploadImages}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlDraft}
                onChange={(e) => setImageUrlDraft(e.target.value)}
                placeholder="অথবা ছবির লিংক পেস্ট করুন (https://...)"
                className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                যোগ করুন
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {images.map((url, idx) => (
                  <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                    <img
                      src={url}
                      alt={`নমুনা ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white shadow cursor-pointer"
                      aria-label="ছবি মুছুন"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Direct Contact Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                <span>WhatsApp নম্বর</span>
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder={`খালি রাখলে ${settings.whatsappNumber || 'স্টোর নম্বর'}`}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-amber-600" />
                <span>কল নম্বর</span>
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={`খালি রাখলে ${settings.officialPhone || 'হটলাইন'}`}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Facebook className="w-3.5 h-3.5 text-blue-600" />
                <span>Facebook পেজ লিংক</span>
              </label>
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="খালি রাখলে মূল ফেসবুক পেজ"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700">WhatsApp মেসেজ টেমপ্লেট (ঐচ্ছিক)</label>
            <input
              type="text"
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              placeholder="যেমন: আসসালামু আলাইকুম! আমি এই সার্ভিস সম্পর্কে জানতে চাই।"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>ওয়েবসাইটে দেখাবে</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSaving || isUploading}
                className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {isSaving ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'সার্ভিস যোগ করুন'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Existing Services List */}
      {sortedServices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center space-y-2">
          <PlusCircle className="w-7 h-7 text-gray-400 mx-auto" />
          <p className="font-bold text-gray-800">এখনো কোনো সার্ভিস যোগ করা হয়নি</p>
          <p className="text-xs text-gray-500">
            ওপরের বাটন থেকে যখন খুশি বই বিক্রি, কেক অর্ডার বা অন্য যেকোনো সার্ভিস যোগ করতে পারবেন।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedServices.map((svc, idx) => (
            <div
              key={svc.id}
              className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                {svc.images?.[0] ? (
                  <img
                    src={svc.images[0]}
                    alt={svc.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-gray-400 shrink-0">
                    <Briefcase className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <h4 className="font-black text-gray-900 truncate">{svc.title}</h4>
                  <p className="text-xs text-gray-500">
                    {svc.active !== false ? 'চালু' : 'লুকানো'} · {(svc.images || []).length} টি ছবি
                    {svc.priceNote ? ` · ${svc.priceNote}` : ''}
                  </p>
                  {svc.description && (
                    <p className="text-xs text-gray-600 line-clamp-2">{svc.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                  title="উপরে নিন"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMove(idx, 1)}
                  disabled={idx === sortedServices.length - 1}
                  className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                  title="নিচে নিন"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={svc.active !== false}
                  onClick={() => void handleToggleActive(svc)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer mr-1 ${
                    svc.active !== false ? 'bg-emerald-600' : 'bg-gray-300'
                  }`}
                  title={svc.active !== false ? 'চালু আছে — বন্ধ করুন' : 'বন্ধ আছে — চালু করুন'}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      svc.active !== false ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(svc)}
                  className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 cursor-pointer"
                  title="সম্পাদনা"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(svc.id)}
                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xs w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-black text-gray-900">সার্ভিসটি মুছে ফেলবেন?</h4>
            <p className="text-xs text-gray-600">মুছে ফেললে ওয়েবসাইট থেকে সাথে সাথে সরে যাবে।</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-2 rounded-xl border border-gray-300 text-xs font-bold cursor-pointer"
              >
                না
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(confirmDeleteId)}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, মুছুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
