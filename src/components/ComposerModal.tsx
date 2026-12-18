import { useRef, useState } from 'react';
import { ImagePlus, Send, ShieldAlert, X } from 'lucide-react';
import { Character, Persona } from '../types';
import { Avatar } from './Avatar';
import { compressPostImageFile, sanitizeImageUrl } from '../utils/image';

interface ComposerModalProps {
  open: boolean;
  persona: Persona;
  characters: Character[];
  onClose: () => void;
  onSubmit: (payload: { content: string; imageUrl?: string; isSensitive?: boolean }) => Promise<void>;
}

export function ComposerModal({ open, persona, characters, onClose, onSubmit }: ComposerModalProps) {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isSensitive, setIsSensitive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const canSubmit = (Boolean(content.trim()) || Boolean(imageUrl)) && !submitting;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImageError(null);
      const compressed = await compressPostImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not attach image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const payload = {
        content: content.trim(),
        imageUrl: imageUrl ? sanitizeImageUrl(imageUrl) : undefined,
        isSensitive,
      };
      setContent('');
      setImageUrl(undefined);
      setImageError(null);
      setIsSensitive(false);
      onClose();
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Create new post"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 shadow-2xl animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 bg-white dark:bg-[#13161C] z-10">
          <h2 className="font-display font-semibold text-[15px] text-zinc-900 dark:text-zinc-100">
            New Post
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4">
          <div className="flex gap-3">
            <Avatar
              src={persona.avatarUrl}
              alt={persona.name}
              initials={persona.avatarInitials}
              accent={persona.avatarAccent}
              fallbackVariant="silhouette"
              size="md"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] text-zinc-500 dark:text-zinc-400 mb-1.5">
                Posting as <span className="font-medium text-zinc-900 dark:text-zinc-100">{persona.name}</span> @{persona.handle}
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                maxLength={500}
                autoFocus
                placeholder={imageUrl ? 'Add a caption...' : 'Start a rumor, drop a lyric, call someone out, or share a picture...'}
                className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />

              {imageUrl && (
                <div className="mt-2 relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
                  <img
                    src={imageUrl}
                    alt="Post attachment preview"
                    className="w-full max-h-[260px] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl(undefined)}
                    aria-label="Remove picture"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {imageError && (
                <p className="mt-2 text-[12.5px] text-rose-500">{imageError}</p>
              )}
            </div>
          </div>

          {characters.length > 0 && (
            <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-zinc-500 dark:text-zinc-400">
              <span>Mention cast:</span>
              {characters.slice(0, 5).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setContent((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${c.handle} `)}
                  className="text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  @{c.handle}
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Add picture"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 text-[12.5px] font-medium text-[#3898FF] hover:bg-[#3898FF]/10 transition-colors whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{imageUrl ? 'Change photo' : 'Photo'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSensitive((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap ${
                  isSensitive
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-500'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {isSensitive ? '18+' : 'Mark 18+'}
              </button>
              <span className="text-[11.5px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 hidden sm:inline">
                {content.length}/500
              </span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
