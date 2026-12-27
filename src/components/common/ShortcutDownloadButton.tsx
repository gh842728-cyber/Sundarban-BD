import React from 'react';
import { FileDown } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface ShortcutDownloadButtonProps {
  variant?: 'nav' | 'hero' | 'menu' | 'footer';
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
  const shortcut = settings.shortcutDownload;

  if (!shortcut || !shortcut.enabled || (!shortcut.downloadUrl && !shortcut.storedFileName)) {
    return null;
  }

  const label = shortcut?.buttonLabel?.trim() || 'ডাউনলোড করুন';
  const fileName = shortcut?.fileName?.trim() || 'SUNDARBAN-BD-Catalog.pdf';
  const versionTag = encodeURIComponent(shortcut?.updatedAt || '1');
  const directDownloadHref = `/api/shortcut-download/file?v=${versionTag}`;
  const sizeBadge = formatFileSizeShort(shortcut?.fileSize);

  if (variant === 'nav') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black text-white bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 rounded-full shadow-xs transition-transform active:scale-95 cursor-pointer border border-sky-400/50 ${className}`}
        title={`${label}${fileName ? ` (${fileName})` : ''}`}
      >
        <FileDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span className="truncate max-w-[110px] sm:max-w-none">{label}</span>
      </a>
    );
  }

  if (variant === 'hero') {
    return (
      <a
        href={directDownloadHref}
        download={fileName}
        onClick={onAfterClick}
        className={`px-4 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95 border border-sky-300/40 ${className}`}
        title={`${label}${sizeBadge ? ` (${sizeBadge})` : ''}`}
      >
        <FileDown className="w-4 h-4 text-amber-300 shrink-0" />
        <span>{label}</span>
        {sizeBadge && (
          <span className="text-[10px] font-bold bg-black/25 px-1.5 py-0.5 rounded-md">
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
        className={`inline-flex items-center gap-1.5 text-sky-300 hover:text-amber-300 font-bold transition-colors cursor-pointer ${className}`}
      >
        <FileDown className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
        {sizeBadge && <span className="text-[10px] text-gray-400">({sizeBadge})</span>}
      </a>
    );
  }

  // Mobile drawer menu item
  return (
    <a
      href={directDownloadHref}
      download={fileName}
      onClick={onAfterClick}
      className={`w-full flex items-center justify-between py-2.5 px-3 text-sm font-black text-white bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 rounded-xl shadow-xs cursor-pointer ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <FileDown className="w-4 h-4 text-amber-300 shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      {sizeBadge && (
        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full shrink-0">
          {sizeBadge}
        </span>
      )}
    </a>
  );
};
