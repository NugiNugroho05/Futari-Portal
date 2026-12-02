import React, { useEffect, useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PwaInstallBannerProps {
  isDark: boolean;
}

const DISMISS_STORAGE_KEY = 'pitifutari_pwa_banner_dismissed_v1';

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function isIosSafariBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIos && isSafari;
}

export const PwaInstallBanner: React.FC<PwaInstallBannerProps> = ({ isDark }) => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    isRunningStandalone()
  );
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showIosGuide, setShowIosGuide] = useState<boolean>(false);
  const [isInstalling, setIsInstalling] = useState<boolean>(false);

  const isIosSafari = isIosSafariBrowser();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Hide completely when already installed / running in standalone or user dismissed
  if (isInstalled || isDismissed) return null;

  // Show only on mobile (< 768px) when either Android install prompt is ready OR user is on iOS Safari
  const canShowAndroidInstall = Boolean(deferredPrompt);
  if (!canShowAndroidInstall && !isIosSafari) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      setIsInstalling(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
      } finally {
        setIsInstalling(false);
      }
      return;
    }

    if (isIosSafari) {
      setShowIosGuide((prev) => !prev);
    }
  };

  return (
    <div
      data-testid="pwa-install-banner"
      className="no-print md:hidden fixed bottom-3 left-3 right-3 z-40"
    >
      <div
        className={`rounded-2xl border p-3 shadow-2xl backdrop-blur-md transition-all ${
          isDark
            ? 'bg-slate-900/95 border-[#00B4D8]/40 text-slate-100'
            : 'bg-white/95 border-sky-300 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="PitiFutari"
            className="w-10 h-10 rounded-xl shrink-0 border border-slate-700/50"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold font-display truncate">
              Install Aplikasi PitiFutari
            </p>
            <p
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {canShowAndroidInstall
                ? 'Akses cepat & auto-update di layar utama HP'
                : 'Pasang di Home Screen iPhone via Safari'}
            </p>
          </div>

          <button
            type="button"
            disabled={isInstalling}
            onClick={handleInstallClick}
            data-testid="pwa-install-action-btn"
            className="px-3 py-2 rounded-xl text-[11px] font-bold text-white bg-gradient-to-r from-[#0277BD] to-[#00B4D8] hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer"
          >
            {canShowAndroidInstall ? (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>{isInstalling ? 'Memasang...' : 'Install'}</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5" />
                <span>Cara Install</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label="Tutup banner install aplikasi"
            onClick={handleDismiss}
            className={`p-1.5 rounded-lg shrink-0 cursor-pointer ${
              isDark
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIosSafari && showIosGuide && (
          <div
            data-testid="ios-pwa-install-guide"
            className={`mt-2.5 pt-2.5 border-t text-[11px] leading-relaxed flex items-start gap-2 ${
              isDark
                ? 'border-slate-800 text-slate-300'
                : 'border-slate-200 text-slate-700'
            }`}
          >
            <Share className="w-4 h-4 text-[#00B4D8] shrink-0 mt-0.5" />
            <span>
              Ketuk ikon <strong>Share</strong> (kotak panah ke atas) di bar
              bawah Safari, lalu pilih <strong>Add to Home Screen</strong>{' '}
              (Tambah ke Layar Utama) untuk memasang{' '}
              <strong>PitiFutari</strong>.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
