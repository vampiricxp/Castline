import { ArrowDownRight, ArrowUpRight, RotateCcw, Sparkles, TrendingDown, Users, X } from 'lucide-react';
import { ActionOutcomeSummary } from '../types';
import { Avatar } from './Avatar';

interface OutcomeSheetProps {
  outcome: ActionOutcomeSummary | null;
  onClose: () => void;
  onUndo?: () => void;
}

function barColor(pct: number): string {
  if (pct >= 65) return 'bg-emerald-500';
  if (pct >= 35) return 'bg-amber-400';
  return 'bg-rose-500';
}

export function OutcomeSheet({ outcome, onClose, onUndo }: OutcomeSheetProps) {
  if (!outcome) return null;

  const isPositiveXp = outcome.xpDelta >= 0;
  const levelDelta = outcome.levelDelta ?? 0;

  const presenceEntries = [
    { key: 'humor', label: 'Humor', emoji: '😂', delta: outcome.presenceDeltas.humor || 0 },
    { key: 'aura', label: 'Aura', emoji: '🌟', delta: outcome.presenceDeltas.aura || 0 },
    { key: 'drama', label: 'Drama', emoji: '🔥', delta: outcome.presenceDeltas.drama || 0 },
    { key: 'charisma', label: 'Charisma', emoji: '✨', delta: outcome.presenceDeltas.charisma || 0 },
  ].filter((e) => e.delta !== 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Score Changes"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto bg-[#17181C] rounded-t-3xl sm:rounded-2xl border-t sm:border border-zinc-800 shadow-2xl text-zinc-100 animate-enter"
      >
        {/* Top free undo strip */}
        {outcome.canUndo && onUndo && (
          <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="w-4 h-4" />
              Undo last action (free)
            </button>
            <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div
                className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${
                  isPositiveXp ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isPositiveXp ? <Sparkles className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                <span className="font-mono tabular-nums">
                  {isPositiveXp ? `+${outcome.xpDelta}` : outcome.xpDelta} pts
                </span>
              </div>
              <h3 className="font-display font-bold text-[18px] text-white mt-0.5">
                {outcome.label}
              </h3>
            </div>
            {!(outcome.canUndo && onUndo) && (
              <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {levelDelta !== 0 && typeof outcome.newLevel === 'number' && (
            <div
              className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-3 ${
                levelDelta > 0
                  ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/12 border-rose-500/30 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 font-display font-bold text-[14px]">
                {levelDelta > 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span>{levelDelta > 0 ? 'Level Up!' : 'Level Down'}</span>
              </div>
              <span className="font-mono tabular-nums text-[13px] font-semibold">
                Lvl {outcome.newLevel}
              </span>
            </div>
          )}

          {typeof outcome.newLevel === 'number' && typeof outcome.newXp === 'number' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px] text-zinc-400">
                <span className="font-semibold text-zinc-200">Level {outcome.newLevel}</span>
                <span className="font-mono tabular-nums">{outcome.newXp} / 170 pts</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${isPositiveXp ? 'bg-[#3898FF]' : 'bg-rose-500'}`}
                  style={{ width: `${Math.max(4, Math.min(100, (outcome.newXp / 170) * 100))}%` }}
                />
              </div>
            </div>
          )}

          {/* Score Changes Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-[#1F2127] border border-zinc-800/80 text-center">
              <div className="flex justify-center text-zinc-400 mb-1">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-[11px] text-zinc-400">Followers</div>
              <div
                className={`font-mono tabular-nums font-bold text-[14px] mt-0.5 ${
                  outcome.followerDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {outcome.followerDelta >= 0 ? `+${outcome.followerDelta}` : outcome.followerDelta}
              </div>
            </div>

            {presenceEntries.slice(0, 2).map((entry) => (
              <div key={entry.key} className="p-3 rounded-xl bg-[#1F2127] border border-zinc-800/80 text-center">
                <div className="text-[16px] mb-0.5">{entry.emoji}</div>
                <div className="text-[11px] text-zinc-400">{entry.label}</div>
                <div
                  className={`font-mono tabular-nums font-bold text-[14px] mt-0.5 ${
                    entry.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {entry.delta >= 0 ? `+${entry.delta.toFixed(1)}%` : `${entry.delta.toFixed(1)}%`}
                </div>
              </div>
            ))}
          </div>

          {outcome.summaryNote && (
            <div className="p-3.5 rounded-xl bg-[#1F2127] border border-zinc-800/80 text-[13.5px] leading-snug text-zinc-300">
              {outcome.summaryNote}
            </div>
          )}

          {/* Relationships */}
          {outcome.relationshipUpdates.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-display font-semibold text-[14px] text-zinc-200">Relationships</h4>
              {outcome.relationshipUpdates.map((rel) => (
                <div key={rel.characterId} className="p-3.5 rounded-xl bg-[#1F2127] border border-zinc-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={rel.avatarUrl}
                        alt={rel.name}
                        initials={rel.avatarInitials}
                        accent={rel.avatarAccent}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-[14px] text-white truncate">{rel.name}</div>
                        <div className="text-[12px] text-zinc-400 truncate">@{rel.handle}</div>
                      </div>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-semibold text-[13px] ${
                        rel.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {rel.delta >= 0 ? `+${rel.delta.toFixed(1)}%` : `${rel.delta.toFixed(1)}%`}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-2.5 flex-1 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor(rel.newPercent)}`}
                        style={{ width: `${Math.max(4, Math.min(100, rel.newPercent))}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-[12.5px] text-zinc-200 w-12 text-right">
                      {rel.newPercent.toFixed(1)}%
                    </span>
                  </div>

                  {rel.note && (
                    <p className="mt-2 text-[12.5px] text-zinc-400 leading-snug">{rel.note}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white font-semibold text-[14px] transition-colors"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
