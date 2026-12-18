import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Heart,
  MessageCircle,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ActivityEntry, Character, Post } from '../types';
import { AmbientAccount } from '../data/ambientAccounts';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';
import { RichText } from './RichText';
import { formatCompact } from '../utils/format';
import { buildBannerGradient, extractDominantColor } from '../utils/image';

interface CharacterProfileViewProps {
  character?: Character;
  ambientAccount?: AmbientAccount;
  posts: Post[];
  activities: ActivityEntry[];
  timestampMode: 'relative' | 'exact';
  onBack: () => void;
  onToggleFollow?: (characterId: string) => void;
  onOpenDm?: (character: Character) => void;
  onStartActivityWith?: (character: Character) => void;
  getFilterReason?: (post: Post) => { kind: 'muted' | 'sensitive'; label: string } | null;
  postHandlers: {
    onToggleLike: (postId: string) => void;
    onToggleRepost: (postId: string) => void;
    onToggleBookmark: (postId: string) => void;
    onToggleReplyLike: (postId: string, replyId: string) => void;
    onReplySubmit: (postId: string, content: string) => Promise<void>;
    onLoadMoreReplies?: (postId: string) => Promise<void>;
    onDeletePost?: (postId: string) => void;
    onAuthorClick?: (authorId: string, handle: string) => void;
    onMentionClick?: (handle: string) => void;
  };
}

function bannerGradientFromAccent(accent: string): string {
  const key = accent.toLowerCase();
  if (key.includes('amber')) return 'from-amber-700 via-stone-800 to-zinc-950';
  if (key.includes('rose') || key.includes('pink')) return 'from-rose-800 via-zinc-900 to-zinc-950';
  if (key.includes('emerald') || key.includes('teal')) return 'from-emerald-800 via-slate-900 to-zinc-950';
  if (key.includes('violet') || key.includes('purple')) return 'from-violet-800 via-slate-900 to-zinc-950';
  if (key.includes('cyan') || key.includes('sky') || key.includes('blue')) return 'from-sky-800 via-slate-900 to-zinc-950';
  if (key.includes('red')) return 'from-red-800 via-zinc-900 to-zinc-950';
  if (key.includes('indigo')) return 'from-indigo-800 via-slate-900 to-zinc-950';
  return 'from-slate-700 via-zinc-900 to-black';
}

