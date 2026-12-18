import { useRef, useState } from 'react';
import { BadgeCheck, Calendar, Camera, MessageSquare, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Character } from '../types';
import { Avatar } from './Avatar';
import {
  formatCompact,
  getInitials,
  pickAccent,
  uid,
} from '../utils/format';
import { compressAvatarFile, extractDominantColor, sanitizeImageUrl } from '../utils/image';

interface CastViewProps {
  characters: Character[];
  onOpenDm: (character: Character) => void;
  onOpenProfile?: (character: Character) => void;
  onStartActivityWith: (character: Character) => void;
  onOpenFandomPicker: () => void;
  onAddCharacter: (character: Character) => void;
  onUpdateCharacter: (character: Character) => void;
  onDeleteCharacter: (characterId: string) => void;
}

const CHEMISTRY_PRESETS = [
  'Best Friends',
  'Secret lovers',
  'Slow Burn',
  'Enemies to Lovers',
  'Rivals',
  'Secret crush',
  'Found Family',
  'Mentor',
];

function pctFromScore(score: number): number {
  return Math.max(0, Math.min(100, (score + 100) / 2));
}

function barColor(pct: number): string {
  if (pct >= 65) return 'bg-emerald-500';
  if (pct >= 35) return 'bg-amber-400';
  return 'bg-rose-500';
}

