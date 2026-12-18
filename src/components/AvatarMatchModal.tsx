import { useRef, useState } from 'react';
import { Camera, Check, X } from 'lucide-react';
import { Character, Persona } from '../types';
import { Avatar } from './Avatar';
import { compressAvatarFile } from '../utils/image';

interface AvatarMatchModalProps {
  open: boolean;
  worldName: string;
  statsSummary: string;
  persona: Persona;
  characters: Character[];
  onSetPersonaAvatar: (dataUrl: string) => void;
  onSetCharacterAvatar: (characterId: string, dataUrl: string) => void;
  onClose: () => void;
}

export function AvatarMatchModal({
  open,
  worldName,
  statsSummary,
  persona,
  characters,
  onSetPersonaAvatar,
  onSetCharacterAvatar,
  onClose,
}: AvatarMatchModalProps) {
  const [target, setTarget] = useState<'persona' | string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const triggerPick = (id: 'persona' | string) => {
    setTarget(id);
    setError(null);
    fileRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !target) return;
    try {
      const compressed = await compressAvatarFile(file);
      if (target === 'persona') {
        onSetPersonaAvatar(compressed);
      } else {
        onSetCharacterAvatar(target, compressed);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load that image.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl bg-[#17181C] border border-zinc-800 shadow-2xl text-zinc-100 animate-enter"
      >
        <div className="px-5 py-4 border-b border-zinc-800 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-[17px] text-white leading-tight">
              Match profile pictures
            </h2>
            <p className="text-[12.5px] text-zinc-400 mt-0.5">
              {worldName} · {statsSummary}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white p-1" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-2.5">
          <p className="text-[13px] text-zinc-400 pb-1">
            Tap any photo below to upload their exact Status AI profile picture from your device (or skip and change them later in Cast).
          </p>

          {error && <p className="text-[12.5px] text-rose-400">{error}</p>}

          {/* Persona row */}
          <button
            type="button"
            onClick={() => triggerPick('persona')}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#1F2127] border border-zinc-700/80 hover:border-[#3898FF] transition-colors text-left"
          >
            <div className="relative shrink-0">
              <Avatar
                src={persona.avatarUrl}
                alt={persona.name}
                initials={persona.avatarInitials}
                accent={persona.avatarAccent}
                size="md"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#3898FF] text-white flex items-center justify-center ring-2 ring-[#1F2127]">
                <Camera className="w-3 h-3" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[14px] text-white truncate">{persona.name} (You)</div>
              <div className="text-[12px] text-zinc-400 truncate">@{persona.handle}</div>
            </div>
            <span className="text-[12px] font-medium text-[#3898FF] shrink-0">
              {persona.avatarUrl ? 'Change' : 'Upload'}
            </span>
          </button>

          {/* Character rows */}
          {characters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => triggerPick(c.id)}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#1F2127] border border-zinc-700/80 hover:border-[#3898FF] transition-colors text-left"
            >
              <div className="relative shrink-0">
                <Avatar
                  src={c.avatarUrl}
                  alt={c.name}
                  initials={c.avatarInitials}
                  accent={c.avatarAccent}
                  size="md"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#3898FF] text-white flex items-center justify-center ring-2 ring-[#1F2127]">
                  <Camera className="w-3 h-3" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[14px] text-white truncate">{c.name}</div>
                <div className="text-[12px] text-zinc-400 truncate">
                  @{c.handle} · {c.relationshipLabel}
                </div>
              </div>
              <span className="text-[12px] font-medium text-[#3898FF] shrink-0">
                {c.avatarUrl ? 'Change' : 'Upload'}
              </span>
            </button>
          ))}

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFile}
            className="hidden"
          />
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Done — Open World
          </button>
        </div>
      </div>
    </div>
  );
}
