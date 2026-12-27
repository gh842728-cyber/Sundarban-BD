/**
 * High-reliability Mobile & Web Dual-Engine Notification Alert Sound
 * Engine 1: HTML5 Audio playing /order-alert.wav
 * Engine 2: Web Audio API Oscillator Multi-harmonic Chime
 * Engine 3: Navigator Haptic Vibration pattern
 */

let sharedAudioContext: AudioContext | null = null;
let ringInterval: any = null;

// Auto-unlock AudioContext & HTML5 Audio on first touch/click anywhere on page
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    try {
      if (!sharedAudioContext) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          sharedAudioContext = new AudioCtx();
        }
      }
      if (sharedAudioContext && sharedAudioContext.state === 'suspended') {
        sharedAudioContext.resume().catch(() => {});
      }

      // Pre-warm HTML5 audio element silently
      const warmAudio = new Audio('/order-alert.wav');
      warmAudio.volume = 0.01;
      warmAudio.play().then(() => {
        warmAudio.pause();
        warmAudio.currentTime = 0;
      }).catch(() => {});
    } catch {}

    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
  };

  window.addEventListener('click', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
}

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedAudioContext) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        sharedAudioContext = new AudioCtx();
      }
    }
    if (sharedAudioContext && sharedAudioContext.state === 'suspended') {
      sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Play high-volume order chime through all available audio engines
 */
export function playOrderAlertSound() {
  try {
    // 1. Mobile phone strong vibration pattern
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([400, 150, 400, 150, 600]);
      } catch {}
    }

    // 2. Engine 1: HTML5 Audio element
    try {
      const html5Audio = new Audio('/order-alert.wav');
      html5Audio.volume = 1.0;
      const playPromise = html5Audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Fallback to Web Audio synthesizer if browser blocked HTML5 audio
          playSynthesizerChime();
        });
      }
    } catch {
      playSynthesizerChime();
    }

    // 3. Engine 2: Web Audio Synthesizer simultaneously for maximum loudness & cross-browser coverage
    playSynthesizerChime();
  } catch (err) {
    console.warn('Audio alert error:', err);
  }
}

function playSynthesizerChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Tone 1: High D5 (587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.6, now + 0.03);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.55);

    // Tone 2: Bright A5 (880 Hz) chime
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.18);
    gain2.gain.setValueAtTime(0, now + 0.18);
    gain2.gain.linearRampToValueAtTime(0.7, now + 0.22);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.95);

    // Tone 3: Harmonic sparkle D6 (1174.66 Hz)
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(1174.66, now + 0.35);
    gain3.gain.setValueAtTime(0, now + 0.35);
    gain3.gain.linearRampToValueAtTime(0.6, now + 0.38);
    gain3.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.35);
    osc3.stop(now + 1.4);
  } catch {}
}

/**
 * Loops the alert sound every 5 seconds until stopped (e.g. while incoming order is unreviewed)
 */
export function startOrderRingLoop() {
  stopOrderRingLoop();
  playOrderAlertSound();
  ringInterval = setInterval(() => {
    playOrderAlertSound();
  }, 4500);
}

export function stopOrderRingLoop() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
}

/**
 * Register network-only + notification Service Worker
 */
export async function registerNotificationSW(): Promise<ServiceWorkerRegistration | null> {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return reg;
  } catch {
    return null;
  }
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (document.readyState === 'complete') {
    registerNotificationSW().catch(() => {});
  } else {
    window.addEventListener('load', () => {
      registerNotificationSW().catch(() => {});
    });
  }
}

export function getNotificationPermissionStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/**
 * Request notification permission from user & ensure SW is registered
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await registerNotificationSW();
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const res = await Notification.requestPermission();
      return res === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Triggers Service Worker / browser notification if permission is granted
 */
export function showBrowserNotification(title: string, options?: NotificationOptions) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const notifOptions: NotificationOptions = {
      icon: '/pwa-192x192.png?v=20261227',
      badge: '/pwa-192x192.png?v=20261227',
      requireInteraction: true,
      data: { url: '/#admin' },
      ...options,
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg && reg.showNotification) {
            return reg.showNotification(title, notifOptions);
          }
          new Notification(title, notifOptions);
        })
        .catch(() => {
          try {
            new Notification(title, notifOptions);
          } catch {}
        });
    } else {
      new Notification(title, notifOptions);
    }
  } catch (err) {
    console.warn('Browser notification notice:', err);
  }
}
