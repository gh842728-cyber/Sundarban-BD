import React, { useState, useRef, useEffect } from 'react';
import {
  FileDown,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Link2,
  FileText,
  Image as ImageIcon,
  Smartphone,
  Monitor,
  Download,
  Copy,
  ExternalLink,
  HelpCircle,
  Check,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { uploadShortcutFileToStorage } from '../../utils/mediaStorage';

interface ShortcutDownloadViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ShortcutDownloadView: React.FC<ShortcutDownloadViewProps> = ({ onNotify }) => {
  const { settings, refreshData } = useStore();
  const shortcut = settings.shortcutDownload;
  const pcCfg = settings.pcDownload;

  const [activeTab, setActiveTab] = useState<'android' | 'computer'>('android');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Android / General state
  const [enabled, setEnabled] = useState(Boolean(shortcut?.enabled));
  const [buttonLabel, setButtonLabel] = useState(shortcut?.buttonLabel || 'ডাউনলোড করুন');
  const [externalUrl, setExternalUrl] = useState(
    shortcut?.storageType === 'url' ? shortcut.downloadUrl || '' : ''
  );
  const [externalFileName, setExternalFileName] = useState(
    shortcut?.storageType === 'url' ? shortcut.fileName || '' : ''
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Computer (PC / Mac) state
  const [pcEnabled, setPcEnabled] = useState(Boolean(pcCfg?.enabled));
  const [pcButtonLabel, setPcButtonLabel] = useState(pcCfg?.buttonLabel || 'PC অ্যাপ ডাউনলোড');
  const [pcExternalUrl, setPcExternalUrl] = useState(
    pcCfg?.storageType === 'url' ? pcCfg.downloadUrl || '' : ''
  );
  const [pcExternalFileName, setPcExternalFileName] = useState(
    pcCfg?.storageType === 'url' ? pcCfg.fileName || '' : ''
  );
  const [pcIsUploading, setPcIsUploading] = useState(false);
  const [pcIsSavingMeta, setPcIsSavingMeta] = useState(false);
  const [pcConfirmRemove, setPcConfirmRemove] = useState(false);
  const [pcIsDeleting, setPcIsDeleting] = useState(false);
  const pcFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEnabled(Boolean(settings.shortcutDownload?.enabled));
    setButtonLabel(settings.shortcutDownload?.buttonLabel || 'ডাউনলোড করুন');
    if (settings.shortcutDownload?.storageType === 'url') {
      setExternalUrl(settings.shortcutDownload.downloadUrl || '');
      setExternalFileName(settings.shortcutDownload.fileName || '');
    }
  }, [settings.shortcutDownload]);

  useEffect(() => {
    setPcEnabled(Boolean(settings.pcDownload?.enabled));
    setPcButtonLabel(settings.pcDownload?.buttonLabel || 'PC অ্যাপ ডাউনলোড');
    if (settings.pcDownload?.storageType === 'url') {
      setPcExternalUrl(settings.pcDownload.downloadUrl || '');
      setPcExternalFileName(settings.pcDownload.fileName || '');
    }
  }, [settings.pcDownload]);

  const getToken = () => localStorage.getItem('sundarban_admin_token') || '';
  const liveSiteUrl =
    (settings.customDomainUrl || '').trim().startsWith('http') &&
    !(settings.customDomainUrl || '').includes('tinyurl')
      ? settings.customDomainUrl!.trim()
      : 'https://sundarban-bd.onrender.com';

  const handleCopySiteUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveSiteUrl);
      setCopiedUrl(true);
      onNotify(`✓ লিংক কপি হয়েছে: ${liveSiteUrl}`);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify(`লিংক: ${liveSiteUrl}`);
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'));
      reader.readAsDataURL(file);
    });

  // ---- Android Handlers ----
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      onNotify('ত্রুটি: সর্বোচ্চ ১৫ মেগাবাইট (15MB) পর্যন্ত ফাইল আপলোড করা যাবে।', 'error');
      e.target.value = '';
      return;
    }

    const token = getToken();
    if (!token) {
      onNotify('ত্রুটি: অনুগ্রহ করে আবার অ্যাডমিন লগইন করুন।', 'error');
      return;
    }

    try {
      setIsUploading(true);
      const [dataUrl, storageUrl] = await Promise.all([
        readFileAsDataUrl(file),
        file.size <= 5 * 1024 * 1024 ? uploadShortcutFileToStorage(file) : Promise.resolve(null),
      ]);

      const res = await fetch('/api/admin/shortcut-download/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          dataBase64: dataUrl,
          buttonLabel: buttonLabel.trim() || 'ডাউনলোড করুন',
          enabled: true,
          ...(storageUrl ? { externalStorageUrl: storageUrl } : {}),
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
      }

      setEnabled(true);
      await refreshData();
      if (payload?.warning) {
        onNotify(`⚠️ ${payload.warning}`, 'error');
      } else {
        onNotify(`✓ "${payload.shortcutDownload?.fileName || file.name}" সফলভাবে আপলোড ও স্থায়ীভাবে সেভ হয়েছে!`);
      }
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ফাইল আপলোড করা যায়নি'), 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleEnabled = async (nextVal: boolean) => {
    const token = getToken();
    if (!token) return;
    setEnabled(nextVal);
    try {
      setIsSavingMeta(true);
      const res = await fetch('/api/admin/shortcut-download', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enabled: nextVal,
          buttonLabel: buttonLabel.trim() || 'ডাউনলোড করুন',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে');
      await refreshData();
      onNotify(
        nextVal
          ? '✓ Android APK বাটন ওয়েবসাইটে চালু হয়েছে!'
          : '✓ Android APK বাটন সাময়িকভাবে বন্ধ করা হয়েছে।'
      );
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ হয়েছে'), 'error');
    } finally {
      setIsSavingMeta(false);
    }
  };

  const handleSaveLabelAndUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    try {
      setIsSavingMeta(true);
      const res = await fetch('/api/admin/shortcut-download', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enabled,
          buttonLabel: buttonLabel.trim() || 'ডাউনলোড করুন',
          ...(externalUrl.trim() ? { externalUrl: externalUrl.trim(), fileName: externalFileName.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'সেটিংস সেভ ব্যর্থ হয়েছে');
      await refreshData();
      onNotify('✓ ডাউনলোড বাটন ও লিংক সফলভাবে লাইভে সেভ হয়েছে!');
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'সেভ করা যায়নি'), 'error');
    } finally {
      setIsSavingMeta(false);
    }
  };

  const handleDeleteFile = async () => {
    const token = getToken();
    if (!token) return;
    try {
      setIsDeleting(true);
      const res = await fetch('/api/admin/shortcut-download', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d?.error || 'ফাইল মুছতে সমস্যা হয়েছে');
      }
      setEnabled(false);
      setExternalUrl('');
      setExternalFileName('');
      setConfirmRemove(false);
      await refreshData();
      onNotify('✓ Android ফাইলটি সরিয়ে ফেলা হয়েছে।');
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ফাইল মুছতে ব্যর্থ'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // ---- Computer (PC / Mac) Handlers ----
  const handlePcFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      onNotify(
        'ফাইলটি ১৫ MB-এর বড়! সরাসরি আপলোডের বদলে Google Drive / GitHub Releases-এ রেখে নিচের "URL লিংক" ঘরে বসিয়ে দিন।',
        'error'
      );
      e.target.value = '';
      return;
    }

    const token = getToken();
    if (!token) {
      onNotify('ত্রুটি: অনুগ্রহ করে আবার অ্যাডমিন লগইন করুন।', 'error');
      return;
    }

    try {
      setPcIsUploading(true);
      const [dataUrl, storageUrl] = await Promise.all([
        readFileAsDataUrl(file),
        file.size <= 5 * 1024 * 1024 ? uploadShortcutFileToStorage(file) : Promise.resolve(null),
      ]);

      const res = await fetch('/api/admin/pc-download/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          dataBase64: dataUrl,
          buttonLabel: pcButtonLabel.trim() || 'PC অ্যাপ ডাউনলোড',
          enabled: true,
          ...(storageUrl ? { externalStorageUrl: storageUrl } : {}),
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'কম্পিউটার ফাইল আপলোড ব্যর্থ হয়েছে।');
      }

      setPcEnabled(true);
      await refreshData();
      if (payload?.warning) {
        onNotify(`⚠️ ${payload.warning}`, 'error');
      } else {
        onNotify(`✓ "${payload.pcDownload?.fileName || file.name}" কম্পিউটার অ্যাপ হিসেবে সফলভাবে যুক্ত হয়েছে!`);
      }
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'কম্পিউটার ফাইল আপলোড করা যায়নি'), 'error');
    } finally {
      setPcIsUploading(false);
      if (pcFileInputRef.current) pcFileInputRef.current.value = '';
    }
  };

  const handlePcToggleEnabled = async (nextVal: boolean) => {
    const token = getToken();
    if (!token) return;
    setPcEnabled(nextVal);
    try {
      setPcIsSavingMeta(true);
      const res = await fetch('/api/admin/pc-download', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enabled: nextVal,
          buttonLabel: pcButtonLabel.trim() || 'PC অ্যাপ ডাউনলোড',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে');
      await refreshData();
      onNotify(
        nextVal
          ? '✓ কম্পিউটার (PC) ইনস্টলার ডাউনলোড চালু হয়েছে!'
          : '✓ কাস্টম PC ফাইল বন্ধ হয়েছে (এখন ব্রাউজার ১-ক্লিক ইনস্টল চালু থাকবে)।'
      );
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'আপডেট ব্যর্থ হয়েছে'), 'error');
    } finally {
      setPcIsSavingMeta(false);
    }
  };

  const handleSavePcLabelAndUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    try {
      setPcIsSavingMeta(true);
      const res = await fetch('/api/admin/pc-download', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enabled: pcExternalUrl.trim() ? true : pcEnabled,
          buttonLabel: pcButtonLabel.trim() || 'PC অ্যাপ ডাউনলোড',
          ...(pcExternalUrl.trim()
            ? { externalUrl: pcExternalUrl.trim(), fileName: pcExternalFileName.trim() }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'PC সেটিংস সেভ ব্যর্থ হয়েছে');
      if (pcExternalUrl.trim()) setPcEnabled(true);
      await refreshData();
      onNotify('✓ কম্পিউটার (PC) অ্যাপ ডাউনলোড লিংক লাইভে সেভ হয়েছে!');
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'সেভ করা যায়নি'), 'error');
    } finally {
      setPcIsSavingMeta(false);
    }
  };

  const handleDeletePcFile = async () => {
    const token = getToken();
    if (!token) return;
    try {
      setPcIsDeleting(true);
      const res = await fetch('/api/admin/pc-download', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d?.error || 'PC ফাইল মুছতে সমস্যা হয়েছে');
      }
      setPcEnabled(false);
      setPcExternalUrl('');
      setPcExternalFileName('');
      setPcConfirmRemove(false);
      await refreshData();
      onNotify('✓ কম্পিউটার ফাইলটি সরানো হয়েছে। এখন ব্রাউজার ১-ক্লিক ইনস্টল চালু থাকবে।');
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ফাইল মুছতে ব্যর্থ'), 'error');
    } finally {
      setPcIsDeleting(false);
    }
  };

  const hasActiveFile = Boolean(shortcut?.downloadUrl || shortcut?.storedFileName);
  const isImageFile = Boolean(shortcut?.mimeType?.startsWith('image/'));
  const directTestHref = `/api/shortcut-download/file?v=${encodeURIComponent(shortcut?.updatedAt || '1')}`;

  const hasPcFile = Boolean(pcCfg?.downloadUrl || pcCfg?.storedFileName);
  const pcDirectTestHref = `/api/pc-download/file?v=${encodeURIComponent(pcCfg?.updatedAt || '1')}`;

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs space-y-5 text-xs sm:text-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div>
          <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
            <FileDown className="w-5 h-5 text-sky-600" />
            <span>অ্যাপ ডাউনলোড সিস্টেম (Android APK + Computer PC)</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            ওয়েবসাইটের APK/PC বাটনে চাপলে ক্রেতারা এই দুটি অপশন একসাথে দেখতে পাবে
          </p>
        </div>

        {/* Platform Switch Tabs */}
        <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'android'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-gray-700 hover:bg-white/70'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>অ্যান্ড্রয়েড (APK)</span>
            <span
              className={`w-2 h-2 rounded-full ${enabled && hasActiveFile ? 'bg-amber-300' : 'bg-gray-400'}`}
            />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('computer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'computer'
                ? 'bg-sky-700 text-white shadow-2xs'
                : 'text-gray-700 hover:bg-white/70'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>কম্পিউটার (PC)</span>
            <span
              className={`w-2 h-2 rounded-full ${pcEnabled && hasPcFile ? 'bg-amber-300' : 'bg-emerald-400'}`}
            />
          </button>
        </div>
      </div>

      {/* ================= TAB 1: ANDROID APK ================= */}
      {activeTab === 'android' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/60 border border-emerald-200 rounded-xl p-3">
            <div>
              <p className="font-black text-emerald-950 text-sm flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-700" />
                <span>অ্যান্ড্রয়েড মোবাইল অ্যাপ (APK / ফাইল)</span>
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                APK, PDF বা ক্যাটালগ আপলোড করুন — ফোন থেকে ১-ক্লিকে ডাউনলোড হবে
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              disabled={isSavingMeta}
              onClick={() => handleToggleEnabled(!enabled)}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 cursor-pointer disabled:opacity-50"
            >
              <span className="text-xs font-black text-gray-800">
                {enabled ? 'চালু (ON)' : 'বন্ধ (OFF)'}
              </span>
              <span
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  enabled ? 'bg-emerald-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Upload File Card */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 space-y-3 text-center">
            <div className="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center mx-auto shadow-sm">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-black text-sm text-sky-950">
                নতুন Android APK / ফাইল আপলোড করুন
              </h4>
              <p className="text-[11px] text-sky-800 mt-0.5">
                অনুমোদিত ফরম্যাট: APK, PDF, PNG, JPG, WEBP, SVG, DOC/DOCX, XLS/XLSX, TXT, CSV, ZIP (সর্বোচ্চ ১৫ MB)
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.svg,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip,.apk"
              onChange={handleFileUpload}
              className="hidden"
              id="shortcut-file-upload-input"
            />
            <label
              htmlFor="shortcut-file-upload-input"
              className={`inline-flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-black rounded-xl text-xs shadow-sm transition-colors cursor-pointer ${
                isUploading ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>{isUploading ? 'আপলোড হচ্ছে...' : hasActiveFile ? 'নতুন ফাইল দিয়ে পরিবর্তন করুন' : 'ফোন / কম্পিউটার থেকে ফাইল বাছুন'}</span>
            </label>
          </div>

          {/* Active Uploaded File Details */}
          {hasActiveFile ? (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0 overflow-hidden">
                    {isImageFile && enabled ? (
                      <img src={directTestHref} alt={shortcut?.fileName} className="w-full h-full object-cover" />
                    ) : shortcut?.mimeType?.includes('pdf') ? (
                      <FileText className="w-6 h-6 text-rose-600" />
                    ) : shortcut?.mimeType?.includes('android') ? (
                      <Smartphone className="w-6 h-6 text-emerald-700" />
                    ) : isImageFile ? (
                      <ImageIcon className="w-6 h-6 text-sky-600" />
                    ) : (
                      <FileDown className="w-6 h-6 text-emerald-700" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-emerald-950 text-sm truncate">
                        {shortcut?.fileName || 'SUNDARBAN-BD.apk'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-black">
                        {enabled ? 'লাইভ সক্রিয়' : 'বন্ধ'}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      সাইজ: <strong>{formatBytes(shortcut?.fileSize)}</strong> • মোট ডাউনলোড:{' '}
                      <strong>{shortcut?.downloadCount || 0} বার</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {enabled && (
                    <a
                      href={directTestHref}
                      download={shortcut?.fileName || 'SUNDARBAN-BD.apk'}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>টেস্ট ডাউনলোড</span>
                    </a>
                  )}
                  {!confirmRemove ? (
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(true)}
                      className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-rose-50 p-1 rounded-xl border border-rose-300">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleDeleteFile}
                        className="px-2.5 py-1 bg-rose-600 text-white font-black rounded-lg text-[11px] cursor-pointer"
                      >
                        {isDeleting ? 'মুছছে...' : 'নিশ্চিত মুছুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemove(false)}
                        className="px-2 py-1 bg-white text-gray-700 font-bold rounded-lg text-[11px] cursor-pointer"
                      >
                        না
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>এখনো কোনো Android APK ফাইল আপলোড করা হয়নি। উপরে ফাইল নির্বাচন করলে বাটন স্বয়ংক্রিয়ভাবে চালু হবে।</span>
            </div>
          )}

          {/* Customize Label & External Link */}
          <form onSubmit={handleSaveLabelAndUrl} className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-3">
            <h4 className="font-black text-xs text-gray-900 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-sky-600" />
              <span>Android বাটনের নাম ও এক্সটার্নাল লিংক সেটিংস</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">বাটনের লেখা:</label>
                <input
                  type="text"
                  value={buttonLabel}
                  onChange={(e) => setButtonLabel(e.target.value)}
                  placeholder="যেমন: APK ডাউনলোড"
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">ফাইলের নাম (ঐচ্ছিক):</label>
                <input
                  type="text"
                  value={externalFileName}
                  onChange={(e) => setExternalFileName(e.target.value)}
                  placeholder="SUNDARBAN-BD.apk"
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-gray-700 text-xs mb-1">
                সরাসরি ডাউনলোড URL লিংক (বড় ১৫ MB+ ফাইলের জন্য):
              </label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://example.com/SUNDARBAN-BD.apk"
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={isSavingMeta}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isSavingMeta ? 'সংরক্ষণ হচ্ছে...' : 'Android সেটিংস সেভ করুন'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ================= TAB 2: COMPUTER (PC / MAC) ================= */}
      {activeTab === 'computer' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50/70 border border-sky-200 rounded-xl p-3">
            <div>
              <p className="font-black text-sky-950 text-sm flex items-center gap-1.5">
                <Monitor className="w-4 h-4 text-sky-700" />
                <span>কম্পিউটার সফটওয়্যার (Windows / Mac)</span>
              </p>
              <p className="text-[11px] text-sky-800 mt-0.5">
                নিজের তৈরি `.exe`, `.msi`, `.msix`, `.dmg`, `.zip` ফাইল আপলোড বা লিংক যুক্ত করুন। কিছু না দিলেও ১-ক্লিকে ব্রাউজার থেকে PC অ্যাপ ইনস্টল হবে!
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={pcEnabled}
              disabled={pcIsSavingMeta}
              onClick={() => handlePcToggleEnabled(!pcEnabled)}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white border border-sky-200 cursor-pointer disabled:opacity-50"
            >
              <span className="text-xs font-black text-gray-800">
                {pcEnabled ? 'কাস্টম ফাইল চালু' : 'স্বয়ংক্রিয় ইনস্টল'}
              </span>
              <span
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  pcEnabled ? 'bg-sky-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    pcEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Step-by-Step Guide: How to Create PC App (.exe / Desktop Installer) */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-black text-sm text-indigo-950 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-700" />
                <span>কম্পিউটারের জন্য অ্যাপ (.exe / ইনস্টলার) বানাবেন কীভাবে?</span>
              </h4>
              <button
                type="button"
                onClick={handleCopySiteUrl}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'কপি হয়েছে!' : 'সাইট লিংক কপি করুন'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
              <div className="p-3 rounded-xl bg-white border border-indigo-100 space-y-1">
                <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-black text-[10px]">
                  পদ্ধতি ১ — সবচেয়ে সহজ (ফ্রি)
                </span>
                <p className="font-black text-gray-900">কোনো ফাইল বানানো লাগে না!</p>
                <p className="text-gray-600 leading-relaxed">
                  আমাদের সাইটে <strong>Desktop App (PWA)</strong> সিস্টেম এখনই চালু আছে। Chrome বা Edge দিয়ে ঢুকে <strong>&ldquo;Computer (PC)&rdquo;</strong> চাপলেই ডেস্কটপে আসল সফটওয়্যারের মতো ইনস্টল হয়ে যাবে।
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white border border-indigo-100 space-y-1.5">
                <span className="inline-block px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-black text-[10px]">
                  পদ্ধতি ২ — Microsoft PWABuilder (৫ মিনিটে)
                </span>
                <p className="font-black text-gray-900">আসল Windows ইনস্টলার বানান</p>
                <ol className="text-gray-600 leading-relaxed list-decimal list-inside space-y-0.5">
                  <li><strong>pwabuilder.com</strong> খুলুন</li>
                  <li>লিংক দিন: <span className="font-mono text-[10px] text-indigo-800">{liveSiteUrl}</span></li>
                  <li><strong>Windows Package</strong> তৈরি করে ডাউনলোড করুন</li>
                  <li>পাওয়া ফাইলটি নিচে আপলোড করুন (বড় হলে URL লিংক দিন)</li>
                </ol>
                <a
                  href="https://www.pwabuilder.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-black pt-0.5"
                >
                  <span>PWABuilder খুলুন</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="p-3 rounded-xl bg-white border border-indigo-100 space-y-1">
                <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-black text-[10px]">
                  পদ্ধতি ৩ — .exe / .dmg (প্রোফেশনাল)
                </span>
                <p className="font-black text-gray-900">Electron / Web2Desk / ToDesktop</p>
                <p className="text-gray-600 leading-relaxed">
                  যদি Windows-এর <strong>.exe</strong> বা Mac-এর <strong>.dmg</strong> বানাতে চান, তাহলে <strong>web2desk.com</strong> বা Electron ব্যবহার করে ফাইল তৈরি করে Google Drive / GitHub Releases-এ রাখুন, তারপর নিচের লিংক ঘরে পেস্ট করে সেভ করুন।
                </p>
              </div>
            </div>
          </div>

          {/* PC File Upload Dropzone */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/40 space-y-3 text-center">
            <div className="w-12 h-12 rounded-2xl bg-sky-700 text-white flex items-center justify-center mx-auto shadow-sm">
              <Monitor className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h4 className="font-black text-sm text-sky-950">
                কম্পিউটার ইনস্টলার ফাইল আপলোড করুন (সর্বোচ্চ ১৫ MB)
              </h4>
              <p className="text-[11px] text-sky-800 mt-0.5">
                অনুমোদিত ফরম্যাট: <strong>.exe, .msi, .msix, .msixbundle, .dmg, .pkg, .zip, .appimage, .deb</strong>
              </p>
              <p className="text-[10px] text-gray-500 mt-0.5">
                ফাইল ১৫ MB-এর চেয়ে বড় হলে নিচে সরাসরি Google Drive / GitHub Releases ডাউনলোড লিংক দিন
              </p>
            </div>

            <input
              ref={pcFileInputRef}
              type="file"
              accept=".exe,.msi,.msix,.msixbundle,.dmg,.pkg,.zip,.appimage,.deb"
              onChange={handlePcFileUpload}
              className="hidden"
              id="pc-file-upload-input"
            />
            <label
              htmlFor="pc-file-upload-input"
              className={`inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-black rounded-xl text-xs shadow-sm transition-colors cursor-pointer ${
                pcIsUploading ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>
                {pcIsUploading
                  ? 'আপলোড হচ্ছে...'
                  : hasPcFile
                  ? 'নতুন PC ফাইল দিয়ে পরিবর্তন করুন'
                  : 'কম্পিউটার থেকে .exe / ইনস্টলার বাছুন'}
              </span>
            </label>
          </div>

          {/* Active PC File Card */}
          {hasPcFile ? (
            <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
                    <Monitor className="w-6 h-6 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-sky-950 text-sm truncate">
                        {pcCfg?.fileName || 'SUNDARBAN-BD-Setup.exe'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-white text-[10px] font-black ${
                          pcEnabled ? 'bg-sky-700' : 'bg-gray-500'
                        }`}
                      >
                        {pcEnabled ? 'লাইভ সক্রিয়' : 'বন্ধ'}
                      </span>
                    </div>
                    <p className="text-[11px] text-sky-800 mt-0.5">
                      {pcCfg?.storageType === 'url'
                        ? 'সোর্স: ডাইরেক্ট এক্সটার্নাল লিংক'
                        : `সাইজ: ${formatBytes(pcCfg?.fileSize)}`}
                      {' • '}মোট ডাউনলোড: <strong>{pcCfg?.downloadCount || 0} বার</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {pcEnabled && (
                    <a
                      href={pcDirectTestHref}
                      download={pcCfg?.fileName || 'SUNDARBAN-BD-Setup.exe'}
                      className="px-3.5 py-2 bg-sky-700 hover:bg-sky-800 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>টেস্ট ডাউনলোড</span>
                    </a>
                  )}
                  {!pcConfirmRemove ? (
                    <button
                      type="button"
                      onClick={() => setPcConfirmRemove(true)}
                      className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-rose-50 p-1 rounded-xl border border-rose-300">
                      <button
                        type="button"
                        disabled={pcIsDeleting}
                        onClick={handleDeletePcFile}
                        className="px-2.5 py-1 bg-rose-600 text-white font-black rounded-lg text-[11px] cursor-pointer"
                      >
                        {pcIsDeleting ? 'মুছছে...' : 'নিশ্চিত মুছুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPcConfirmRemove(false)}
                        className="px-2 py-1 bg-white text-gray-700 font-bold rounded-lg text-[11px] cursor-pointer"
                      >
                        না
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                এখনো আলাদা `.exe` ফাইল যুক্ত করা হয়নি — তাই ক্রেতাদের জন্য <strong>স্বয়ংক্রিয় ব্রাউজার ইনস্টল (Windows / Mac)</strong> এখন চালু আছে। ফাইল বানালে উপরে আপলোড বা নিচে লিংক দিলেই সরাসরি ডাউনলোড চালু হয়ে যাবে!
              </span>
            </div>
          )}

          {/* External Link Form (Recommended for 15 MB+ .exe / .dmg) */}
          <form onSubmit={handleSavePcLabelAndUrl} className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-3">
            <h4 className="font-black text-xs text-gray-900 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-sky-700" />
              <span>বড় কম্পিউটার ফাইল (.exe / .dmg) লিংক যুক্ত করুন (১৫ MB+ ফাইলের জন্য সেরা)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">বাটনের নাম:</label>
                <input
                  type="text"
                  value={pcButtonLabel}
                  onChange={(e) => setPcButtonLabel(e.target.value)}
                  placeholder="যেমন: Windows অ্যাপ ডাউনলোড"
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">ফাইলের নাম (ঐচ্ছিক):</label>
                <input
                  type="text"
                  value={pcExternalFileName}
                  onChange={(e) => setPcExternalFileName(e.target.value)}
                  placeholder="SUNDARBAN-BD-Setup.exe"
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 text-xs mb-1">
                ডাইরেক্ট ডাউনলোড লিংক (Google Drive / GitHub Releases / MediaFire / Dropbox):
              </label>
              <input
                type="url"
                value={pcExternalUrl}
                onChange={(e) => setPcExternalUrl(e.target.value)}
                placeholder="https://github.com/your-name/app/releases/download/v1.0/SUNDARBAN-BD-Setup.exe"
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={pcIsSavingMeta}
              className="px-5 py-2 bg-sky-700 hover:bg-sky-800 text-white font-black rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{pcIsSavingMeta ? 'সংরক্ষণ হচ্ছে...' : 'কম্পিউটার অ্যাপ লিংক সেভ করুন'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
