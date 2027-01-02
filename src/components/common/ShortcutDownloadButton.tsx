import React, { useState } from 'react';
import { FileDown, Download, Smartphone, Monitor, X, ArrowRight, Copy, Check, ExternalLink } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useActiveStoreTheme } from '../../utils/storeTheme';
import { usePWAInstall } from '../../hooks/usePWAInstall';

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
  const {
    install: installDesktopApp,
    isInstallable,
    isInstalled,
    showGuideModal,
    setShowGuideModal,
  } = usePWAInstall();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const shortcut = settings.shortcutDownload;
  const pcCfg = settings.pcDownload;
  const hasAndroidFile = Boolean(
    shortcut && shortcut.enabled && (shortcut.downloadUrl || shortcut.storedFileName)
  );
  const hasPcFile = Boolean(
    pcCfg && pcCfg.enabled && (pcCfg.downloadUrl || pcCfg.storedFileName)
  );

  // Stay hidden only when both Android file is off and neither PC file nor browser install is available
  if (!hasAndroidFile && !hasPcFile && isInstalled) {
    return null;
  }

  const fileName = shortcut?.fileName?.trim() || 'SUNDARBAN-BD.apk';
  const isApk =
    fileName.toLowerCase().endsWith('.apk') ||
    String(shortcut?.mimeType || '').toLowerCase().includes('android');
  const rawLabel = shortcut?.buttonLabel?.trim() || '';
  const isGenericLabel = !rawLabel || rawLabel === 'ডাউনলোড করুন';
  const compactLabel = isApk && isGenericLabel ? 'APK ডাউনলোড' : rawLabel || 'ডাউনলোড করুন';
  const versionTag = encodeURIComponent(shortcut?.updatedAt || '1');
  const directDownloadHref = `/api/shortcut-download/file?v=${versionTag}`;
  const sizeBadge = formatFileSizeShort(shortcut?.fileSize);
  const downloadCount = Number(shortcut?.downloadCount || 0);
  const Icon = isApk ? Smartphone : FileDown;

  const pcFileName = pcCfg?.fileName?.trim() || 'SUNDARBAN-BD-Setup.exe';
  const pcExtMatch = pcFileName.match(/\.[a-zA-Z0-9]+$/);
  const pcExtLabel = pcExtMatch ? pcExtMatch[0].toLowerCase() : '.exe';
  const pcVersionTag = encodeURIComponent(pcCfg?.updatedAt || '1');
  const pcDirectHref = `/api/pc-download/file?v=${pcVersionTag}`;
  const pcSizeBadge = formatFileSizeShort(pcCfg?.fileSize);
  const pcDownloadCount = Number(pcCfg?.downloadCount || 0);

  const liveSiteUrl =
    (settings.customDomainUrl || '').trim().startsWith('http') &&
    !(settings.customDomainUrl || '').includes('tinyurl')
      ? settings.customDomainUrl!.trim().replace(/\/+$/, '')
      : 'https://sundarban-bd.onrender.com';

  const handleDownloadWindowsShortcut = () => {
    const content = `[InternetShortcut]\r\nURL=${liveSiteUrl}/\r\n`;
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = 'SUNDARBAN-BD.url';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  };

  const handleCopyLiveUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveSiteUrl);
    } catch {
      const inp = document.createElement('input');
      inp.value = liveSiteUrl;
      document.body.appendChild(inp);
      inp.select();
      document.execCommand('copy');
      document.body.removeChild(inp);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const openPcGuide = () => {
    setPickerOpen(false);
    setShowGuideModal(true);
    onAfterClick?.();
  };

  const openPicker = (e: React.MouseEvent) => {
    e.preventDefault();
    setPickerOpen(true);
  };

  // Unified 2-Option Download Modal (Android + Computer)
  const renderModals = () => (
    <>
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="অ্যাপ ডাউনলোড অপশন"
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-gray-200 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`bg-gradient-to-r ${storeTheme.config.gradient} text-white px-4 py-3.5 flex items-center justify-between gap-2`}>
              <div className="min-w-0">
                <h4 className="font-black text-sm sm:text-base truncate">
                  কোন ডিভাইসে ডাউনলোড করবেন?
                </h4>
                <p className="text-[11px] text-white/85">
                  Android অথবা Computer — আপনারটি বেছে নিন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {/* Option 1: Android APK */}
              {hasAndroidFile && (
                <a
                  href={directDownloadHref}
                  download={fileName}
                  onClick={() => {
                    setPickerOpen(false);
                    onAfterClick?.();
                  }}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Smartphone className="w-5 h-5 text-amber-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-emerald-950">অ্যান্ড্রয়েড (Android)</p>
                      <p className="text-[11px] text-emerald-800 tabular-nums">
                        {isApk ? 'সরাসরি APK ফাইল' : fileName}
                        {sizeBadge ? ` • ${sizeBadge}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-black shrink-0 group-hover:bg-emerald-800">
                    <Download className="w-3.5 h-3.5" />
                    <span>নিন</span>
                  </span>
                </a>
              )}

              {/* Option 2: Computer / Laptop (PC / Mac) */}
              {hasPcFile ? (
                <div className="space-y-1.5">
                  <a
                    href={pcDirectHref}
                    download={pcFileName}
                    onClick={() => {
                      setPickerOpen(false);
                      onAfterClick?.();
                    }}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 border-2 border-sky-200 transition-colors cursor-pointer text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Monitor className="w-5 h-5 text-amber-300" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-sky-950">কম্পিউটার (Computer)</p>
                        <p className="text-[11px] text-sky-800 tabular-nums truncate">
                          সরাসরি {pcExtLabel} ফাইল{pcSizeBadge ? ` • ${pcSizeBadge}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-700 text-white text-[11px] font-black shrink-0 group-hover:bg-sky-800">
                      <Download className="w-3.5 h-3.5" />
                      <span>নিন</span>
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={openPcGuide}
                    className="w-full text-center text-[11px] font-bold text-slate-600 hover:text-sky-700 py-1 cursor-pointer"
                  >
                    অথবা সহজে ডেস্কটপ শর্টকাট তৈরি করার নিয়ম দেখুন →
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={openPcGuide}
                  className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 border-2 border-sky-200 transition-colors cursor-pointer text-left group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${storeTheme.config.gradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Monitor className="w-5 h-5 text-amber-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-sky-950">কম্পিউটার (Computer)</p>
                      <p className="text-[11px] text-sky-800">
                        সহজ নিয়ম ও ১-ক্লিকে শর্টকাট করুন
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black shrink-0 ${storeTheme.config.accentBg}`}>
                    <span>নিয়ম দেখুন</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              )}

              {(downloadCount > 0 || pcDownloadCount > 0) && (
                <p className="text-[11px] text-center text-gray-500 pt-1 tabular-nums">
                  {downloadCount > 0 ? `Android: ${downloadCount} বার` : ''}
                  {downloadCount > 0 && pcDownloadCount > 0 ? ' • ' : ''}
                  {pcDownloadCount > 0 ? `PC: ${pcDownloadCount} বার` : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PC / Desktop Shortcut & Install Guide Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="কম্পিউটারে শর্টকাট করার সহজ নিয়ম"
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-200 relative max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={`bg-gradient-to-r ${storeTheme.config.gradient} text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Monitor className="w-5 h-5 text-amber-300" />
                </span>
                <div className="min-w-0">
                  <h4 className="font-black text-sm sm:text-base truncate">
                    কম্পিউটারে শর্টকাট করার সহজ নিয়ম
                  </h4>
                  <p className="text-[11px] text-white/85 truncate">
                    Windows / Mac — কোনো APK বা ঝামেলা ছাড়াই!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 space-y-3 overflow-y-auto text-xs text-gray-800">
              {/* Instant 1-click actions */}
              <div className="space-y-2">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => {
                      void installDesktopApp();
                    }}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>১-ক্লিকে সরাসরি অ্যাপ ইনস্টল করুন</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadWindowsShortcut}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>১-ক্লিকে ডেস্কটপ শর্টকাট ফাইল (.url) নিন</span>
                </button>
                <p className="text-[10.5px] text-gray-500 text-center">
                  ফাইলটি নামিয়ে <strong>Desktop</strong>-এ রেখে ডাবল-ক্লিক করলেই সরাসরি সাইট খুলে যাবে!
                </p>
              </div>

              {/* Manual Easy Steps */}
              <div className="space-y-2 pt-1">
                <p className="font-black text-gray-900 text-xs">
                  💻 Chrome / Edge দিয়ে নিজের হাতে শর্টকাট করবেন যেভাবে:
                </p>

                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    ১
                  </span>
                  <p className="text-[11.5px] text-emerald-950 leading-relaxed">
                    কম্পিউটারের <strong>Google Chrome</strong> বা <strong>Edge</strong> ব্রাউজারে আমাদের ওয়েবসাইটটি খুলুন।
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    ২
                  </span>
                  <p className="text-[11.5px] text-emerald-950 leading-relaxed">
                    উপরের ডান কোণায় <strong>৩ ডট (⋮)</strong> মেন্যুতে ক্লিক করে <strong>Save and share</strong> (অথবা <strong>More tools / Apps</strong>)-এ যান।
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-700 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    ৩
                  </span>
                  <p className="text-[11.5px] text-emerald-950 leading-relaxed">
                    <strong>Create shortcut...</strong> অথবা <strong>Install SUNDARBAN BD</strong> চাপুন — ব্যাস! ডেস্কটপে লোগোসহ শর্টকাট বসে যাবে।
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
                  <strong>🍎 Mac (Safari):</strong> উপরে <strong>File → Add to Dock...</strong> ক্লিক করলেই Dock-এ শর্টকাট চলে আসবে।
                </div>
              </div>

              {/* Copy Link Box */}
              <div className="flex items-center gap-2 p-1.5 pl-3 bg-gray-100 rounded-xl border border-gray-200">
                <input
                  type="text"
                  readOnly
                  value={liveSiteUrl}
                  aria-label="Website link"
                  className="flex-1 min-w-0 bg-transparent text-[11px] font-mono font-bold text-gray-800 outline-none truncate select-all"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyLiveUrl()}
                  className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-2 shrink-0">
              <a
                href={liveSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline"
              >
                <span>মূল সাইট খুলুন</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="py-1.5 px-4 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-900 text-xs font-black cursor-pointer"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (variant === 'topbar') {
    return (
      <>
        <button
          type="button"
          onClick={openPicker}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-[10px] tracking-wide shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
          title="Android ও Computer অ্যাপ ডাউনলোড"
        >
          <Download className="w-3 h-3 shrink-0" />
          <span>APK / PC</span>
        </button>
        {renderModals()}
      </>
    );
  }

  if (variant === 'nav') {
    return (
      <>
        <button
          type="button"
          onClick={openPicker}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black text-gray-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-xs transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${className}`}
          title="Android APK ও Computer অ্যাপ ডাউনলোড"
        >
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[120px] sm:max-w-none">{compactLabel}</span>
        </button>
        {renderModals()}
      </>
    );
  }

  // Prominent dual-platform download strip directly below main banner
  if (variant === 'card') {
    return (
      <>
        <div
          className={`bg-white rounded-xl border border-gray-200/90 shadow-xs p-2.5 sm:p-3.5 ${className}`}
        >
          <div
            className={`grid gap-2 ${
              hasAndroidFile && (hasPcFile || !isInstalled) ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* Option 1: Android APK */}
            {hasAndroidFile && (
              <a
                href={directDownloadHref}
                download={fileName}
                onClick={onAfterClick}
                className="flex items-center justify-between gap-2 p-2 sm:p-3 rounded-xl bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200 transition-colors cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4 text-amber-300" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-black text-emerald-950 truncate">
                      Android (APK)
                    </p>
                    <p className="text-[9px] sm:text-[11px] text-emerald-800/85 truncate tabular-nums">
                      {sizeBadge || 'ডাউনলোড'}
                      {downloadCount > 0 ? ` • ${downloadCount} বার` : ''}
                    </p>
                  </div>
                </div>
                <Download className="w-4 h-4 text-emerald-800 shrink-0 hidden sm:block" />
              </a>
            )}

            {/* Option 2: Computer / Desktop App */}
            {(hasPcFile || !isInstalled) &&
              (hasPcFile ? (
                <a
                  href={pcDirectHref}
                  download={pcFileName}
                  onClick={onAfterClick}
                  className="flex items-center justify-between gap-2 p-2 sm:p-3 rounded-xl bg-sky-50/80 hover:bg-sky-100/80 border border-sky-200 transition-colors cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
                      <Monitor className="w-4 h-4 text-amber-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-black text-sky-950 truncate">
                        Computer ({pcExtLabel})
                      </p>
                      <p className="text-[9px] sm:text-[11px] text-sky-800/85 truncate tabular-nums">
                        {pcSizeBadge || 'ডাউনলোড'}
                        {pcDownloadCount > 0 ? ` • ${pcDownloadCount} বার` : ''}
                      </p>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-sky-800 shrink-0 hidden sm:block" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={openPcGuide}
                  className="flex items-center justify-between gap-2 p-2 sm:p-3 rounded-xl bg-sky-50/70 hover:bg-sky-100/80 border border-sky-200 transition-colors cursor-pointer text-left min-w-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-gradient-to-br ${storeTheme.config.gradient} text-white flex items-center justify-center shrink-0`}
                    >
                      <Monitor className="w-4 h-4 text-amber-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-black text-sky-950 truncate">
                        Computer (PC)
                      </p>
                      <p className="text-[9px] sm:text-[11px] text-sky-800/85 truncate">
                        শর্টকাট করার নিয়ম
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-sky-800 shrink-0 hidden sm:block" />
                </button>
              ))}
          </div>
        </div>
        {renderModals()}
      </>
    );
  }

  if (variant === 'hero') {
    return (
      <>
        <button
          type="button"
          onClick={openPicker}
          className={`px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap ${className}`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span>{compactLabel}</span>
          {sizeBadge && (
            <span className="text-[10px] font-bold bg-black/15 px-1.5 py-0.5 rounded-md tabular-nums">
              {sizeBadge}
            </span>
          )}
        </button>
        {renderModals()}
      </>
    );
  }

  if (variant === 'footer') {
    return (
      <>
        <button
          type="button"
          onClick={openPicker}
          className={`inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-bold transition-colors cursor-pointer ${className}`}
        >
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span>Android / PC ডাউনলোড</span>
        </button>
        {renderModals()}
      </>
    );
  }

  // Mobile drawer menu item
  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className={`w-full flex items-center justify-between py-2.5 px-3 text-sm font-black text-gray-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-xs cursor-pointer ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">Android / Computer ডাউনলোড</span>
        </div>
        {sizeBadge && (
          <span className="text-[10px] bg-black/15 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
            {sizeBadge}
          </span>
        )}
      </button>
      {renderModals()}
    </>
  );
};
