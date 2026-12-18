import { Loader2, MessageSquare, Zap } from 'lucide-react';
import { Character, StoryEvent, TrendItem, World } from '../types';
import { Avatar } from './Avatar';
import { formatCompact, getRelationshipColorClass } from '../utils/format';

interface RightRailProps {
  world: World;
  triggeringEventId: string | null;
  onTriggerEvent: (event: StoryEvent) => Promise<void>;
  onOpenDm: (character: Character) => void;
  onOpenActivity: () => void;
  onOpenFandomPicker: () => void;
  onNavigateTab: (tab: 'cast' | 'worlds' | 'profile' | 'drama') => void;
}

export function RightRail({
  world,
  triggeringEventId,
  onTriggerEvent,
  onOpenDm,
  onOpenActivity,
  onOpenFandomPicker,
  onNavigateTab,
}: RightRailProps) {
  return (
    <aside className="hidden lg:flex flex-col w-[300px] xl:w-[330px] shrink-0 px-5 py-5 gap-6 sticky top-0 h-screen overflow-y-auto border-l border-zinc-200 dark:border-zinc-800/80 bg-[#FAFAFB] dark:bg-[#111215]">
      {/* World summary & stats */}
      <section className="pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-[15px] text-zinc-900 dark:text-white truncate">
            {world.name}
          </h2>
          <span className="text-[12px] font-mono tabular-nums text-amber-400 font-semibold whitespace-nowrap">
            Day {world.day}
          </span>
        </div>
        <p className="mt-1 text-[12.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
          {world.genre} · Lvl {world.persona.level}
        </p>
        <div className="mt-3.5 grid grid-cols-2 gap-4">
          <div>
            <div className="font-mono tabular-nums font-semibold text-[18px] text-zinc-900 dark:text-white">
              {formatCompact(world.persona.followers)}
            </div>
            <div className="text-[12px] text-zinc-500 dark:text-zinc-400">Followers</div>
          </div>
          <div>
            <div className="font-mono tabular-nums font-semibold text-[18px] text-zinc-900 dark:text-white">
              {world.threads.reduce((acc, t) => acc + t.messages.length, 0)}
            </div>
            <div className="text-[12px] text-zinc-500 dark:text-zinc-400">Messages</div>
          </div>
        </div>
        <div className="mt-3.5 flex gap-2">
          <button
            type="button"
            onClick={onOpenActivity}
            className="flex-1 py-2 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap"
          >
            + Activity
          </button>
          <button
            type="button"
            onClick={onOpenFandomPicker}
            className="flex-1 py-2 rounded-full bg-zinc-200 dark:bg-[#1F2127] hover:bg-zinc-300 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-[12.5px] font-semibold transition-colors whitespace-nowrap"
          >
            Fandoms
          </button>
        </div>
      </section>

      {/* Trending */}
      <section className="pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <h3 className="font-display font-bold text-[15px] text-zinc-900 dark:text-zinc-100 mb-3">
          Trending now
        </h3>
        <div className="space-y-3.5">
          {world.trends.slice(0, 4).map((trend: TrendItem) => (
            <div key={trend.id}>
              <div className="text-[12px] text-zinc-500 dark:text-zinc-400">
                {trend.category} · <span className="font-mono tabular-nums">{trend.postCountLabel}</span>
              </div>
              <div className="font-display font-semibold text-[14px] text-zinc-900 dark:text-zinc-100 mt-0.5">
                {trend.topic}
              </div>
              <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                {trend.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trigger Story Events */}
      <section className="pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <h3 className="font-display font-bold text-[15px] text-zinc-900 dark:text-zinc-100 mb-1">
          Story events
        </h3>
        <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mb-3">
          Shake up the feed and trigger urgent DMs anytime.
        </p>
        <div className="space-y-2.5">
          {world.events.slice(0, 3).map((ev) => {
            const busy = triggeringEventId === ev.id;
            return (
              <div key={ev.id} className="pb-2.5 border-b border-zinc-100 dark:border-zinc-800/50 last:border-b-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {ev.title}
                    </div>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      {ev.description}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(triggeringEventId)}
                  onClick={() => void onTriggerEvent(ev)}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Playing out...
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      {ev.triggered ? 'Trigger again' : 'Trigger event'}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Cast quick DMs */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-[15px] text-zinc-900 dark:text-zinc-100">
            Cast
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('cast')}
            className="text-[12px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            View all
          </button>
        </div>
        <div className="space-y-3">
          {world.characters.slice(0, 4).map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="sm" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {c.name}
                  </div>
                  <div className={`text-[12px] truncate ${getRelationshipColorClass(c.relationshipScore)}`}>
                    {c.relationshipLabel} · <span className="font-mono tabular-nums">{c.relationshipScore > 0 ? `+${c.relationshipScore}` : c.relationshipScore}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenDm(c)}
                className="p-2 rounded-lg text-zinc-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                title={`Message ${c.name}`}
                aria-label={`Message ${c.name}`}
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