export function CharacterProfileView({
  character,
  ambientAccount,
  posts,
  activities,
  timestampMode,
  onBack,
  onToggleFollow,
  onOpenDm,
  onStartActivityWith,
  getFilterReason,
  postHandlers,
}: CharacterProfileViewProps) {
  const [subTab, setSubTab] = useState<'posts' | 'replies' | 'memories'>('posts');
  const [sampledBannerColor, setSampledBannerColor] = useState<string | undefined>(undefined);

  const displayName = character?.name ?? ambientAccount?.name ?? '';
  const handle = character?.handle ?? ambientAccount?.handle ?? '';
  const avatarUrl = character?.avatarUrl ?? ambientAccount?.avatarUrl;
  const savedBannerColor = character?.bannerColor;
  const initials = character?.avatarInitials ?? ambientAccount?.initials ?? '?';
  const accent = character?.avatarAccent ?? ambientAccount?.accent ?? 'bg-slate-700';
  const verified = character?.verified ?? ambientAccount?.verified ?? false;
  const bio = character?.bio ?? ambientAccount?.vibe ?? '';
  const lowerHandle = handle.toLowerCase();

  useEffect(() => {
    let cancelled = false;
    if (!avatarUrl || savedBannerColor) {
      setSampledBannerColor(undefined);
      return;
    }
    extractDominantColor(avatarUrl).then((color) => {
      if (!cancelled) setSampledBannerColor(color);
    });
    return () => {
      cancelled = true;
    };
  }, [avatarUrl, savedBannerColor]);

  const effectiveBannerColor = avatarUrl ? (savedBannerColor || sampledBannerColor) : undefined;

  const authoredPosts = posts.filter(
    (p) =>
      (character && p.authorId === character.id) ||
      p.authorHandle.toLowerCase() === lowerHandle
  );

  const authoredReplies = posts.flatMap((post) =>
    post.replies
      .filter(
        (r) =>
          (character && r.authorId === character.id) ||
          r.authorHandle.toLowerCase() === lowerHandle
      )
      .map((reply) => ({ post, reply }))
  );

  const sharedActivities = character
    ? activities.filter((a) => a.characterIds.includes(character.id))
    : [];

  const relPercent = character
    ? Math.max(0, Math.min(100, Math.round((character.relationshipScore + 100) / 2)))
    : 0;

  const ambientFollowers = ambientAccount
    ? ambientAccount.kind === 'press'
      ? 248000
      : 4800 + (handle.length * 1317) % 38000
    : 0;

  return (
    <div className="min-h-screen animate-enter">
      {/* Sticky Twitter/X-style profile header bar */}
      <header className="sticky top-[44px] lg:top-0 z-20 px-3 sm:px-4 h-[52px] bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <h1 className="font-display font-bold text-[16px] sm:text-[17px] text-zinc-900 dark:text-white truncate leading-tight">
              {displayName}
            </h1>
            {verified && <BadgeCheck className="w-4 h-4 text-[#3898FF] shrink-0" />}
          </div>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
            {authoredPosts.length} {authoredPosts.length === 1 ? 'post' : 'posts'} · {authoredReplies.length} {authoredReplies.length === 1 ? 'reply' : 'replies'}
          </p>
        </div>
      </header>

      {/* Banner */}
      <div
        className={`h-32 sm:h-40 w-full relative transition-[background-image] duration-300 ${
          effectiveBannerColor ? '' : `bg-gradient-to-br ${bannerGradientFromAccent(accent)}`
        }`}
        style={effectiveBannerColor ? { backgroundImage: buildBannerGradient(effectiveBannerColor) } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
      </div>

      {/* Avatar + Action Row */}
      <div className="px-4 sm:px-5 pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="flex items-end justify-between gap-2 -mt-11 relative z-10">
          <Avatar
            src={avatarUrl}
            alt={displayName}
            initials={initials}
            accent={accent}
            size="xl"
            className="ring-4 ring-[#FAFAFB] dark:ring-[#111215]"
          />

          {character ? (
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end pt-2">
              {onStartActivityWith && (
                <button
                  type="button"
                  onClick={() => onStartActivityWith(character)}
                  title={`Do an activity with ${character.name}`}
                  className="px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[12.5px] font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Activity</span>
                </button>
              )}
              {onOpenDm && (
                <button
                  type="button"
                  onClick={() => onOpenDm(character)}
                  className="px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[12.5px] font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Message
                </button>
              )}
              {onToggleFollow && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(character.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    character.isUserFollowing
                      ? 'border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white hover:border-rose-500/50 hover:text-rose-500'
                      : 'bg-zinc-900 dark:bg-white text-white dark:text-black hover:opacity-90'
                  }`}
                >
                  {character.isUserFollowing ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Follow
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="pt-2 text-[12.5px] font-medium text-zinc-500 dark:text-zinc-400">
              {ambientAccount?.kind === 'press' ? 'Verified press outlet' : 'Community account'}
            </div>
          )}
        </div>

        {/* Name, handle, role, bio */}
        <div className="mt-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="font-display font-bold text-[20px] text-zinc-900 dark:text-white leading-tight">
              {displayName}
            </h2>
            {verified && <BadgeCheck className="w-5 h-5 text-[#3898FF] shrink-0" />}
          </div>
          <div className="mt-0.5 text-[13.5px] text-zinc-500 dark:text-zinc-400">
            @{handle}
            {character?.fandom ? ` · ${character.fandom}` : ''}
            {character?.role ? ` · ${character.role}` : ''}
          </div>

          {bio && (
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-zinc-800 dark:text-zinc-100">
              {bio}
            </p>
          )}

          {/* Compact stats line */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px]">
            <div>
              <span className="font-semibold font-mono tabular-nums text-zinc-900 dark:text-white">
                {formatCompact(character ? character.followers : ambientFollowers)}
              </span>{' '}
              <span className="text-zinc-500 dark:text-zinc-400">Followers</span>
            </div>
            {character && (
              <>
                <div>
                  <span className="font-semibold font-mono tabular-nums text-zinc-900 dark:text-white">
                    {relPercent}%
                  </span>{' '}
                  <span className="text-zinc-500 dark:text-zinc-400">{character.relationshipLabel}</span>
                </div>
                <div className="text-zinc-500 dark:text-zinc-400">
                  Mood: <span className="text-zinc-800 dark:text-zinc-200 font-medium">{character.mood}</span>
                </div>
              </>
            )}
          </div>

          {/* Relationship bar + Status AI inner feeling */}
          {character && (
            <div className="mt-3.5 p-3 rounded-xl bg-zinc-100/80 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {character.relationshipLabel}
                </span>
                <span className="font-mono tabular-nums text-[#3898FF] font-semibold">
                  {relPercent}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3898FF] transition-all duration-300"
                  style={{ width: `${relPercent}%` }}
                />
              </div>
              {character.currentlyFeeling && (
                <p className="text-[12.5px] leading-snug text-zinc-600 dark:text-zinc-400 italic">
                  “{character.currentlyFeeling}”
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800/80 px-2">
        {([
          { id: 'posts' as const, label: 'Posts' },
          { id: 'replies' as const, label: 'Replies' },
          ...(character ? [{ id: 'memories' as const, label: 'Memories' }] : []),
        ]).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2.5 text-[13.5px] font-semibold relative transition-colors whitespace-nowrap ${
                active ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {tab.label}
              {active && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#3898FF] rounded-full" />}
            </button>
          );
        })}
      </div>

      {/* Posts tab */}
      {subTab === 'posts' && (
        <div>
          {authoredPosts.length === 0 ? (
            <div className="px-6 py-14 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              No posts from @{handle} yet.
            </div>
          ) : (
            authoredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                timestampMode={timestampMode}
                filterReason={getFilterReason?.(post) ?? null}
                defaultExpanded={false}
                {...postHandlers}
              />
            ))
          )}
        </div>
      )}

      {/* Replies tab */}
      {subTab === 'replies' && (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
          {authoredReplies.length === 0 ? (
            <div className="px-6 py-14 text-center text-[14px] text-zinc-500 dark:text-zinc-400">
              No replies from @{handle} yet.
            </div>
          ) : (
            authoredReplies.map(({ post, reply }) => (
              <div key={reply.id} className="px-4 sm:px-5 py-4 space-y-2">
                <div className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                  Replying to{' '}
                  <button
                    type="button"
                    onClick={() => postHandlers.onAuthorClick?.(post.authorId, post.authorHandle)}
                    className="text-[#3898FF] hover:underline font-medium"
                  >
                    @{post.authorHandle}
                  </button>
                  <span className="text-zinc-400 dark:text-zinc-600"> · “{post.content.slice(0, 72)}{post.content.length > 72 ? '…' : ''}”</span>
                </div>
                <div className="flex gap-3">
                  <Avatar
                    src={reply.authorAvatarUrl ?? avatarUrl}
                    alt={displayName}
                    initials={reply.authorInitials ?? initials}
                    accent={reply.authorAccent ?? accent}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[13.5px]">
                      <span className="font-semibold text-zinc-900 dark:text-white">{displayName}</span>
                      {verified && <BadgeCheck className="w-3.5 h-3.5 text-[#3898FF]" />}
                      <span className="text-zinc-500 dark:text-zinc-400">@{handle}</span>
                    </div>
                    <p className="mt-1 text-[14.5px] leading-snug text-zinc-800 dark:text-zinc-100">
                      <RichText text={reply.content} onMentionClick={postHandlers.onMentionClick} />
                    </p>
                    <div className="mt-1.5 flex items-center gap-1 text-[12px] text-zinc-500 dark:text-zinc-400">
                      <button
                        type="button"
                        onClick={() => postHandlers.onToggleReplyLike(post.id, reply.id)}
                        className={`inline-flex items-center gap-1 transition-colors ${
                          reply.likedByUser ? 'text-rose-500' : 'hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${reply.likedByUser ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{formatCompact(reply.likes)}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Memories tab (cast only) */}
      {subTab === 'memories' && character && (
        <div className="px-4 sm:px-5 py-5 space-y-5">
          <div>
            <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-white mb-2">
              What {character.name.split(' ')[0]} remembers
            </h3>
            {character.memories.length === 0 ? (
              <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
                No shared memories yet — chat or do an activity together.
              </p>
            ) : (
              <ul className="space-y-2">
                {character.memories.map((mem, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-zinc-100/70 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800/80 text-[13.5px] leading-relaxed text-zinc-700 dark:text-zinc-300"
                  >
                    {mem}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {sharedActivities.length > 0 && (
            <div>
              <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-white mb-2">
                Activities together
              </h3>
              <div className="space-y-2">
                {sharedActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl bg-zinc-100/70 dark:bg-[#1A1C21] border border-zinc-200 dark:border-zinc-800/80"
                  >
                    <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-white">
                      {act.title} <span className="font-normal text-zinc-500 dark:text-zinc-400">· Day {act.day}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-zinc-600 dark:text-zinc-400 leading-snug">
                      {act.outcome}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
