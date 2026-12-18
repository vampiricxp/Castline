import { useRef, useState } from 'react';
import { Check, Download, ImagePlus, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { World } from '../types';
import { formatCompact } from '../utils/format';
import { compressScreenshotFile, PreparedScreenshot } from '../utils/image';

export interface StatusImportPayload {
  rawText: string;
  images: Array<{ mimeType: string; data: string }>;
  mode: 'new' | 'merge';
}

interface WorldsViewProps {
  worlds: World[];
  activeWorldId: string;
  isGeneratingWorld: boolean;
  isImportingWorld: boolean;
  worldError: string | null;
  onSelectWorld: (worldId: string) => void;
  onGenerateWorld: (prompt: string) => Promise<void>;
  onImportStatusWorld: (payload: StatusImportPayload) => Promise<void>;
  onOpenFandomPicker: () => void;
  onDeleteWorld: (worldId: string) => void;
}

const WORLD_IDEAS = [
  'K-pop idol trainees surviving debut rumors & shipping wars',
  'Jujutsu Kaisen modern university AU with chaos in the group chat',
  'Formula 1 paddock rivalry between rookie teammates',
  'Harry Potter Marauders era campus gossip feed',
];

const STATUS_TEMPLATE = `World: (name / fandom / setting)
Day: 22
Persona: Your Name (@handle), 49K followers, Level 12
Main Goal: (your current goal)
Stats: Humor 72, Aura 65, Drama 54, Charisma 68

Characters:
- Name (@handle) | Fandom | Role | 71.7% Secret lovers
  Bio:
  Personality / canon voice:
  Currently feeling:
  Memories: (key events, inside jokes, secrets)

Recent Posts & Drama:
- GMZ (@gmz): ...
- Character: ...

Past DMs (paste word-for-word):
[DM with Name]
Name: ...
Me: ...

Activities:
- Day 22 (11 am) Title: what happened`;

export function WorldsView({
  worlds,
  activeWorldId,
  isGeneratingWorld,
  isImportingWorld,
  worldError,
  onSelectWorld,
  onGenerateWorld,
  onImportStatusWorld,
  onOpenFandomPicker,
  onDeleteWorld,
}: WorldsViewProps) {
  const [mode, setMode] = useState<'import' | 'create'>('import');
  const [importTarget, setImportTarget] = useState<'new' | 'merge'>('new');
  const [importText, setImportText] = useState('');
  const [screenshots, setScreenshots] = useState<PreparedScreenshot[]>([]);
  const [shotError, setShotError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const shotInputRef = useRef<HTMLInputElement | null>(null);

  const activeWorld = worlds.find((w) => w.id === activeWorldId) ?? worlds[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isGeneratingWorld) return;
    await onGenerateWorld(trimmed);
    setPrompt('');
  };

  const handleAddScreenshots = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setShotError(null);

    const remaining = 8 - screenshots.length;
    if (remaining <= 0) {
      setShotError('You can attach up to 8 screenshots per import. Use Merge afterwards to add more.');
      return;
    }

    try {
      const prepared: PreparedScreenshot[] = [];
      for (const file of files.slice(0, remaining)) {
        prepared.push(await compressScreenshotFile(file));
      }
      setScreenshots((prev) => [...prev, ...prepared].slice(0, 8));
    } catch (err) {
      setShotError(err instanceof Error ? err.message : 'Could not process screenshot.');
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = importText.trim();
    if ((!trimmed && screenshots.length === 0) || isImportingWorld) return;
    await onImportStatusWorld({
      rawText: trimmed,
      images: screenshots.map((s) => ({ mimeType: s.mimeType, data: s.data })),
      mode: importTarget,
    });
    setImportText('');
    setScreenshots([]);
    setShotError(null);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-[44px] lg:top-0 z-20 px-4 sm:px-5 py-3 bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[19px] text-zinc-900 dark:text-white leading-tight">
            Worlds
          </h1>
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            Transfer from Status AI, pick fandoms, or build a new world
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFandomPicker}
          className="px-3.5 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Fandoms
        </button>
      </header>

      {/* Mode Switcher */}
      <div className="px-4 sm:px-5 pt-4 flex gap-2 border-b border-zinc-200 dark:border-zinc-800/80">
        <button
          type="button"
          onClick={() => setMode('import')}
          className={`px-4 py-2.5 text-[14px] font-semibold relative transition-colors whitespace-nowrap ${
            mode === 'import'
              ? 'text-zinc-900 dark:text-white'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          Import from Status AI
          {mode === 'import' && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#3898FF] rounded-full" />}
        </button>
        <button
          type="button"
          onClick={() => setMode('create')}
          className={`px-4 py-2.5 text-[14px] font-semibold relative transition-colors whitespace-nowrap ${
            mode === 'create'
              ? 'text-zinc-900 dark:text-white'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          Create New World
          {mode === 'create' && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#3898FF] rounded-full" />}
        </button>
      </div>

      {/* Import / Create Form */}
      <section className="px-4 sm:px-5 py-5 border-b border-zinc-200 dark:border-zinc-800/80">
        {mode === 'import' ? (
          <form onSubmit={handleImport} className="space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-[16px] text-zinc-900 dark:text-white">
                  Transfer your entire Status AI world
                </h2>
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400 leading-relaxed mt-0.5">
                  Paste anything—world lore, characters, relationship %, memories, posts, activities, and full past DM chats—or upload up to 8 Status AI screenshots. Right after import, you can attach each character&apos;s exact profile picture.
                </p>
              </div>
            </div>

            {/* New vs Merge toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setImportTarget('new')}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors ${
                  importTarget === 'new'
                    ? 'bg-[#3898FF] text-white border-[#3898FF]'
                    : 'bg-white dark:bg-[#1A1C21] text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                Create new world
              </button>
              {activeWorld && (
                <button
                  type="button"
                  onClick={() => setImportTarget('merge')}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors truncate max-w-[260px] ${
                    importTarget === 'merge'
                      ? 'bg-[#3898FF] text-white border-[#3898FF]'
                      : 'bg-white dark:bg-[#1A1C21] text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  Merge into &ldquo;{activeWorld.name}&rdquo;
                </button>
              )}
            </div>

            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={8}
              maxLength={60000}
              placeholder={`Paste everything from your Status AI world in any format (messy notes are totally fine!):\n\n• World name, fandom, Day number, main goal & stats\n• Characters, @handles, relationship %, "Currently feeling", & memories\n• Past timeline posts, GMZ drama & replies\n• Past DM conversations word-for-word\n• Past activities & outcomes`}
              className="w-full p-3.5 text-[13.5px] leading-relaxed rounded-xl bg-white dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#3898FF] resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setImportText((prev) => (prev.trim() ? `${prev.trim()}\n\n${STATUS_TEMPLATE}` : STATUS_TEMPLATE))}
                  className="font-medium text-[#3898FF] hover:underline"
                >
                  Insert starter template
                </button>
                <button
                  type="button"
                  onClick={() => shotInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200 hover:text-[#3898FF] transition-colors"
                >
                  <ImagePlus className="w-4 h-4" />
                  Add screenshots ({screenshots.length}/8)
                </button>
                <input
                  ref={shotInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  onChange={handleAddScreenshots}
                  className="hidden"
                />
              </div>
              <span className="font-mono tabular-nums text-zinc-400">
                {importText.length.toLocaleString()}/60,000
              </span>
            </div>

            {shotError && <p className="text-[12.5px] text-rose-500">{shotError}</p>}

            {/* Screenshot previews */}
            {screenshots.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {screenshots.map((shot) => (
                  <div key={shot.id} className="relative w-16 h-20 rounded-xl overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-700 bg-zinc-900">
                    <img src={shot.previewUrl} alt={shot.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots((prev) => prev.filter((item) => item.id !== shot.id))}
                      aria-label={`Remove ${shot.name}`}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenFandomPicker}
                className="text-[13px] font-medium text-[#3898FF] hover:underline"
              >
                Or pick fandoms to add canon characters
              </button>
              <button
                type="submit"
                disabled={(!importText.trim() && screenshots.length === 0) || isImportingWorld}
                className="px-5 py-2.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-white text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isImportingWorld ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {importTarget === 'merge' ? 'Merging chats & lore...' : 'Transferring world...'}
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    {importTarget === 'merge' ? 'Merge into World' : 'Transfer World'}
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleGenerate} className="space-y-3">
            <h2 className="font-display font-semibold text-[16px] text-zinc-900 dark:text-white">
              Create a new fandom world
            </h2>
            <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
              Describe any fandom or crossover — Castline generates canon-accurate characters, a GMZ gossip feed, trends, and opening DMs.
            </p>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="e.g., A Jujutsu Kaisen & Genshin Impact modern university AU where everyone fights on the timeline..."
              className="w-full p-3.5 text-[14.5px] rounded-xl bg-white dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#3898FF] resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                {WORLD_IDEAS.slice(0, 2).map((idea, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(idea)}
                    className="text-[#3898FF] hover:underline"
                  >
                    {idx === 0 ? 'K-pop idols' : 'JJK modern AU'}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={!prompt.trim() || isGeneratingWorld}
                className="px-5 py-2.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-white text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isGeneratingWorld ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Building world...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Create World
                  </>
                )}
              </button>
            </div>
          </form>
        )}
        {worldError && (
          <p className="mt-3 text-[13px] text-rose-500">{worldError}</p>
        )}
      </section>

      {/* Active & Saved Worlds */}
      <section className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
        {worlds.map((w) => {
          const isActive = w.id === activeWorldId;
          const totalMsgs = w.threads.reduce((acc, t) => acc + t.messages.length, 0);
          return (
            <article key={w.id} className="px-4 sm:px-5 py-5">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-44 h-28 rounded-xl overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800 bg-zinc-900">
                  {w.bannerUrl ? (
                    <img
                      src={w.bannerUrl}
                      alt={w.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${w.bannerAccent} p-3 flex flex-col justify-between`}>
                      <span className="text-[11px] font-mono text-white/75">Day {w.day}</span>
                      <span className="font-display font-bold text-white text-[15px] leading-tight">
                        {w.name}
                      </span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-bold text-[17px] text-zinc-900 dark:text-white truncate">
                      {w.name}
                    </h3>
                    <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                      Day {w.day} · {w.genre} · {w.characters.length} cast · <span className="font-mono tabular-nums">{formatCompact(totalMsgs)}</span> msgs
                    </p>
                    <p className="mt-1.5 text-[13.5px] text-zinc-700 dark:text-zinc-300 leading-snug">
                      {w.tagline}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-500">
                        <Check className="w-4 h-4" />
                        Active world
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectWorld(w.id)}
                        className="px-4 py-1.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13px] font-semibold hover:opacity-90"
                      >
                        Enter World
                      </button>
                    )}

                    {worlds.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteWorld(w.id)}
                        className="ml-auto p-1.5 text-zinc-400 hover:text-rose-500 transition-colors"
                        title={`Delete ${w.name}`}
                        aria-label={`Delete ${w.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
