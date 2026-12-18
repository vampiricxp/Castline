import { useRef, useState } from 'react';
import { BadgeCheck, Calendar, Camera, Download, MapPin, Moon, RotateCcw, Shield, Sun, Upload, X } from 'lucide-react';
import { ContentRating, Persona, Post, World } from '../types';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';
import { formatCompact, getInitials } from '../utils/format';
import { compressAvatarFile, compressBannerFile, sanitizeImageUrl } from '../utils/image';
import { getRatingMeta } from '../utils/contentFilter';
import { PWAInstallButton } from './PWAInstallButton';
import { getStoredServerUrl, setStoredServerUrl } from '../services/api';

interface ProfileViewProps {
  world: World;
  theme: 'light' | 'dark';
  timestampMode: 'relative' | 'exact';
  autoProactiveDms: boolean;
  contentFilter: ContentRating;
  onUpdatePersona: (persona: Persona) => void;
  onToggleTheme: () => void;
  onToggleTimestampMode: () => void;
  onToggleAutoProactive: () => void;
  onOpenContentFilter: () => void;
  getFilterReason?: (post: Post) => { kind: 'muted' | 'sensitive'; label: string } | null;
  onOpenWorlds: () => void;
  onExportData: () => void;
  onImportData: (jsonText: string) => void;
  onResetAll: () => void;
  postHandlers: {
    onToggleLike: (postId: string) => void;
    onToggleRepost: (postId: string) => void;
    onToggleBookmark: (postId: string) => void;
    onToggleReplyLike: (postId: string, replyId: string) => void;
    onReplySubmit: (postId: string, content: string) => Promise<void>;
    onLoadMoreReplies?: (postId: string) => Promise<void>;
    onDeletePost: (postId: string) => void;
  };
}

