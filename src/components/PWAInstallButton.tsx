import { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'sidebar' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    if (variant !== 'card') return null;
    return (
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="font-medium text-[15px] text-zinc-900 dark:text-white flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-emerald-500" />
            Android App
          </div>
          <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
            Installed and running in standalone app mode
          </div>
        </div>
        <span className="text-[13px] font-medium text-emerald-500 whitespace-nowrap shrink-0">
          Installed
        </span>
      </div>
    );
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const inIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <>
      {variant === 'compact' && (
        <button
          type="button"
          onClick={() => void handleAction()}
          title="Install Castline Android App"
          aria-label="Install Castline App"
          className="h-8 px-2.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>App</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => void handleAction()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#3898FF] hover:bg-[#3898FF]/10 transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{isInstallable ? 'Install App' : 'Get Android App'}</span>
        </button>
      )}

      {variant === 'card' && (
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-medium text-[15px] text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#3898FF]" />
              Android App
            </div>
            <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
              {isInstallable
                ? 'Ready to install directly to your home screen'
                : 'Add Castline to your Android home screen as a full-screen app'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleAction()}
            className="px-4 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {isInstallable ? 'Install App' : 'Install Guide'}
          </button>
        </div>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Install Castline App"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#16181D] border-t sm:border border-zinc-200 dark:border-zinc-800 p-5 pb-7 sm:pb-5 shadow-2xl animate-enter"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-4" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Castline icon"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h3 className="font-display font-bold text-[17px] text-zinc-900 dark:text-white leading-tight">
                    {isIOS ? 'Install on iPhone / iPad' : 'Install Castline on Android'}
                  </h3>
                  <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                    Full-screen app with home screen icon
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="w-9 h-9 -mr-1 -mt-1 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-[13.5px] text-zinc-700 dark:text-zinc-300">
                <li>1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>3. Tap <strong>Add</strong> to launch Castline like a native app.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-[13.5px] text-zinc-700 dark:text-zinc-300">
                {inIframe && (
                  <li>
                    1. Open the app URL directly in <strong>Chrome for Android</strong> (outside the preview frame).
                  </li>
                )}
                <li>
                  {inIframe ? '2.' : '1.'} Tap Chrome&apos;s <strong>⋮ menu</strong> in the top-right corner.
                </li>
                <li>
                  {inIframe ? '3.' : '2.'} Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm.
                </li>
                {!isAndroid && (
                  <li className="text-[12.5px] text-zinc-500 dark:text-zinc-400 pt-1">
                    Or open this link on your Android phone in Chrome to install it as an app.
                  </li>
                )}
              </ol>
            )}

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="flex-1 h-11 rounded-xl border border-zinc-200 dark:border-zinc-700 text-[13px] font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copiedUrl ? 'Link Copied' : 'Copy App Link'}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex-1 h-11 rounded-xl bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-semibold whitespace-nowrap"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
