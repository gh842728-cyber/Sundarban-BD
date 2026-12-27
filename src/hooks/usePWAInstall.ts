import { useState, useEffect, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type WindowWithPrompt = Window & {
  __sundarbanInstallPrompt?: BeforeInstallPromptEvent | null;
};

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window !== 'undefined') {
      return (window as WindowWithPrompt).__sundarbanInstallPrompt || null;
    }
    return null;
  });
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstallable, setIsInstallable] = useState(() => {
    if (typeof window !== 'undefined') {
      return Boolean((window as WindowWithPrompt).__sundarbanInstallPrompt);
    }
    return false;
  });
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [chromeIntentUrl, setChromeIntentUrl] = useState('');
  const [isInIframe, setIsInIframe] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    const checkInstalled = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
        document.referrer.includes('android-app://');
      setIsInstalled(isStandalone);
    };

    checkInstalled();

    try {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('install') === '1') {
        const alreadyStandalone =
          window.matchMedia('(display-mode: standalone)').matches ||
          (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
        if (!alreadyStandalone) {
          setShowGuideModal(true);
        }
        searchParams.delete('install');
        const cleanedSearch = searchParams.toString();
        const nextUrl =
          window.location.pathname +
          (cleanedSearch ? `?${cleanedSearch}` : '') +
          window.location.hash;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {}

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice =
      /iphone|ipad|ipod/.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroidDevice = /android/.test(userAgent);
    const inApp = /fban|fbav|fb_iab|fbios|messenger|instagram|whatsapp|micromessenger|line\/|twitter|tiktok|bytedancewebview|snapchat/.test(
      userAgent
    );
    setIsIOS(isIosDevice);
    setIsAndroid(isAndroidDevice);
    setIsInAppBrowser(inApp);
    try {
      const host = window.location.host;
      const pathname = window.location.pathname || '/';
      const safePath = pathname.startsWith('/') ? pathname : `/${pathname}`;
      const targetSearch = '?install=1';
      setChromeIntentUrl(
        `intent://${host}${safePath}${targetSearch}#Intent;scheme=https;package=com.android.chrome;end`
      );
    } catch {}

    const syncGlobalPrompt = () => {
      const promptEvent = (window as WindowWithPrompt).__sundarbanInstallPrompt;
      if (promptEvent) {
        setDeferredPrompt(promptEvent);
        setIsInstallable(true);
      }
    };

    syncGlobalPrompt();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as WindowWithPrompt).__sundarbanInstallPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      (window as WindowWithPrompt).__sundarbanInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstallable(false);
      setIsInstalled(true);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('sundarban-pwa-prompt-ready', syncGlobalPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('sundarban-pwa-prompt-ready', syncGlobalPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    const activePrompt =
      deferredPrompt || (typeof window !== 'undefined' ? (window as WindowWithPrompt).__sundarbanInstallPrompt : null);

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choiceResult = await activePrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          (window as WindowWithPrompt).__sundarbanInstallPrompt = null;
          setIsInstalled(true);
          setDeferredPrompt(null);
          setIsInstallable(false);
          setShowGuideModal(false);
        }
      } catch (err) {
        console.warn('PWA install prompt error:', err);
        setShowGuideModal(true);
      }
    } else {
      setShowGuideModal(true);
    }
  }, [deferredPrompt]);

  return {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    chromeIntentUrl,
    isInIframe,
    showGuideModal,
    setShowGuideModal,
    install,
  };
}
