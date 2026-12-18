import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Loader2, Plus, Search, X } from 'lucide-react';
import { STATUS_FANDOMS } from '../data/fandoms';
import { FandomCharacterSuggestion, requestFandomCharacters } from '../services/api';
import { getInitials, pickAccent } from '../utils/format';

interface FandomPickerModalProps {
  open: boolean;
  selectedFandoms: string[];
  existingCharacterNames: string[];
  onSaveFandoms: (fandoms: string[]) => void;
  onAddCharacter: (char: FandomCharacterSuggestion, openChatImmediately?: boolean) => void;
  onClose: () => void;
}

export function FandomPickerModal({
  open,
  selectedFandoms,
  existingCharacterNames,
  onSaveFandoms,
  onAddCharacter,
  onClose,
}: FandomPickerModalProps) {
  const [search, setSearch] = useState('');
  const [picks, setPicks] = useState<string[]>(selectedFandoms);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FandomCharacterSuggestion[]>([]);
  const [addedHandles, setAddedHandles] = useState<Set<string>>(new Set());

  const filteredPopular = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STATUS_FANDOMS.filter(
      (f) => f.category === 'popular' && (!q || f.label.toLowerCase().includes(q))
    );
  }, [search]);

  const filteredOther = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STATUS_FANDOMS.filter(
      (f) => f.category === 'other' && (!q || f.label.toLowerCase().includes(q))
    );
  }, [search]);

  if (!open) return null;

  const toggleFandom = (label: string) => {
    setPicks((prev) => {
      if (prev.includes(label)) return prev.filter((x) => x !== label);
      if (prev.length >= 10) return prev;
      return [...prev, label];
    });
  };

  const handleFindCharacters = async () => {
    const active = picks.length > 0 ? picks : search.trim() ? [search.trim()] : [];
    if (active.length === 0) return;
    onSaveFandoms(picks);
    setLoading(true);
    setError(null);
    try {
      const data = await requestFandomCharacters({
        fandoms: active,
        existingNames: existingCharacterNames,
        customSearch: search.trim() || undefined,
      });
      setResults(Array.isArray(data.characters) ? data.characters : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch canon characters.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (c: FandomCharacterSuggestion, openChat = false) => {
    onAddCharacter(c, openChat);
    setAddedHandles((prev) => new Set(prev).add(c.handle));
    if (openChat) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="What fandoms are you into?"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-[88vh] sm:max-w-2xl bg-[#111215] sm:rounded-2xl border-0 sm:border border-zinc-800 flex flex-col overflow-hidden text-zinc-100 animate-enter"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={results.length > 0 ? () => setResults([]) : onClose}
            className="p-2 -ml-2 rounded-lg text-zinc-300 hover:bg-zinc-800"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h2 className="font-display font-bold text-[16px] text-white">
              {results.length > 0 ? 'Canon Characters for You' : 'What fandoms are you into?'}
            </h2>
            {results.length === 0 && (
              <p className="text-[12px] text-zinc-400">{picks.length} of 10 fandoms picked</p>
            )}
          </div>
          <button type="button" onClick={onClose} className="p-2 -mr-2 text-zinc-400 hover:text-white" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {results.length === 0 ? (
          <>
            {/* Search bar */}
            <div className="px-4 pt-4 pb-2 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search for fandoms (or type any custom fandom)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#1A1C21] border border-zinc-700/80 text-[14px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#3898FF]"
                />
              </div>
              {search.trim() && !STATUS_FANDOMS.some((f) => f.label.toLowerCase() === search.trim().toLowerCase()) && (
                <button
                  type="button"
                  onClick={() => {
                    toggleFandom(search.trim());
                    setSearch('');
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#3898FF] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add custom fandom "{search.trim()}"
                </button>
              )}
            </div>

            {/* Fandom grid */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5">
              {filteredPopular.length > 0 && (
                <div>
                  <div className="text-[12.5px] font-medium text-zinc-400 text-center mb-3">
                    Popular fandoms
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {filteredPopular.map((f) => {
                      const active = picks.includes(f.label);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFandom(f.label)}
                          className={`px-3.5 py-2 rounded-full text-[13.5px] font-medium transition-colors border ${
                            active
                              ? 'bg-white text-zinc-900 border-white'
                              : 'bg-[#1A1C21] text-zinc-200 border-zinc-700/80 hover:border-zinc-500'
                          }`}
                        >
                          <span className="mr-1.5">{f.emoji}</span>
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredOther.length > 0 && (
                <div>
                  <div className="text-[12.5px] font-medium text-zinc-400 text-center mb-3">
                    More fandoms
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {filteredOther.map((f) => {
                      const active = picks.includes(f.label);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFandom(f.label)}
                          className={`px-3.5 py-2 rounded-full text-[13.5px] font-medium transition-colors border ${
                            active
                              ? 'bg-white text-zinc-900 border-white'
                              : 'bg-[#1A1C21] text-zinc-200 border-zinc-700/80 hover:border-zinc-500'
                          }`}
                        >
                          <span className="mr-1.5">{f.emoji}</span>
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <p className="text-center text-[13px] text-rose-400">{error}</p>
              )}
            </div>

            {/* Selected footer */}
            <div className="px-4 py-3.5 border-t border-zinc-800 bg-[#14161B] space-y-3 shrink-0">
              {picks.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[12px] text-zinc-400 shrink-0">Selected</span>
                  {picks.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleFandom(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 text-zinc-100 text-[12px] whitespace-nowrap shrink-0 hover:bg-zinc-700"
                    >
                      <span>{p}</span>
                      <X className="w-3 h-3 text-zinc-400" />
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={loading || (picks.length === 0 && !search.trim())}
                onClick={() => void handleFindCharacters()}
                className="w-full py-3 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-white font-semibold text-[14.5px] inline-flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Finding canon characters...
                  </>
                ) : (
                  'Get Canon Characters'
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <p className="text-[13px] text-zinc-400">
              Tap to add any canon-accurate character directly into your world. They’ll keep their real lore, voice, and can text you first!
            </p>
            {results.map((c, idx) => {
              const added = addedHandles.has(c.handle);
              return (
                <div key={`${c.handle}-${idx}`} className="p-4 rounded-xl bg-[#1A1C21] border border-zinc-800 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-full ${pickAccent(idx)} text-white font-display font-semibold flex items-center justify-center shrink-0`}
                      >
                        {getInitials(c.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-[15px] text-white truncate">
                          {c.name}
                        </div>
                        <div className="text-[12.5px] text-zinc-400 truncate">
                          @{c.handle} · {c.fandom} · {c.role}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[13.5px] text-zinc-300 leading-snug">{c.bio}</p>
                  <p className="text-[12.5px] text-zinc-400 leading-snug">
                    <span className="text-zinc-300 font-medium">Canon voice:</span> {c.textingStyle}
                  </p>
                  {c.openingDm && (
                    <p className="text-[12.5px] text-zinc-300 italic bg-zinc-900/70 px-3 py-2 rounded-lg border border-zinc-800">
                      First DM: “{c.openingDm}”
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    {added ? (
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-400">
                        <Check className="w-4 h-4" />
                        Added to cast
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAdd(c, false)}
                          className="px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-[13px] font-medium transition-colors"
                        >
                          Add to Cast
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdd(c, true)}
                          className="px-3.5 py-1.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-medium transition-colors"
                        >
                          Add & Chat Now
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => void handleFindCharacters()}
              disabled={loading}
              className="w-full py-2.5 rounded-full border border-zinc-700 text-zinc-200 hover:bg-zinc-800 text-[13.5px] font-medium inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Show 6 More Characters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
