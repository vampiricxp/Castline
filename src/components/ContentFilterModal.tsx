import { useState } from 'react';
import { Check, EyeOff, Plus, Shield, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { ContentRating } from '../types';
import { CONTENT_RATING_OPTIONS } from '../utils/contentFilter';

interface ContentFilterModalProps {
  open: boolean;
  contentFilter: ContentRating;
  hideSensitivePosts: boolean;
  mutedWords: string[];
  onClose: () => void;
  onChangeRating: (rating: ContentRating) => void;
  onToggleHideSensitive: () => void;
  onUpdateMutedWords: (words: string[]) => void;
}

export function ContentFilterModal({
  open,
  contentFilter,
  hideSensitivePosts,
  mutedWords,
  onClose,
  onChangeRating,
  onToggleHideSensitive,
  onUpdateMutedWords,
}: ContentFilterModalProps) {
  const [pendingMatureConfirm, setPendingMatureConfirm] = useState(false);
  const [wordInput, setWordInput] = useState('');

  if (!open) return null;

  const handleSelectRating = (rating: ContentRating) => {
    if (rating === 'mature' && contentFilter !== 'mature') {
      setPendingMatureConfirm(true);
      return;
    }
    setPendingMatureConfirm(false);
    onChangeRating(rating);
  };

  const confirmMature = () => {
    setPendingMatureConfirm(false);
    onChangeRating('mature');
  };

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = wordInput.trim();
    if (!clean) return;
    if (mutedWords.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      setWordInput('');
      return;
    }
    onUpdateMutedWords([...mutedWords, clean].slice(0, 50));
    setWordInput('');
  };

  const handleRemoveWord = (word: string) => {
    onUpdateMutedWords(mutedWords.filter((w) => w !== word));
  };

  const renderIcon = (id: ContentRating) => {
    if (id === 'safe') return <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />;
    if (id === 'mature') return <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />;
    return <Shield className="w-4 h-4 text-[#3898FF] shrink-0" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="18+ and Content Filter"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#16181D] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-enter"
      >
        <div className="px-4 py-3.5 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#3898FF]" />
            <h2 className="font-display font-bold text-[16px] text-zinc-900 dark:text-white">
              18+ & Content Filter
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 -mr-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto">
          {/* Rating selector */}
          <div className="space-y-2.5">
            <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
              Age & drama rating
            </div>
            <div className="space-y-2">
              {CONTENT_RATING_OPTIONS.map((opt) => {
                const active = contentFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectRating(opt.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      active
                        ? 'border-[#3898FF] bg-[#3898FF]/10'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {renderIcon(opt.id)}
                        <span className="font-semibold text-[14px] text-zinc-900 dark:text-white">
                          {opt.title}
                        </span>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#3898FF] shrink-0" />}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {pendingMatureConfirm && (
              <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-2.5">
                <div className="text-[13px] font-semibold text-amber-800 dark:text-amber-300">
                  Confirm you are 18 or older
                </div>
                <p className="text-[12.5px] leading-relaxed text-amber-900/80 dark:text-amber-200/80">
                  Mature mode allows edgier drama, nightlife, mild profanity, and romantic tension. Explicit sexual content remains blocked.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={confirmMature}
                    className="px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-black text-[12.5px] font-semibold transition-colors"
                  >
                    I am 18+ · Turn on
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingMatureConfirm(false)}
                    className="px-3.5 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sensitive blur toggle */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-medium text-[14px] text-zinc-900 dark:text-white">
                <EyeOff className="w-4 h-4 text-zinc-500" />
                Hide sensitive & 18+ posts
              </div>
              <p className="mt-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                Blur flagged posts on the timeline until you tap to reveal them (active in Safe & 13+ modes).
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleHideSensitive}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold shrink-0 transition-colors ${
                hideSensitivePosts
                  ? 'bg-[#3898FF] text-white'
                  : 'border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {hideSensitivePosts ? 'On' : 'Off'}
            </button>
          </div>

          {/* Muted words */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div>
              <div className="font-medium text-[14px] text-zinc-900 dark:text-white">
                Muted words & hashtags
              </div>
              <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                Any post matching these words will be hidden behind a warning card.
              </p>
            </div>
            <form onSubmit={handleAddWord} className="flex items-center gap-2">
              <input
                type="text"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="Add word or #tag to mute..."
                maxLength={40}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#3898FF]"
              />
              <button
                type="submit"
                disabled={!wordInput.trim()}
                className="px-3 py-2 rounded-lg bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-white text-[13px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
            {mutedWords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {mutedWords.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => handleRemoveWord(word)}
                    title={`Unmute "${word}"`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[12px] text-zinc-700 dark:text-zinc-200 hover:bg-rose-500/15 hover:text-rose-500 transition-colors"
                  >
                    <span>{word}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-[13px] font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