export function CastView({
  characters,
  onOpenDm,
  onOpenProfile,
  onStartActivityWith,
  onOpenFandomPicker,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
}: CastViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Character | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newMemoryText, setNewMemoryText] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [fandom, setFandom] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [personality, setPersonality] = useState('');
  const [textingStyle, setTextingStyle] = useState('');
  const [relationshipLabel, setRelationshipLabel] = useState('Acquaintance');
  const [relationshipScore, setRelationshipScore] = useState(20);
  const [currentlyFeeling, setCurrentlyFeeling] = useState('');
  const [proactiveEnabled, setProactiveEnabled] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerColor, setBannerColor] = useState<string | undefined>(undefined);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const modalFileRef = useRef<HTMLInputElement | null>(null);
  const quickFileRef = useRef<HTMLInputElement | null>(null);
  const quickTargetRef = useRef<Character | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setHandle('');
    setFandom('');
    setRole('');
    setBio('');
    setPersonality('');
    setTextingStyle('');
    setRelationshipLabel('Acquaintance');
    setRelationshipScore(20);
    setCurrentlyFeeling('');
    setProactiveEnabled(true);
    setAvatarUrl('');
    setBannerColor(undefined);
    setAvatarError(null);
    setModalOpen(true);
  };

  const openEdit = (c: Character) => {
    setEditing(c);
    setName(c.name);
    setHandle(c.handle);
    setFandom(c.fandom || '');
    setRole(c.role);
    setBio(c.bio);
    setPersonality(c.personality);
    setTextingStyle(c.textingStyle);
    setRelationshipLabel(c.relationshipLabel);
    setRelationshipScore(c.relationshipScore);
    setCurrentlyFeeling(c.currentlyFeeling || '');
    setProactiveEnabled(Boolean(c.proactiveEnabled));
    setAvatarUrl(c.avatarUrl || '');
    setBannerColor(c.bannerColor);
    setAvatarError(null);
    setModalOpen(true);
  };

  const handleModalAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setAvatarError(null);
      const dataUrl = await compressAvatarFile(file);
      const color = await extractDominantColor(dataUrl);
      setAvatarUrl(dataUrl);
      setBannerColor(color);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Could not load image.');
    }
  };

  const handleQuickAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetChar = quickTargetRef.current;
    if (!file || !targetChar) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      const color = await extractDominantColor(dataUrl);
      onUpdateCharacter({ ...targetChar, avatarUrl: dataUrl, bannerColor: color });
    } catch {
      // Ignore silently on quick pick
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const cleanHandle = (handle.trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '')).replace(/^@/, '');

    const cleanAvatar = sanitizeImageUrl(avatarUrl);
    const resolvedBannerColor = cleanAvatar
      ? (bannerColor ?? (await extractDominantColor(cleanAvatar)))
      : undefined;

    if (editing) {
      onUpdateCharacter({
        ...editing,
        name: cleanName,
        handle: cleanHandle,
        fandom: fandom.trim() || undefined,
        role: role.trim() || editing.role,
        bio: bio.trim(),
        personality: personality.trim() || editing.personality,
        textingStyle: textingStyle.trim() || editing.textingStyle,
        relationshipLabel: relationshipLabel.trim() || editing.relationshipLabel,
        relationshipScore,
        currentlyFeeling: currentlyFeeling.trim() || editing.currentlyFeeling,
        proactiveEnabled,
        avatarUrl: cleanAvatar,
        bannerColor: resolvedBannerColor,
        avatarInitials: getInitials(cleanName),
      });
    } else {
      onAddCharacter({
        id: uid('char'),
        name: cleanName,
        handle: cleanHandle,
        fandom: fandom.trim() || undefined,
        isCanon: Boolean(fandom.trim()),
        role: role.trim() || 'Cast Member',
        bio: bio.trim() || 'new to the timeline.',
        personality: personality.trim() || 'Canon-accurate, expressive, and reactive.',
        textingStyle: textingStyle.trim() || 'Natural conversational texts.',
        avatarUrl: cleanAvatar,
        bannerColor: resolvedBannerColor,
        avatarInitials: getInitials(cleanName),
        avatarAccent: pickAccent(characters.length + 1),
        verified: true,
        followers: Math.floor(15000 + Math.random() * 120000),
        relationshipScore,
        relationshipLabel: relationshipLabel.trim() || 'Acquaintance',
        relationshipNote: 'Just added to your world.',
        mood: 'Curious',
        currentlyFeeling: currentlyFeeling.trim() || `Keeping an eye on your next post.`,
        memories: [],
        isUserFollowing: true,
        proactiveEnabled,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-[44px] lg:top-0 z-20 px-4 sm:px-5 py-3 bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display font-bold text-[19px] text-zinc-900 dark:text-white leading-tight">
            Cast
          </h1>
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {characters.length} characters · canon voices & live feelings
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFandomPicker}
            className="px-3.5 py-2 rounded-full bg-zinc-900 dark:bg-[#1F2127] border border-zinc-700 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-800 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#3898FF]" />
            Fandoms
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-3.5 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </header>

      <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
        {characters.map((c) => {
          const pct = pctFromScore(c.relationshipScore);
          const isExpanded = expandedId === c.id;
          return (
            <div key={c.id} className="px-4 sm:px-5 py-5 space-y-3.5">
              {/* Top Row */}
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    quickTargetRef.current = c;
                    quickFileRef.current?.click();
                  }}
                  title={`Change ${c.name}'s profile picture`}
                  aria-label={`Change ${c.name}'s profile picture`}
                  className="relative shrink-0 group"
                >
                  <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="lg" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#3898FF] text-white flex items-center justify-center ring-2 ring-[#FAFAFB] dark:ring-[#111215] opacity-90 group-hover:scale-105 transition-transform">
                    <Camera className="w-3.5 h-3.5" />
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProfile?.(c)}
                          className="font-display font-bold text-[17px] text-zinc-900 dark:text-white truncate hover:underline text-left"
                        >
                          {c.name}
                        </button>
                        {c.verified && <BadgeCheck className="w-4 h-4 text-[#3898FF] shrink-0" />}
                      </div>
                      <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
                        @{c.handle} · {c.fandom ? `${c.fandom} · ` : ''}{c.role} · <span className="font-mono tabular-nums">{formatCompact(c.followers)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      aria-label={`Edit ${c.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-[14px] text-zinc-700 dark:text-zinc-300 leading-snug">{c.bio}</p>
                </div>
              </div>

              {/* Status AI "Currently feeling" inner monologue card */}
              {c.currentlyFeeling && (
                <div className="p-3.5 rounded-2xl bg-zinc-100 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[11.5px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Currently feeling
                  </div>
                  <p className="text-[14px] font-medium leading-relaxed text-zinc-900 dark:text-white">
                    {c.currentlyFeeling}
                  </p>
                </div>
              )}

              {/* Status AI "Your Relationship" card */}
              <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-[14.5px] text-zinc-900 dark:text-white">
                    {c.relationshipLabel}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[13.5px] text-zinc-900 dark:text-white">
                    {pct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor(pct)}`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
                {c.relationshipNote && (
                  <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                    {c.relationshipNote}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDm(c)}
                  className="px-4 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => onStartActivityWith(c)}
                  className="px-4 py-2 rounded-full bg-zinc-100 dark:bg-[#1F2127] border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Activity
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCharacter({ ...c, proactiveEnabled: !c.proactiveEnabled })
                  }
                  className={`px-3.5 py-2 rounded-full border text-[12.5px] font-medium transition-colors ${
                    c.proactiveEnabled
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {c.proactiveEnabled ? 'Texts first: On' : 'Texts first: Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : c.id)}
                  className="ml-auto text-[12.5px] font-medium text-[#3898FF] hover:underline"
                >
                  {isExpanded ? 'Hide details' : `Lore & memories (${c.memories.length})`}
                </button>
              </div>

              {isExpanded && (
                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3 text-[13.5px]">
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-white">Canon personality: </span>
                    <span className="text-zinc-600 dark:text-zinc-400">{c.personality}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-white">Texting voice: </span>
                    <span className="text-zinc-600 dark:text-zinc-400">{c.textingStyle}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-white mb-1.5">Memories</div>
                    {c.memories.map((mem, idx) => (
                      <div key={idx} className="flex items-start justify-between gap-2 text-[13px] text-zinc-600 dark:text-zinc-400 mb-1">
                        <span>· {mem}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCharacter({ ...c, memories: c.memories.filter((_, i) => i !== idx) })
                          }
                          className="text-zinc-400 hover:text-rose-500"
                          aria-label="Remove memory"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="mt-2 flex gap-2 max-w-md">
                      <input
                        value={newMemoryText}
                        onChange={(e) => setNewMemoryText(e.target.value)}
                        placeholder="Add canon memory..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1F2127] border border-zinc-200 dark:border-zinc-700 text-[13px] text-zinc-900 dark:text-white focus:outline-none focus:border-[#3898FF]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newMemoryText.trim()) return;
                          onUpdateCharacter({ ...c, memories: [...c.memories, newMemoryText.trim()] });
                          setNewMemoryText('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 text-white text-[12.5px]"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                  {characters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCharacter(c.id)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] text-rose-500 hover:underline pt-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove from cast
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#17181C] border border-zinc-800 shadow-2xl text-zinc-100 animate-enter"
          >
            <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="font-display font-semibold text-[16px] text-white">
                {editing ? `Edit ${editing.name}` : 'Add Character'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {/* Avatar uploader */}
              <div className="flex items-center gap-3.5 pb-1">
                <Avatar
                  src={sanitizeImageUrl(avatarUrl)}
                  alt={name || 'Character'}
                  initials={getInitials(name || 'C')}
                  accent={editing?.avatarAccent || pickAccent(characters.length + 1)}
                  size="lg"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => modalFileRef.current?.click()}
                      className="px-3 py-1.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Upload photo
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarUrl('');
                          setBannerColor(undefined);
                        }}
                        className="text-[12px] text-zinc-400 hover:text-rose-400"
                      >
                        Remove
                      </button>
                    )}
                    <input
                      ref={modalFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleModalAvatarPick}
                      className="hidden"
                    />
                  </div>
                  <input
                    type="url"
                    value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                    onChange={(e) => {
                      setAvatarUrl(e.target.value);
                      setBannerColor(undefined);
                    }}
                    placeholder={avatarUrl.startsWith('data:') ? 'Uploaded image saved' : 'Or paste image URL (https://...)'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#1F2127] border border-zinc-700 text-[12.5px] text-white focus:outline-none focus:border-[#3898FF]"
                  />
                  {avatarError && <p className="text-[12px] text-rose-400">{avatarError}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-zinc-400 mb-1">Name</label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
                </div>
                <div>
                  <label className="block text-[12px] text-zinc-400 mb-1">Handle</label>
                  <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="auto" className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-zinc-400 mb-1">Fandom (for canon voice)</label>
                  <input value={fandom} onChange={(e) => setFandom(e.target.value)} placeholder="e.g., Jujutsu Kaisen, K-pop" className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
                </div>
                <div>
                  <label className="block text-[12px] text-zinc-400 mb-1">Role</label>
                  <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Rival, Idol, Sorcerer..." className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
                </div>
              </div>
              <div>
                <label className="block text-[12px] text-zinc-400 mb-1.5">Chemistry / Relationship</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {CHEMISTRY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRelationshipLabel(preset)}
                      className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors ${
                        relationshipLabel === preset
                          ? 'bg-white text-zinc-900 border-white'
                          : 'bg-[#1F2127] text-zinc-300 border-zinc-700'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input value={relationshipLabel} onChange={(e) => setRelationshipLabel(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
              </div>
              <div>
                <label className="flex justify-between text-[12px] text-zinc-400 mb-1">
                  <span>Relationship %</span>
                  <span className="font-mono tabular-nums">{pctFromScore(relationshipScore).toFixed(0)}%</span>
                </label>
                <input type="range" min={-100} max={100} value={relationshipScore} onChange={(e) => setRelationshipScore(Number(e.target.value))} className="w-full accent-[#3898FF]" />
              </div>
              <div>
                <label className="block text-[12px] text-zinc-400 mb-1">Public bio</label>
                <input value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
              </div>
              <div>
                <label className="block text-[12px] text-zinc-400 mb-1">Canon personality & lore</label>
                <textarea rows={3} value={personality} onChange={(e) => setPersonality(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
              </div>
              <div>
                <label className="block text-[12px] text-zinc-400 mb-1">Texting style</label>
                <input value={textingStyle} onChange={(e) => setTextingStyle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
              </div>
              <div>
                <label className="block text-[12px] text-zinc-400 mb-1">Currently feeling</label>
                <input value={currentlyFeeling} onChange={(e) => setCurrentlyFeeling(e.target.value)} placeholder="Inner monologue about you..." className="w-full px-3 py-2 rounded-lg bg-[#1F2127] border border-zinc-700 text-[14px] text-white focus:outline-none focus:border-[#3898FF]" />
              </div>
              <label className="flex items-center gap-2.5 text-[13.5px] text-zinc-200 cursor-pointer">
                <input type="checkbox" checked={proactiveEnabled} onChange={(e) => setProactiveEnabled(e.target.checked)} className="accent-[#3898FF] w-4 h-4" />
                Allow this character to message me first
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-[13px] text-zinc-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[13.5px] font-semibold">
                  {editing ? 'Save' : 'Add Character'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <input
        ref={quickFileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleQuickAvatarPick}
        className="hidden"
      />
    </div>
  );
}
