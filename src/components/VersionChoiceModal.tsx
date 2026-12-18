import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { ContentRating } from '../types';

interface VersionChoiceModalProps {
  open: boolean;
  onSelect: (rating: ContentRating) => void;
}

export function VersionChoiceModal({ open, onSelect }: VersionChoiceModalProps) {
  const [confirming18, setConfirming18] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your Castline version"
    >
      <div className="w-full max-w-[500px] rounded-2xl bg-white dark:bg-[#16181D] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-enter">
        <div className="px-6 pt-6 pb-4 text-center">
          <h2 className="font-display font-bold text-[22px] text-zinc-900 dark:text-white tracking-tight">
            Choose your version
          </h2>
          <p className="mt-1.5 text-[14px] text-zinc-600 dark:text-zinc-400">
            Pick the vibe for your timeline, drama, and DMs. You can switch anytime in the feed header or settings.
          </p>
        </div>

        <div className="px-6 pb-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Family Friendly */}
            <button
              type="button"
              onClick={() => onSelect('safe')}
              className="text-left p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/12 transition-colors flex flex-col gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-[15px] text-zinc-900 dark:text-white">
                  Family Friendly
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  All ages. Clean, fun fandom posts and chats with no swearing, alcohol, or mature themes.
                </p>
              </div>
              <span className="mt-auto pt-2 text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                Choose Family Friendly →
              </span>
            </button>

            {/* 18+ Version */}
            <button
              type="button"
              onClick={() => setConfirming18(true)}
              className={`text-left p-4 rounded-xl border transition-colors flex flex-col gap-2 ${
                confirming18
                  ? 'border-amber-500 bg-amber-500/15'
                  : 'border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/12'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-[15px] text-zinc-900 dark:text-white">
                  18+ Version
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Bold flirting, suggestive fade-to-black romance, nightlife, sharper banter, and adult language. Non-explicit.
                </p>
              </div>
              <span className="mt-auto pt-2 text-[12.5px] font-semibold text-amber-600 dark:text-amber-400">
                Choose 18+ Version →
              </span>
            </button>
          </div>

          {confirming18 && (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[12.5px] text-amber-900 dark:text-amber-200 leading-snug">
                Please confirm you are <strong>18 or older</strong> to turn on the 18+ version.
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelect('mature')}
                  className="px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-black text-[12.5px] font-semibold whitespace-nowrap"
                >
                  Yes, I’m 18+
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming18(false)}
                  className="px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-[11.5px] text-zinc-500 dark:text-zinc-500 pt-1">
            You can also switch to Standard (13+) or mute specific words inside Content Filter settings.
          </p>
        </div>
      </div>
    </div>
  );
}
