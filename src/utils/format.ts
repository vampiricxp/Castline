export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatCompact(num: number): string {
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(num);
}

export function formatTimestamp(iso: string, mode: 'relative' | 'exact' = 'relative'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (mode === 'exact') {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 45) return 'now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getRelationshipColorClass(score: number): string {
  if (score >= 60) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 20) return 'text-blue-600 dark:text-blue-400';
  if (score <= -40) return 'text-rose-600 dark:text-rose-400';
  if (score <= -15) return 'text-amber-600 dark:text-amber-400';
  return 'text-zinc-600 dark:text-zinc-400';
}

export function getRelationshipBarColor(score: number): string {
  if (score >= 60) return 'bg-emerald-500';
  if (score >= 20) return 'bg-blue-600';
  if (score <= -40) return 'bg-rose-500';
  if (score <= -15) return 'bg-amber-500';
  return 'bg-zinc-400 dark:bg-zinc-500';
}

export function deriveRelationshipLabel(score: number, currentLabel?: string): string {
  if (currentLabel && Math.abs(score) < 10) return currentLabel;
  if (score >= 85) return 'Inner Circle';
  if (score >= 60) return 'Close Friend';
  if (score >= 30) return 'Trusted';
  if (score >= 10) return 'Warm';
  if (score <= -70) return 'Nemesis';
  if (score <= -40) return 'Rival';
  if (score <= -15) return 'Tense';
  return currentLabel || 'Acquaintance';
}

export const AVATAR_ACCENTS = [
  'bg-blue-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-slate-700',
  'bg-teal-600',
  'bg-indigo-600',
  'bg-orange-600',
];

export function pickAccent(index: number): string {
  return AVATAR_ACCENTS[Math.abs(index) % AVATAR_ACCENTS.length];
}

/** Formats *action* roleplay cues as subtle italics without raw HTML injection. */
export function splitRoleplaySegments(text: string): Array<{ text: string; isAction: boolean }> {
  const parts: Array<{ text: string; isAction: boolean }> = [];
  const regex = /(\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), isAction: false });
    }
    parts.push({ text: match[0].slice(1, -1), isAction: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), isAction: false });
  }
  return parts.length > 0 ? parts : [{ text, isAction: false }];
}
