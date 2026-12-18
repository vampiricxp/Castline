import { useState } from 'react';
import {
  BadgeCheck,
  EyeOff,
  Heart,
  Loader2,
  MessageCircle,
  Repeat2,
  Send,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { Post } from '../types';
import { Avatar } from './Avatar';
import { RichText } from './RichText';
import { formatCompact, formatTimestamp } from '../utils/format';

interface PostCardProps {
  post: Post;
  timestampMode: 'relative' | 'exact';
  isReacting?: boolean;
  isLoadingMoreReplies?: boolean;
  filterReason?: { kind: 'muted' | 'sensitive'; label: string } | null;
  onToggleLike: (postId: string) => void;
  onToggleRepost: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onToggleReplyLike: (postId: string, replyId: string) => void;
  onReplySubmit: (postId: string, content: string) => Promise<void>;
  onLoadMoreReplies?: (postId: string) => Promise<void>;
  onDeletePost?: (postId: string) => void;
  onAuthorClick?: (authorId: string, handle: string) => void;
  onMentionClick?: (handle: string) => void;
  defaultExpanded?: boolean;
}

export function PostCard({
  post,
  timestampMode,
  isReacting = false,
  isLoadingMoreReplies = false,
  filterReason = null,
  onToggleLike,
  onToggleRepost,
  onToggleBookmark,
  onToggleReplyLike,
  onReplySubmit,
  onLoadMoreReplies,
  onDeletePost,
  onAuthorClick,
  onMentionClick,
  defaultExpanded = false,
}: PostCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || post.replies.length > 0 && defaultExpanded);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const startReplyTo = (targetHandle?: string) => {
    setExpanded(true);
    setReplyOpen(true);
    if (targetHandle) {
      setReplyText((prev) =>
        prev.trim().startsWith(`@${targetHandle}`) ? prev : `@${targetHandle} `
      );
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      setExpanded(true);
      setReplyText('');
      setReplyOpen(false);
      await onReplySubmit(post.id, trimmed);
    } finally {
      setSubmitting(false);
    }
  };

  if (filterReason && !revealed) {
    return (
      <article
        id={`post-${post.id}`}
        className="px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800/80"
      >
        <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#17191E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {filterReason.kind === 'sensitive' ? (
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <EyeOff className="w-4 h-4 text-zinc-500 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {filterReason.label}
              </div>
              <div className="text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate">
                @{post.authorHandle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[12px] font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 transition-colors"
          >
            Show post
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      id={`post-${post.id}`}
      className="px-4 sm:px-5 py-4 border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50/70 dark:hover:bg-white/[0.02] transition-colors animate-enter"
    >
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onAuthorClick?.(post.authorId, post.authorHandle)}
          className="shrink-0 h-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
          aria-label={`View ${post.authorName}`}
        >
          <Avatar
            src={post.authorAvatarUrl}
            alt={post.authorName}
            initials={post.authorInitials}
            accent={post.authorAccent}
            fallbackVariant={post.authorId === 'user' ? 'silhouette' : 'initials'}
            size="md"
          />
        </button>

        <div className="min-w-0 flex-1">
          {/* Header line — clean unboxed metadata */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
              <button
                type="button"
                onClick={() => onAuthorClick?.(post.authorId, post.authorHandle)}
                className="font-display font-semibold text-[15px] text-zinc-900 dark:text-zinc-100 hover:underline truncate max-w-[180px] sm:max-w-none"
              >
                {post.authorName}
              </button>
              {post.authorVerified && (
                <BadgeCheck className="w-4 h-4 text-[#3898FF] shrink-0" aria-label="Verified" />
              )}
              <span className="text-[13px] text-zinc-500 dark:text-zinc-400 truncate">
                @{post.authorHandle}
              </span>
              <span className="text-[13px] text-zinc-400 dark:text-zinc-500" aria-hidden="true">·</span>
              <time
                dateTime={post.createdAt}
                className="text-[13px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 whitespace-nowrap"
              >
                {post.day ? `Day ${post.day}` : formatTimestamp(post.createdAt, timestampMode)}
              </time>
              {post.isSensitive && (
                <>
                  <span className="text-[13px] text-zinc-400 dark:text-zinc-500" aria-hidden="true">·</span>
                  <span className="text-[12px] font-semibold text-amber-500 whitespace-nowrap">
                    18+
                  </span>
                </>
              )}
              {post.tag && (
                <>
                  <span className="text-[13px] text-zinc-400 dark:text-zinc-500" aria-hidden="true">·</span>
                  <span
                    className={`text-[12px] font-semibold whitespace-nowrap ${
                      post.isDrama || post.tag === 'GMZ' || post.tag === 'Drama'
                        ? 'text-red-500'
                        : 'text-[#3898FF]'
                    }`}
                  >
                    {post.tag}
                  </span>
                </>
              )}
            </div>

            {onDeletePost && post.authorId === 'user' && (
              <button
                type="button"
                onClick={() => onDeletePost(post.id)}
                className="p-1.5 -m-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors"
                aria-label="Delete post"
                title="Delete post"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Post body — tapping a post opens the author's profile like Twitter */}
          <div
            onClick={() => onAuthorClick?.(post.authorId, post.authorHandle)}
            className={`mt-1.5 text-[15px] leading-[1.55] text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap break-words ${
              onAuthorClick ? 'cursor-pointer' : ''
            }`}
          >
            <RichText text={post.content} onMentionClick={onMentionClick} />
          </div>

          {/* Optional image */}
          {post.imageUrl && (
            <div className="mt-3 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
              <img
                src={post.imageUrl}
                alt={post.imageCaption || post.content}
                referrerPolicy="no-referrer"
                className="w-full max-h-[320px] object-cover"
              />
              {post.imageCaption && (
                <p className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-800">
                  {post.imageCaption}
                </p>
              )}
            </div>
          )}

          {/* Optional quote post */}
          {post.quoteOf && (
            <div className="mt-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5 text-[13px]">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">{post.quoteOf.authorName}</span>
                <span className="text-zinc-500 dark:text-zinc-400">@{post.quoteOf.authorHandle}</span>
              </div>
              <p className="mt-1 text-[14px] leading-snug text-zinc-700 dark:text-zinc-300">
                {post.quoteOf.content}
              </p>
            </div>
          )}

          {/* Status AI-style Action Bar */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (replyOpen) {
                  setReplyOpen(false);
                } else {
                  startReplyTo();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap"
              aria-label="Reply"
            >
              <MessageCircle className="w-3.5 h-3.5 fill-current" />
              <span>Reply</span>
              {post.replies.length > 0 && (
                <span className="font-mono tabular-nums opacity-90">
                  {formatCompact(post.replies.length)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleRepost(post.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                post.repostedByUser
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                  : 'border-zinc-200 dark:border-zinc-700/90 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-500'
              }`}
              aria-label={post.repostedByUser ? 'Undo repost' : 'Repost'}
            >
              <Repeat2 className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{formatCompact(post.reposts)}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                post.likedByUser
                  ? 'border-rose-500/50 bg-rose-500/10 text-rose-500'
                  : 'border-zinc-200 dark:border-zinc-700/90 text-zinc-600 dark:text-zinc-300 hover:border-rose-500/40 hover:text-rose-500'
              }`}
              aria-label={post.likedByUser ? 'Unlike' : 'Like'}
            >
              <Heart className={`w-3.5 h-3.5 ${post.likedByUser ? 'fill-current' : ''}`} />
              <span className="font-mono tabular-nums">{formatCompact(post.likes)}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(post.id)}
              className={`ml-auto p-1.5 rounded-full transition-colors ${
                post.bookmarkedByUser
                  ? 'text-amber-400'
                  : 'text-zinc-400 dark:text-zinc-500 hover:text-amber-400'
              }`}
              aria-label={post.bookmarkedByUser ? 'Remove bookmark' : 'Bookmark'}
            >
              <Star className={`w-4 h-4 ${post.bookmarkedByUser ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Reply toggle / Load replies */}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {post.replies.length > 0 && !expanded && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="text-[13px] font-medium text-[#3898FF] hover:underline"
              >
                View {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
              </button>
            )}
            {onLoadMoreReplies && post.replies.length === 0 && !isReacting && (
              <button
                type="button"
                disabled={isLoadingMoreReplies}
                onClick={() => {
                  setExpanded(true);
                  void onLoadMoreReplies(post.id);
                }}
                className="text-[12.5px] font-medium text-[#3898FF] hover:underline inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isLoadingMoreReplies && <Loader2 className="w-3 h-3 animate-spin" />}
                {isLoadingMoreReplies ? 'Fans replying...' : 'Get fan & cast replies'}
              </button>
            )}
          </div>

          {/* Reaction loading indicator */}
          {isReacting && (
            <div className="mt-2.5 flex items-center gap-2 text-[13px] text-zinc-500 dark:text-zinc-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3898FF]" />
              <span>Cast & fans are replying (plus new follows)...</span>
            </div>
          )}

          {/* Inline reply box */}
          {replyOpen && (
            <form onSubmit={handleReply} className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to @${post.authorHandle}...`}
                maxLength={400}
                autoFocus
                className="flex-1 min-w-0 px-3.5 py-2 text-[14px] rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || submitting}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Reply
              </button>
            </form>
          )}

          {/* Replies list (Status AI flat comment rows with Heart | Reply) */}
          {expanded && post.replies.length > 0 && (
            <div className="mt-3 pt-1 border-t border-zinc-200 dark:border-zinc-800/80 divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {post.replies.map((reply) => (
                <div key={reply.id} className="flex gap-2.5 py-3">
                  <button
                    type="button"
                    onClick={() => onAuthorClick?.(reply.authorId, reply.authorHandle)}
                    className="shrink-0 h-fit rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3898FF]"
                  >
                    <Avatar
                      src={reply.authorAvatarUrl}
                      alt={reply.authorName}
                      initials={reply.authorInitials}
                      accent={reply.authorAccent}
                      fallbackVariant={reply.authorId === 'user' ? 'silhouette' : 'initials'}
                      size="sm"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 text-[13.5px]">
                      <button
                        type="button"
                        onClick={() => onAuthorClick?.(reply.authorId, reply.authorHandle)}
                        className="font-semibold text-zinc-900 dark:text-white hover:underline"
                      >
                        {reply.authorName}
                      </button>
                      {reply.authorVerified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#3898FF] shrink-0" />
                      )}
                      <span className="text-zinc-500 dark:text-zinc-400">@{reply.authorHandle}</span>
                    </div>
                    <p className="mt-1 text-[14px] leading-snug text-zinc-800 dark:text-zinc-100 break-words">
                      <RichText text={reply.content} onMentionClick={onMentionClick} />
                    </p>
                    <div className="mt-1.5 flex items-center gap-2.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      <button
                        type="button"
                        onClick={() => onToggleReplyLike(post.id, reply.id)}
                        className={`inline-flex items-center gap-1 transition-colors ${
                          reply.likedByUser
                            ? 'text-rose-500'
                            : 'hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${reply.likedByUser ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{formatCompact(reply.likes)}</span>
                      </button>
                      <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">|</span>
                      <button
                        type="button"
                        onClick={() => startReplyTo(reply.authorHandle)}
                        className="font-medium hover:text-[#3898FF] transition-colors"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-4 pt-2.5">
                {onLoadMoreReplies && (
                  <button
                    type="button"
                    disabled={isLoadingMoreReplies}
                    onClick={() => void onLoadMoreReplies(post.id)}
                    className="text-[12px] font-medium text-[#3898FF] hover:underline inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isLoadingMoreReplies && <Loader2 className="w-3 h-3 animate-spin" />}
                    {isLoadingMoreReplies ? 'Cast & fans replying...' : 'More replies'}
                  </button>
                )}
                {post.replies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                  >
                    Hide replies
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