export function ProfileView({
  world,
  theme,
  timestampMode,
  autoProactiveDms,
  contentFilter,
  onUpdatePersona,
  onToggleTheme,
  onToggleTimestampMode,
  onToggleAutoProactive,
  onOpenContentFilter,
  getFilterReason,
  onOpenWorlds,
  onExportData,
  onImportData,
  onResetAll,
  postHandlers,
}: ProfileViewProps) {
  const [subTab, setSubTab] = useState<'overview' | 'posts' | 'activities' | 'settings'>('overview');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(world.persona.name);
  const [handle, setHandle] = useState(world.persona.handle);
  const [bio, setBio] = useState(world.persona.bio);
  const [location, setLocation] = useState(world.persona.location);
  const [mainGoal, setMainGoal] = useState(world.persona.mainGoal);
  const [avatarUrl, setAvatarUrl] = useState(world.persona.avatarUrl || '');
  const [bannerUrl, setBannerUrl] = useState(world.persona.bannerUrl || '');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState(() => getStoredServerUrl());
  const [serverSaved, setServerSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);
  const bannerFileRef = useRef<HTMLInputElement | null>(null);

  const userPosts = world.posts.filter((p: Post) => p.authorId === 'user');
  const totalMessages = world.threads.reduce((acc, t) => acc + t.messages.length, 0);
  const displayedBanner = world.persona.bannerUrl;

  const presence = world.persona.presence || { humor: 70, aura: 62, drama: 54, charisma: 68 };
  const presenceRows = [
    { label: 'Humor', emoji: '😂', value: presence.humor },
    { label: 'Aura', emoji: '🌟', value: presence.aura },
    { label: 'Drama', emoji: '🔥', value: presence.drama },
    { label: 'Charisma', emoji: '✨', value: presence.charisma },
  ];

  const openEdit = () => {
    setName(world.persona.name);
    setHandle(world.persona.handle);
    setBio(world.persona.bio);
    setLocation(world.persona.location);
    setMainGoal(world.persona.mainGoal);
    setAvatarUrl(world.persona.avatarUrl || '');
    setBannerUrl(world.persona.bannerUrl || '');
    setMediaError(null);
    setEditing(true);
  };

  const handlePersonaAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setMediaError(null);
      const dataUrl = await compressAvatarFile(file);
      if (editing) {
        setAvatarUrl(dataUrl);
      } else {
        onUpdatePersona({ ...world.persona, avatarUrl: dataUrl });
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Could not load profile picture.');
    }
  };

  const handlePersonaBannerPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setMediaError(null);
      const dataUrl = await compressBannerFile(file);
      if (editing) {
        setBannerUrl(dataUrl);
      } else {
        onUpdatePersona({ ...world.persona, bannerUrl: dataUrl });
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Could not load banner image.');
    }
  };

  const saveEdit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    onUpdatePersona({
      ...world.persona,
      name: cleanName,
      handle: (handle.trim() || world.persona.handle).replace(/^@/, ''),
      bio: bio.trim(),
      location: location.trim(),
      mainGoal: mainGoal.trim() || world.persona.mainGoal,
      avatarInitials: getInitials(cleanName),
      avatarUrl: sanitizeImageUrl(avatarUrl),
      bannerUrl: sanitizeImageUrl(bannerUrl),
    });
    setEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportError(null);
        onImportData(String(reader.result || ''));
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Failed to import backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen">
      {/* Twitter/X-style Banner with 1-tap camera button */}
      <div className="h-36 sm:h-44 w-full relative overflow-hidden bg-zinc-200 dark:bg-zinc-800 group">
        {displayedBanner ? (
          <>
            <img
              src={displayedBanner}
              alt={world.persona.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
          </>
        ) : (
          <div className="w-full h-full bg-zinc-200 dark:bg-zinc-800" />
        )}
        <button
          type="button"
          onClick={() => bannerFileRef.current?.click()}
          title="Change banner photo"
          aria-label="Change banner photo"
          className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-sm text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{displayedBanner ? 'Change banner' : 'Add banner'}</span>
        </button>
      </div>

      {/* Persona header */}
      <div className="px-4 sm:px-5 pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="flex items-end justify-between gap-3 -mt-12 relative z-10">
          <button
            type="button"
            onClick={() => avatarFileRef.current?.click()}
            title="Upload profile picture"
            aria-label="Upload profile picture"
            className="relative group shrink-0"
          >
            <Avatar
              src={world.persona.avatarUrl}
              alt={world.persona.name}
              initials={world.persona.avatarInitials}
              accent={world.persona.avatarAccent}
              fallbackVariant="silhouette"
              size="xl"
              className="ring-4 ring-[#FAFAFB] dark:ring-[#111215]"
            />
            <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-zinc-900/75 dark:bg-zinc-900/85 text-white flex items-center justify-center ring-2 ring-[#FAFAFB] dark:ring-[#111215] group-hover:scale-105 transition-transform">
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>
          <input
            ref={avatarFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handlePersonaAvatarPick}
            className="hidden"
          />
          <input
            ref={bannerFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handlePersonaBannerPick}
            className="hidden"
          />
          <button
            type="button"
            onClick={openEdit}
            className="px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-transparent text-[13.5px] font-semibold text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
          >
            Edit profile
          </button>
        </div>

        {/* Twitter/X-style Edit Profile Modal */}
        {editing && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Edit profile"
            onClick={() => setEditing(false)}
          >
            <form
              onSubmit={saveEdit}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-[560px] flex flex-col sm:rounded-2xl bg-white dark:bg-black border-0 sm:border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-enter"
            >
              {/* Modal sticky top bar */}
              <div className="px-4 py-3 flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  aria-label="Close"
                  className="p-1.5 -ml-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-800 dark:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
                <h2 className="font-display font-bold text-[18px] text-zinc-900 dark:text-white flex-1">
                  Edit profile
                </h2>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-black text-[13.5px] font-bold hover:opacity-90 transition-opacity"
                >
                  Save
                </button>
              </div>

              <div className="overflow-y-auto flex-1 pb-6">
                {/* Banner editor */}
                <div className="relative h-40 sm:h-44 w-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  {sanitizeImageUrl(bannerUrl) ? (
                    <img
                      src={sanitizeImageUrl(bannerUrl)}
                      alt="Banner preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-zinc-200 dark:bg-zinc-800" />
                  )}
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => bannerFileRef.current?.click()}
                      aria-label="Upload banner photo"
                      title="Upload banner photo"
                      className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                    {bannerUrl && (
                      <button
                        type="button"
                        onClick={() => setBannerUrl('')}
                        aria-label="Remove banner photo"
                        title="Remove banner photo"
                        className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Overlapping pfp editor */}
                <div className="px-4 -mt-12 relative z-10 flex items-end justify-between">
                  <button
                    type="button"
                    onClick={() => avatarFileRef.current?.click()}
                    aria-label="Upload profile photo"
                    title="Upload profile photo"
                    className="relative group rounded-full"
                  >
                    <Avatar
                      src={sanitizeImageUrl(avatarUrl)}
                      alt={name || 'Profile'}
                      initials={getInitials(name || world.persona.name)}
                      accent={world.persona.avatarAccent}
                      fallbackVariant="silhouette"
                      size="xl"
                      className="ring-4 ring-white dark:ring-black"
                    />
                    <span className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center text-white group-hover:bg-black/55 transition-colors">
                      <Camera className="w-6 h-6" />
                    </span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="text-[12.5px] font-medium text-zinc-500 hover:text-rose-500 pb-2"
                    >
                      Remove pfp
                    </button>
                  )}
                </div>

                {mediaError && (
                  <p className="px-4 mt-2 text-[13px] text-rose-500">{mediaError}</p>
                )}

                {/* Twitter/X boxed fields */}
                <div className="px-4 mt-5 space-y-4">
                  <label className="block rounded-md border border-zinc-300 dark:border-zinc-700 focus-within:border-[#3898FF] px-3 py-2 transition-colors">
                    <span className="block text-[12px] text-zinc-500 dark:text-zinc-400">Name</span>
                    <input
                      required
                      maxLength={50}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent text-[15px] text-zinc-900 dark:text-white focus:outline-none mt-0.5"
                    />
                  </label>

                  <label className="block rounded-md border border-zinc-300 dark:border-zinc-700 focus-within:border-[#3898FF] px-3 py-2 transition-colors">
                    <span className="block text-[12px] text-zinc-500 dark:text-zinc-400">Username</span>
                    <div className="flex items-center mt-0.5">
                      <span className="text-[15px] text-zinc-500 mr-0.5">@</span>
                      <input
                        maxLength={32}
                        value={handle}
                        onChange={(e) => setHandle(e.target.value.replace(/^@/, ''))}
                        className="w-full bg-transparent text-[15px] text-zinc-900 dark:text-white focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block rounded-md border border-zinc-300 dark:border-zinc-700 focus-within:border-[#3898FF] px-3 py-2 transition-colors">
                    <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400">
                      <span>Bio</span>
                      <span className="font-mono tabular-nums">{bio.length}/160</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={160}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full bg-transparent text-[15px] text-zinc-900 dark:text-white focus:outline-none resize-none mt-0.5"
                    />
                  </label>

                  <label className="block rounded-md border border-zinc-300 dark:border-zinc-700 focus-within:border-[#3898FF] px-3 py-2 transition-colors">
                    <span className="block text-[12px] text-zinc-500 dark:text-zinc-400">Location</span>
                    <input
                      maxLength={40}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-transparent text-[15px] text-zinc-900 dark:text-white focus:outline-none mt-0.5"
                    />
                  </label>

                  <label className="block rounded-md border border-zinc-300 dark:border-zinc-700 focus-within:border-[#3898FF] px-3 py-2 transition-colors">
                    <span className="block text-[12px] text-zinc-500 dark:text-zinc-400">Main goal</span>
                    <input
                      maxLength={100}
                      value={mainGoal}
                      onChange={(e) => setMainGoal(e.target.value)}
                      className="w-full bg-transparent text-[15px] text-zinc-900 dark:text-white focus:outline-none mt-0.5"
                    />
                  </label>

                  {/* Optional image URL inputs */}
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block rounded-md border border-zinc-200 dark:border-zinc-800 focus-within:border-[#3898FF] px-3 py-1.5 transition-colors">
                      <span className="block text-[11px] text-zinc-500">Banner URL (optional)</span>
                      <input
                        type="url"
                        value={bannerUrl.startsWith('data:') ? '' : bannerUrl}
                        onChange={(e) => setBannerUrl(e.target.value)}
                        placeholder={bannerUrl.startsWith('data:') ? 'Uploaded image saved' : 'https://...'}
                        className="w-full bg-transparent text-[13px] text-zinc-900 dark:text-white focus:outline-none mt-0.5"
                      />
                    </label>
                    <label className="block rounded-md border border-zinc-200 dark:border-zinc-800 focus-within:border-[#3898FF] px-3 py-1.5 transition-colors">
                      <span className="block text-[11px] text-zinc-500">Avatar URL (optional)</span>
                      <input
                        type="url"
                        value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder={avatarUrl.startsWith('data:') ? 'Uploaded image saved' : 'https://...'}
                        className="w-full bg-transparent text-[13px] text-zinc-900 dark:text-white focus:outline-none mt-0.5"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {true && (
          <div className="mt-3">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display font-bold text-[22px] text-zinc-900 dark:text-white">
                {world.persona.name}
              </h1>
              {world.persona.verified && <BadgeCheck className="w-5 h-5 text-[#3898FF]" />}
            </div>
            <div className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
              @{world.persona.handle} · Day {world.day} · Lvl {world.persona.level}
            </div>
            {world.persona.bio && (
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-zinc-800 dark:text-zinc-200 max-w-xl">
                {world.persona.bio}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-zinc-500 dark:text-zinc-400">
              {world.persona.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {world.persona.location}
                </span>
              )}
              <span>
                <strong className="font-mono tabular-nums text-zinc-900 dark:text-white">
                  {formatCompact(world.persona.followers)}
                </strong>{' '}
                Followers
              </span>
              <span>
                <strong className="font-mono tabular-nums text-zinc-900 dark:text-white">
                  {formatCompact(totalMessages)}
                </strong>{' '}
                Messages
              </span>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-2.5 max-w-md">
              <button
                type="button"
                onClick={onOpenWorlds}
                className="flex-1 py-2.5 px-4 rounded-full bg-zinc-200 dark:bg-[#23252C] hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white text-[13.5px] font-semibold transition-colors"
              >
                Customize World
              </button>
              <button
                type="button"
                onClick={() => setSubTab('activities')}
                className="flex-1 py-2.5 px-4 rounded-full bg-zinc-200 dark:bg-[#23252C] hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white text-[13.5px] font-semibold transition-colors"
              >
                Activity Log
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800/80 px-2 overflow-x-auto">
        {([
          { id: 'overview', label: 'Overview' },
          { id: 'posts', label: `Posts (${userPosts.length})` },
          { id: 'activities', label: `Activities (${world.activities.length})` },
          { id: 'settings', label: 'Settings' },
        ] as const).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-3 text-[14px] font-semibold relative transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-zinc-900 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
              {active && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#3898FF] rounded-full" />}
            </button>
          );
        })}
      </div>

      {subTab === 'overview' && (
        <div className="px-4 sm:px-5 py-5 space-y-5 max-w-xl">
          {/* Level & Points + Main Goal Card */}
          <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                <span>Level {world.persona.level}</span>
                <span className="font-mono tabular-nums">{world.persona.xp} / 170 pts</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-2.5 flex-1 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${Math.max(4, Math.min(100, (world.persona.xp / 170) * 100))}%` }}
                  />
                </div>
                <span className="font-mono tabular-nums text-[12px] text-zinc-600 dark:text-zinc-300">
                  Lvl {world.persona.level + 1}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                <span>Main goal</span>
                <span className="font-mono tabular-nums">{Math.round(world.persona.goalProgress)}%</span>
              </div>
              <p className="mt-1 font-display font-semibold text-[15px] text-zinc-900 dark:text-white">
                {world.persona.mainGoal}
              </p>
              <div className="mt-2.5 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3898FF] transition-all"
                  style={{ width: `${Math.max(5, Math.min(100, world.persona.goalProgress))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Social Media Presence */}
          <div className="space-y-3">
            <h2 className="font-display font-bold text-[16px] text-zinc-900 dark:text-white">
              Social Media Presence
            </h2>
            <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800 space-y-4">
              {presenceRows.map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[13.5px] mb-1.5">
                    <span className="font-medium text-zinc-900 dark:text-white">
                      <span className="mr-1.5">{row.emoji}</span>
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                      {row.value.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.max(4, Math.min(100, row.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'posts' && (
        <div>
          {userPosts.length === 0 ? (
            <div className="px-6 py-14 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              You haven’t posted yet.
            </div>
          ) : (
            userPosts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                timestampMode={timestampMode}
                filterReason={getFilterReason?.(p) ?? null}
                {...postHandlers}
              />
            ))
          )}
        </div>
      )}

      {subTab === 'activities' && (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
          {world.activities.length === 0 ? (
            <div className="px-6 py-14 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              No activities yet. Use the Activity bar on the Feed to hang out with any character!
            </div>
          ) : (
            world.activities.map((act) => (
              <div key={act.id} className="px-4 sm:px-5 py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#3898FF]" />
                    <span className="font-display font-semibold text-[15px] text-zinc-900 dark:text-white">
                      {act.title}
                    </span>
                  </div>
                  <span className="text-[12px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    Day {act.day} · {act.timeLabel}
                  </span>
                </div>
                <p className="text-[13.5px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {act.outcome}
                </p>
                <div className="text-[12px] font-mono tabular-nums text-emerald-500">
                  +{act.followerDelta} followers · +{act.xpDelta} XP
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'settings' && (
        <div className="px-4 sm:px-5 py-6 divide-y divide-zinc-200 dark:divide-zinc-800/80 max-w-xl">
          <div className="pb-5 space-y-4">
            <PWAInstallButton variant="card" />
            <div className="pt-2 space-y-2">
              <div className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200">
                APK Server URL (optional)
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://your-published-castline-url.run.app"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-transparent text-[13px] text-zinc-900 dark:text-white focus:outline-none focus:border-[#3898FF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStoredServerUrl(serverUrl);
                    setServerSaved(true);
                    window.setTimeout(() => setServerSaved(false), 2000);
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black text-[13px] font-semibold whitespace-nowrap shrink-0"
                >
                  {serverSaved ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>
          </div>

          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[15px] text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#3898FF]" />
                Version & 18+ filter
              </div>
              <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
                Currently <span className="font-medium text-zinc-800 dark:text-zinc-200">{getRatingMeta(contentFilter).title}</span> — switch between Family Friendly and 18+ anytime
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenContentFilter}
              className={`px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                contentFilter === 'mature'
                  ? 'bg-amber-500 text-black hover:bg-amber-600'
                  : contentFilter === 'safe'
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : 'bg-[#3898FF] text-white hover:bg-[#2b87ee]'
              }`}
            >
              {getRatingMeta(contentFilter).shortLabel} · Change
            </button>
          </div>

          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[15px] text-zinc-900 dark:text-white">Proactive character texts</div>
              <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
                Let enabled characters message you first automatically (always free)
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleAutoProactive}
              className={`px-4 py-2 rounded-full text-[13px] font-semibold transition-colors ${
                autoProactiveDms
                  ? 'bg-[#3898FF] text-white'
                  : 'border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {autoProactiveDms ? 'On' : 'Off'}
            </button>
          </div>

          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[15px] text-zinc-900 dark:text-white">Appearance</div>
              <div className="text-[13px] text-zinc-500 dark:text-zinc-400">Light or Status AI dark mode</div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-[13px] font-medium inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-[15px] text-zinc-900 dark:text-white">Timestamps</div>
              <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
                Showing {timestampMode === 'relative' ? 'relative (12m)' : 'clock time'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTimestampMode}
              className="px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-[13px] font-medium text-zinc-800 dark:text-zinc-200"
            >
              Toggle
            </button>
          </div>

          <div className="py-5 space-y-3">
            <div className="font-medium text-[15px] text-zinc-900 dark:text-white">Backup & export</div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={onExportData} className="px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-[13px] font-medium inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                <Download className="w-4 h-4" />
                Export JSON
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-[13px] font-medium inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                <Upload className="w-4 h-4" />
                Import JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
            </div>
            {importError && <p className="text-[13px] text-rose-500">{importError}</p>}
          </div>

          <div className="pt-5 flex items-center justify-between gap-4">
            <div className="font-medium text-[15px] text-rose-500">Reset all data</div>
            <button type="button" onClick={onResetAll} className="px-4 py-2 rounded-full border border-rose-500/30 text-[13px] font-medium inline-flex items-center gap-1.5 text-rose-500">
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
