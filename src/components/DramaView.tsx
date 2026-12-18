import { useState } from 'react';
import { Flame, Loader2, Send } from 'lucide-react';
import { Post, TrendItem } from '../types';
import { PostCard } from './PostCard';

interface DramaViewProps {
  posts: Post[];
  trends: TrendItem[];
  timestampMode: 'relative' | 'exact';
  isGeneratingDrama: boolean;
  dramaError: string | null;
  onStirDrama: (customTopic?: string) => Promise<void>;
  getFilterReason?: (post: Post) => { kind: 'muted' | 'sensitive'; label: string } | null;
  postHandlers: {
    onToggleLike: (postId: string) => void;
    onToggleRepost: (postId: string) => void;
    onToggleBookmark: (postId: string) => void;
    onToggleReplyLike: (postId: string, replyId: string) => void;
    onReplySubmit: (postId: string, content: string) => Promise<void>;
    onLoadMoreReplies?: (postId: string) => Promise<void>;
    onDeletePost: (postId: string) => void;
    onAuthorClick?: (authorId: string, handle: string) => void;
    onMentionClick?: (handle: string) => void;
  };
}

const DRAMA_STARTERS = [
  'Leaked text screenshot',
  'Spotted together late',
  'Shipping war explodes',
  'Secret rivalry exposed',
];

export function DramaView({
  posts,
  trends,
  timestampMode,
  isGeneratingDrama,
  dramaError,
  onStirDrama,
  getFilterReason,
  postHandlers,
}: DramaViewProps) {
  const [topic, setTopic] = useState('');
  const dramaPosts = posts.filter((p) => p.isDrama || p.tag === 'GMZ' || p.tag === 'Drama' || p.tag === 'Breaking' || p.tag === 'Scandal');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGeneratingDrama) return;
    await onStirDrama(topic.trim() || undefined);
    setTopic('');
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-[44px] lg:top-0 z-20 px-4 sm:px-5 py-3 bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[19px] text-zinc-900 dark:text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-500" />
            Drama & GMZ
          </h1>
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
            Plot-relevant rumors, sightings, leaks, and timeline chaos
          </p>
        </div>
        <button
          type="button"
          disabled={isGeneratingDrama}
          onClick={() => void onStirDrama()}
          className="px-3.5 py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {isGeneratingDrama ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Flame className="w-3.5 h-3.5" />}
          Stir Drama
        </button>
      </header>

      {/* Custom Drama Prompt */}
      <form
        onSubmit={handleSubmit}
        className="px-4 sm:px-5 py-4 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#16181D]"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={240}
            placeholder="Pitch a rumor or scandal (optional) — e.g., caught whispering backstage..."
            className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white dark:bg-[#1F2127] border border-zinc-200 dark:border-zinc-700 text-[14px] text-zinc-900 dark:text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
          />
          <button
            type="submit"
            disabled={isGeneratingDrama}
            className="h-10 px-4 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            Drop
          </button>
        </div>
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5 text-[12px]">
          {DRAMA_STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setTopic(s)}
              className="px-3 py-1 rounded-full bg-white dark:bg-[#1F2127] border border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:border-red-500 whitespace-nowrap shrink-0 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
        {dramaError && (
          <p className="mt-2 text-[13px] text-rose-500">{dramaError}</p>
        )}
      </form>

      {/* Active Drama Trends strip */}
      {trends.length > 0 && (
        <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 dark:border-zinc-800/80 flex items-center gap-4 overflow-x-auto text-[13px]">
          {trends.slice(0, 4).map((t) => (
            <div key={t.id} className="shrink-0">
              <span className="font-semibold text-zinc-900 dark:text-white">{t.topic}</span>
              <span className="text-zinc-500 dark:text-zinc-400 ml-1.5 font-mono text-[11.5px]">{t.postCountLabel}</span>
            </div>
          ))}
        </div>
      )}

      {/* Drama Feed */}
      <div>
        {dramaPosts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[15px] font-medium text-zinc-700 dark:text-zinc-300">No drama headlines yet</p>
            <p className="mt-1 text-[13.5px] text-zinc-500 dark:text-zinc-400">
              Tap Stir Drama above to drop a GMZ sighting, leaked rumor, or shipping-war post tied to your cast.
            </p>
          </div>
        ) : (
          dramaPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              timestampMode={timestampMode}
              filterReason={getFilterReason?.(post) ?? null}
              defaultExpanded
              {...postHandlers}
            />
          ))
        )}
      </div>
    </div>
  );
}
