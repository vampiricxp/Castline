import { useMemo, useState } from 'react';
import { AlignLeft, ArrowLeft, Calendar, Clock, Loader2, Users, X } from 'lucide-react';
import { Character } from '../types';
import { Avatar } from './Avatar';

interface CreateActivityModalProps {
  open: boolean;
  day: number;
  characters: Character[];
  initialTitle?: string;
  initialCharacterId?: string;
  isRunning: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    characterIds: string[];
    timeLabel: string;
  }) => Promise<void>;
}

const TIME_OPTIONS = ['8 am', '11 am', '2 pm', '5 pm', '8 pm', '11 pm', '2 am'];

export function CreateActivityModal({
  open,
  day,
  characters,
  initialTitle = '',
  initialCharacterId,
  isRunning,
  onClose,
  onSubmit,
}: CreateActivityModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(initialCharacterId ? [initialCharacterId] : []);
  const [charSearch, setCharSearch] = useState('');
  const [timeLabel, setTimeLabel] = useState('11 am');

  const suggestions = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    return characters.filter((c) => {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q);
    });
  }, [characters, charSearch]);

  if (!open) return null;

  const toggleChar = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || selectedIds.length === 0 || isRunning) return;
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      characterIds: selectedIds,
      timeLabel,
    });
    setTitle('');
    setDescription('');
    setSelectedIds([]);
    setCharSearch('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Create Activity"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg bg-[#111215] sm:rounded-2xl border-0 sm:border border-zinc-800 flex flex-col overflow-hidden text-zinc-100 animate-enter"
      >
        {/* Status AI style header */}
        <div className="px-4 py-3.5 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 rounded-lg text-zinc-300 hover:bg-zinc-800 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display font-semibold text-[16px] text-white">Create Activity</h2>
          <button
            type="submit"
            disabled={!title.trim() || selectedIds.length === 0 || isRunning}
            className="px-4 py-1.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {isRunning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Create
          </button>
        </div>

        {/* Body matching Status AI layout */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
          {/* Title */}
          <div className="flex items-start gap-3.5">
            <Calendar className="w-5 h-5 text-zinc-400 mt-3 shrink-0" />
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Activity title (e.g., Late-night coffee run)"
              maxLength={120}
              className="flex-1 min-w-0 px-4 py-3 rounded-xl bg-[#1A1C21] border border-zinc-700 focus:border-[#3898FF] text-[15px] text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Add characters */}
          <div className="flex items-start gap-3.5">
            <Users className="w-5 h-5 text-zinc-400 mt-3 shrink-0" />
            <div className="flex-1 min-w-0 space-y-3">
              <div className="px-3.5 py-2.5 rounded-xl bg-[#1A1C21] border border-zinc-800 focus-within:border-[#3898FF] transition-colors">
                {selectedIds.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {selectedIds.map((id) => {
                      const c = characters.find((item) => item.id === id);
                      if (!c) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleChar(id)}
                          className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-[#3898FF]/20 text-[#3898FF] text-[12.5px] font-medium"
                        >
                          <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="xs" className="w-5 h-5 text-[9px]" />
                          <span>{c.name.split(' ')[0]}</span>
                          <X className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="text"
                  value={charSearch}
                  onChange={(e) => setCharSearch(e.target.value)}
                  placeholder="Add characters..."
                  className="w-full bg-transparent text-[14.5px] text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="text-[12px] text-zinc-400 mb-2">Suggestions</div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {suggestions.map((c) => {
                    const selected = selectedIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleChar(c.id)}
                        className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          selected
                            ? 'bg-white text-zinc-900 border-white'
                            : 'bg-[#1A1C21] text-zinc-200 border-zinc-700/80 hover:border-zinc-500'
                        }`}
                      >
                        <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="xs" className="w-6 h-6 text-[10px]" />
                        <span>{c.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-center gap-3.5">
            <Clock className="w-5 h-5 text-zinc-400 shrink-0" />
            <div className="flex-1 flex items-center justify-between px-4 py-3 rounded-xl bg-[#1A1C21] border border-zinc-800">
              <span className="text-[14.5px] text-white font-medium">Today (Day {day})</span>
              <select
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                aria-label="Activity time"
                className="bg-transparent text-[14px] text-zinc-300 focus:outline-none cursor-pointer"
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t} className="bg-[#1A1C21] text-white">
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="flex items-start gap-3.5">
            <AlignLeft className="w-5 h-5 text-zinc-400 mt-3 shrink-0" />
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={600}
              placeholder="Add description (what happens, vibe, location, or any chaos you want to spark)..."
              className="flex-1 min-w-0 px-4 py-3 rounded-xl bg-[#1A1C21] border border-zinc-800 focus:border-[#3898FF] text-[14.5px] text-white placeholder:text-zinc-500 focus:outline-none resize-none transition-colors"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
