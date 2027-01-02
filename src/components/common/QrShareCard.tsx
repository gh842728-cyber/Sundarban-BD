import React, { useState } from 'react';
import { QrCode, Copy, Check, Share2, Download, MessageCircle, Facebook, Send, ExternalLink } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useLanguage } from '../../context/LanguageContext';
import { getActiveBrandShareUrl } from '../../utils/shareUrl';

export const OFFICIAL_QR_IMAGE_PATH = '/assets/aistudio/Sundarban_BD__9c000be8.png';

interface QrShareCardProps {
  onOpenShare?: () => void;
}

export const QrShareCard: React.FC<QrShareCardProps> = ({ onOpenShare }) => {
  const { settings } = useStore();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const shareUrl = getActiveBrandShareUrl(settings.customDomainUrl);
  const shareText = `সুন্দরবন বিডি (SUNDARBAN BD) — ঘরে বসেই অর্ডার করুন!\n${shareUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback copy
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: settings.brandName || 'SUNDARBAN BD',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    if (onOpenShare) {
      onOpenShare();
    } else {
      void handleCopy();
    }
  };

  const shareToWhatsApp = () => {
    const a = document.createElement('a');
    a.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const shareToFacebook = () => {
    const a = document.createElement('a');
    a.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const shareToTelegram = () => {
    const a = document.createElement('a');
    a.href = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  return (
    <div className="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-gray-950 rounded-2xl border border-emerald-700/40 p-4 sm:p-5 shadow-lg">
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        {/* Official Branded QR Scanner Image */}
        <div className="shrink-0 flex flex-col items-center gap-2">
          <div className="bg-white rounded-2xl p-2 shadow-md border-2 border-amber-400/70 w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center overflow-hidden">
            <img
              src={OFFICIAL_QR_IMAGE_PATH}
              alt="SUNDARBAN BD QR Code Scanner"
              className="w-full h-full object-contain object-top"
              loading="lazy"
            />
          </div>
          <a
            href={OFFICIAL_QR_IMAGE_PATH}
            download="Sundarban-BD-QR.png"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 text-[11px] font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('QR সেভ করুন', 'Save QR')}</span>
          </a>
        </div>

        {/* Share Link & Channels */}
        <div className="flex-1 w-full min-w-0 space-y-3 text-center sm:text-left">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <QrCode className="w-3.5 h-3.5" />
              <span>{t('অফিসিয়াল QR স্ক্যানার ও শেয়ারিং', 'Official QR Scanner & Sharing')}</span>
            </div>
            <h4 className="text-base sm:text-lg font-black text-white leading-snug">
              {t('স্ক্যান করুন অথবা বন্ধুদের সাথে লিংক শেয়ার করুন', 'Scan or Share Website Link')}
            </h4>
            <p className="text-[11px] sm:text-xs text-gray-300 leading-relaxed">
              {t(
                'যেকোনো ফোনের ক্যামেরা দিয়ে QR কোড স্ক্যান করলেই সরাসরি সুন্দরবন বিডি ওয়েবসাইট খুলে যাবে।',
                'Scan the QR code with any phone camera to open SUNDARBAN BD instantly.'
              )}
            </p>
          </div>

          {/* Copyable Direct Link Box */}
          <div className="flex items-center gap-2 bg-black/40 border border-emerald-700/50 rounded-xl p-1.5 pl-3">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Website share link"
              className="flex-1 min-w-0 bg-transparent text-xs font-mono font-bold text-emerald-100 outline-none truncate select-all"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs shrink-0 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-900" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t('কপি হয়েছে!', 'Copied!') : t('কপি', 'Copy')}</span>
            </button>
          </div>

          {/* Quick Social Share Buttons */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={shareToWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={shareToFacebook}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Facebook className="w-3.5 h-3.5" />
              <span>Facebook</span>
            </button>
            <button
              type="button"
              onClick={shareToTelegram}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Telegram</span>
            </button>
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-300" />
              <span>{t('আরও শেয়ার', 'Share')}</span>
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-emerald-300 hover:text-emerald-200 font-bold text-[11px] transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>{t('লিংক খুলুন', 'Open')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickShareStripProps {
  onOpenShare: () => void;
}

export const QuickShareStrip: React.FC<QuickShareStripProps> = ({ onOpenShare }) => {
  const { settings } = useStore();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const shareUrl = getActiveBrandShareUrl(settings.customDomainUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-amber-200/90 shadow-xs p-2 sm:p-2.5 flex items-center justify-between gap-2">
      {/* Left: QR Scanner Mini Thumbnail + Label */}
      <button
        type="button"
        onClick={onOpenShare}
        className="flex items-center gap-2 min-w-0 cursor-pointer group text-left"
        title={t('বড় QR স্ক্যানার খুলুন', 'Open QR Scanner')}
      >
        <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white border border-emerald-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs group-hover:border-emerald-500 transition-colors">
          <img
            src={OFFICIAL_QR_IMAGE_PATH}
            alt="QR Code"
            className="w-full h-full object-contain object-top"
          />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-black text-emerald-950 truncate leading-tight">
            {t('QR স্ক্যানার ও শেয়ার', 'QR Scanner & Share')}
          </p>
          <p className="text-[9.5px] sm:text-[10.5px] text-gray-500 font-mono truncate leading-tight">
            {shareUrl.replace(/^https?:\/\//i, '')}
          </p>
        </div>
      </button>

      {/* Right: Prominent Copy Link & Share Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap"
          title={t('লিংক কপি করুন', 'Copy Link')}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          ) : (
            <Copy className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{copied ? t('কপি ✓', 'Copied') : t('কপি', 'Copy')}</span>
        </button>
        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-gray-950 text-[11px] sm:text-xs font-black shadow-2xs transition-colors active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t('শেয়ার করুন', 'Share')}</span>
        </button>
      </div>
    </div>
  );
};
