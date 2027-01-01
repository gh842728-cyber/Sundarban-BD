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
  Download,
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

  useEffect(() => {
    setEnabled(Boolean(settings.shortcutDownload?.enabled));
    setButtonLabel(settings.shortcutDownload?.buttonLabel || 'ডাউনলোড করুন');
    if (settings.shortcutDownload?.storageType === 'url') {
      setExternalUrl(settings.shortcutDownload.downloadUrl || '');
      setExternalFileName(settings.shortcutDownload.fileName || '');
    }
  }, [settings.shortcutDownload]);

  const getToken = () => localStorage.getItem('sundarban_admin_token') || '';

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'));
      reader.readAsDataURL(file);
    });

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
          ? '✓ Shortcut Download বাটন ওয়েবসাইটে চালু হয়েছে!'
          : '✓ Shortcut Download বাটন সাময়িকভাবে বন্ধ করা হয়েছে।'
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
      onNotify('✓ ডাউনলোড ফাইলটি সরিয়ে ফেলা হয়েছে।');
    } catch (err) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'ফাইল মুছতে ব্যর্থ'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFile = Boolean(shortcut?.downloadUrl || shortcut?.storedFileName);
  const isImageFile = Boolean(shortcut?.mimeType?.startsWith('image/'));
  const directTestHref = `/api/shortcut-download/file?v=${encodeURIComponent(shortcut?.updatedAt || '1')}`;

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs space-y-5 text-xs sm:text-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div>
          <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
            <FileDown className="w-5 h-5 text-sky-600" />
            <span>Shortcut Download সিস্টেম (১-ক্লিকে সরাসরি ডাউনলোড)</span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            PDF, ছবি, ক্যাটালগ, ডকুমেন্ট বা APK ফাইল আপলোড করুন — ক্রেতারা বাটনে চাপলেই সাথে সাথে ডাউনলোড শুরু হবে
          </p>
        </div>

        {/* Live ON/OFF Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={isSavingMeta}
          onClick={() => handleToggleEnabled(!enabled)}
          className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer disabled:opacity-50"
        >
          <span className="text-xs font-black text-gray-800">
            {enabled ? 'বাটন চালু (ON)' : 'বাটন বন্ধ (OFF)'}
          </span>
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              enabled ? 'bg-sky-600' : 'bg-gray-300'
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
            নতুন ফাইল আপলোড / পরিবর্তন করুন
          </h4>
          <p className="text-[11px] text-sky-800 mt-0.5">
            অনুমোদিত ফরম্যাট: PDF, PNG, JPG, WEBP, SVG, DOC/DOCX, XLS/XLSX, TXT, CSV, ZIP, APK (সর্বোচ্চ ১৫ MB)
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
                  <img
                    src={directTestHref}
                    alt={shortcut?.fileName}
                    className="w-full h-full object-cover"
                  />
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
                    {shortcut?.fileName || 'sundarban-bd-file'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-black">
                    {enabled ? 'লাইভ সক্রিয়' : 'বন্ধ'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  সাইজ: <strong>{formatBytes(shortcut?.fileSize)}</strong> • ধরন:{' '}
                  <span className="font-mono">{shortcut?.mimeType || 'file'}</span> • মোট ডাউনলোড:{' '}
                  <strong>{shortcut?.downloadCount || 0} বার</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {enabled && (
                <a
                  href={directTestHref}
                  download={shortcut?.fileName || 'sundarban-bd-file'}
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
          <span>এখনো কোনো Shortcut ডাউনলোড ফাইল আপলোড করা হয়নি। উপরে ফাইল নির্বাচন করলে বাটন স্বয়ংক্রিয়ভাবে চালু হয়ে যাবে।</span>
        </div>
      )}

      {/* Customize Button Label & External Direct Link */}
      <form onSubmit={handleSaveLabelAndUrl} className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-3">
        <h4 className="font-black text-xs text-gray-900 flex items-center gap-1.5">
          <Link2 className="w-4 h-4 text-sky-600" />
          <span>ডাউনলোড বাটনের নাম ও এক্সটার্নাল লিংক সেটিংস</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-gray-700 text-xs mb-1">
              বাটনের লেখা (Button Label):
            </label>
            <input
              type="text"
              value={buttonLabel}
              onChange={(e) => setButtonLabel(e.target.value)}
              placeholder="যেমন: ক্যাটালগ ডাউনলোড / ডাউনলোড করুন"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 text-xs mb-1">
              ফাইলের নাম (ঐচ্ছিক, URL দিলে):
            </label>
            <input
              type="text"
              value={externalFileName}
              onChange={(e) => setExternalFileName(e.target.value)}
              placeholder="যেমন: sundarban-catalog.pdf"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-gray-700 text-xs mb-1">
            সরাসরি ডাউনলোড URL লিংক (ঐচ্ছিক — ফাইল আপলোডের পরিবর্তে লিংক দিতে চাইলে):
          </label>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://example.com/files/sundarban-catalog.pdf"
            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono"
          />
        </div>

        <button
          type="submit"
          disabled={isSavingMeta}
          className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-black rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{isSavingMeta ? 'সংরক্ষণ হচ্ছে...' : 'বাটনের নাম ও সেটিংস সেভ করুন'}</span>
        </button>
      </form>
    </div>
  );
};
