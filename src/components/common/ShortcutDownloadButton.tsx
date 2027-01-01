import React from 'react';
import { FileDown, Download, Smartphone } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useActiveStoreTheme } from '../../utils/storeTheme';

interface ShortcutDownloadButtonProps {
  variant?: 'nav' | 'topbar' | 'hero' | 'card' | 'menu' | 'footer';
  className?: string;
  onAfterClick?: () => void;
}

function formatFileSizeShort(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ShortcutDownloadButton: React.FC<ShortcutDownloadButtonProps> = ({
  variant = 'nav',
  className = '',
  onAfterClick,
}) => {
  const { settings } = useStore();
  const storeTheme = useActiveStoreTheme();
  const shortcut = settings.shortcutDownload;

  if (!shortcut || !shortcut.enabled || (!shortcut.downloadUrl && !shortcut.storedFileName)) {
    return null;
  }

  const fileName = shortcut?.fileName?.trim() || 'SUNDARBAN-BD.apk';
  const isApk =
    fileName.toLowerCase().endsWith('.apk') ||
    String(shortcut?.mimeType || '').toLowerCase().includes('android');
  const rawLabel = shortcut?.buttonLabel?.trim() || '';
  const isGenericLabel = !rawLabel || rawLabel === 'ডাউনলোড করুন';
  const compactLabel = isApk && isGenericLabel ? 'APK ডাউনলোড' : rawLabel || 'ডাউনলোড করুন';
  const cardTitle = isApk
    ? `${settings.brandName || 'SUNDARBAN BD'} অ্যান্ড্রয়েড অ্যাপ (APK)`
    : rawLabel || 'সরাসরি ডাউনলোড করুন';
  const cardSubtitle = isApk
    ? 'ফোনে সহজে অর্ডার ও লাইভ আপডেট পেতে সরাসরি APK ডাউনলোড করে ইনস্টল করুন।'
    : `ফাইল: ${fileName}`;

  const versionTag = encodeURIComponent(shortcut?.updatedAt || '1');
  const directDownloadHref = `/api/shortcut-download/file?v=${versionTag}`;
  const sizeBadge = formatFileSizeShort(shortcut?.fileSize);
  const downloadCount = Number(shortcut?.downloadCount || 0);
  const Icon = isApk ? Smartphone : FileDown;

  if (variant === 'topbar') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-[10px] tracking-wide shadow-2xs transition-colors whitespace-nowrap shrink-0 ${className}`}
        title={`${compactLabel}${sizeBadge ? ` (${sizeBadge})` : ''}`}
      >
        <Download className="w-3 h-3 shrink-0" />
        <span>{isApk ? 'APK' : 'ডাউনলোড'}</span>
      </a>
    );
  }

  if (variant === 'nav') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black text-gray-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${className}`}
        title={`${compactLabel}${sizeBadge ? ` (${sizeBadge})` : ''}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate max-w-[120px] sm:max-w-none">{compactLabel}</span>
      </a>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={`bg-white rounded-xl border border-gray-200/90 shadow-xs px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 ${className}`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${storeTheme.config.gradient} text-white flex items-center justify-center shrink-0 shadow-xs`}
          >
            <Icon className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-xs sm:text-sm font-black text-gray-900 truncate">
                {cardTitle}
              </p>
              {sizeBadge && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums shrink-0">
                  {sizeBadge}
                </span>
              )}
              {downloadCount > 0 && (
                <span className="hidden sm:inline-block text-[10px] font-semibold text-gray-500 tabular-nums">
                  • {downloadCount} বার ডাউনলোড
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-600 truncate mt-0.5">
              {cardSubtitle}
            </p>
          </div>
        </div>

        <a
          href={directDownloadHref}
          download={fileName}
          onClick={onAfterClick}
          className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black shadow-xs transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${storeTheme.config.accentBg}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{compactLabel}</span>
        </a>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap ${className}`}
        title={`${compactLabel}${sizeBadge ? ` (${sizeBadge})` : ''}`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span>{compactLabel}</span>
        {sizeBadge && (
          <span className="text-[10px] font-bold bg-black/15 px-1.5 py-0.5 rounded-md tabular-nums">
            {sizeBadge}
          </span>
        )}
      </a>
    );
  }

  if (variant === 'footer') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-bold transition-colors cursor-pointer ${className}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{compactLabel}</span>
        {sizeBadge && <span className="text-[10px] text-gray-400 tabular-nums">({sizeBadge})</span>}
      </a>
    );
  }

  // Mobile drawer menu item
  return (
    <a
      href={directDownloadHref}
      download={fileName}
      onClick={onAfterClick}
      className={`w-full flex items-center justify-between py-2.5 px-3 text-sm font-black text-gray-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-xs cursor-pointer ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{compactLabel}</span>
      </div>
      {sizeBadge && (
        <span className="text-[10px] bg-black/15 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
          {sizeBadge}
        </span>
      )}
    </a>
  );
};
