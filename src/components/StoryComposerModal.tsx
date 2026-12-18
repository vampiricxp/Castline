import { useRef, useState } from 'react';
import { ImagePlus, Send, X } from 'lucide-react';
import { Persona } from '../types';
import { Avatar } from './Avatar';
import { compressPostImageFile, sanitizeImageUrl } from '../utils/image';

interface StoryComposerModalProps {
  open: boolean;
  persona: Persona;
  onClose: () => void;
  onSubmit: (payload: { caption: string; imageUrl?: string }) => void;
}

export function StoryComposerModal({ open, persona, onClose, onSubmit }: StoryComposerModalProps) {
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const canPost = Boolean(caption.trim() || imageUrl);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setError(null);
      const compressed = await compressPostImageFile(file, 960, 0.78);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load image.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPost) return;
    onSubmit({
      caption: caption.trim(),
      imageUrl: imageUrl ? sanitizeImageUrl(imageUrl) : undefined,
    });
    setCaption('');
    setImageUrl(undefined);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Post a story"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#16181D] border border-zinc-800 shadow-2xl overflow-hidden animate-enter text-white"
      >
        <div className="px-4 py-3 flex items-center justify-between border-b border-zinc-800">
          <h2 className="font-display font-bold text-[15px]">New Story</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Vertical story preview */}
          <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 flex flex-col justify-between p-4">
            {imageUrl ? (
              <>
                <img
                  src={imageUrl}
                  alt="Story preview"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black" />
            )}

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar
                  src={persona.avatarUrl}
                  alt={persona.name}
                  initials={persona.avatarInitials}
                  accent={persona.avatarAccent}
                  fallbackVariant="silhouette"
                  size="sm"
                  className="ring-2 ring-white/40"
                />
                <span className="text-[13.5px] font-semibold text-white truncate drop-shadow">
                  {persona.name}
                </span>
              </div>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl(undefined)}
                  aria-label="Remove story photo"
                  className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {!imageUrl && !caption.trim() && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative z-10 mx-auto my-auto flex flex-col items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              >
                <span className="w-12 h-12 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                  <ImagePlus className="w-6 h-6" />
                </span>
                <span className="text-[13px] font-medium">Tap to pick a photo</span>
              </button>
            )}

            {caption.trim() && (
              <p className="relative z-10 text-center text-[15px] font-medium leading-snug text-white drop-shadow break-words mt-auto">
                {caption}
              </p>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleImagePick}
            className="hidden"
          />

          <input
            type="text"
            maxLength={180}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a story caption..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-[14px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#3898FF]"
          />

          {error && <p className="text-[12.5px] text-rose-400">{error}</p>}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[13px] font-medium text-white transition-colors"
            >
              <ImagePlus className="w-4 h-4 text-[#3898FF]" />
              {imageUrl ? 'Change photo' : 'Photo'}
            </button>
            <button
              type="submit"
              disabled={!canPost}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-[13.5px] font-semibold text-white transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Post story
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
