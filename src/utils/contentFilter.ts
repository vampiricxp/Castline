import { ContentRating, Post } from '../types';

export interface ContentRatingMeta {
  id: ContentRating;
  shortLabel: string;
  title: string;
  description: string;
}

export const CONTENT_RATING_OPTIONS: ContentRatingMeta[] = [
  {
    id: 'safe',
    shortLabel: 'Family',
    title: 'Family Friendly (All Ages)',
    description: 'Clean, lighthearted fandom posts and chats with no profanity, alcohol, or mature themes.',
  },
  {
    id: 'standard',
    shortLabel: '13+',
    title: 'Standard (13+)',
    description: 'Classic social drama, rivalries, teasing, and gossip without heavy swearing or mature themes.',
  },
  {
    id: 'mature',
    shortLabel: '18+',
    title: '18+ Version (Mature)',
    description: 'Bold flirting, suggestive fade-to-black romance tension, nightlife, sharper roasting, and adult language. Non-explicit.',
  },
];

const MATURE_PATTERN =
  /\b(18\+|nsfw|explicit|hookup|hook up|one[- ]night|drunk|wasted|blackout|hangover|hangovers|vodka|tequila|whiskey|champagne|bars?\b|clubbing|afterparty|strip|shirtless|bed ?room|make ?out|making out|affair|scandal|damn|hell|shit|asshole|bitch|fuck|fucking|bs|wtf|stfu)\b/i;

export function getRatingMeta(rating: ContentRating): ContentRatingMeta {
  return CONTENT_RATING_OPTIONS.find((o) => o.id === rating) ?? CONTENT_RATING_OPTIONS[1];
}

export function findMutedWordMatch(text: string, mutedWords: string[]): string | null {
  if (!text || !Array.isArray(mutedWords) || mutedWords.length === 0) return null;
  const lower = text.toLowerCase();
  for (const raw of mutedWords) {
    const clean = raw.trim().toLowerCase();
    if (clean && lower.includes(clean)) return raw.trim();
  }
  return null;
}

export function getPostFilterReason(
  post: Post,
  contentFilter: ContentRating,
  hideSensitivePosts: boolean,
  mutedWords: string[]
): { kind: 'muted' | 'sensitive'; label: string } | null {
  const combined = `${post.content} ${post.quoteOf?.content || ''}`;
  const mutedMatch = findMutedWordMatch(combined, mutedWords);
  if (mutedMatch) {
    return { kind: 'muted', label: `Contains muted word "${mutedMatch}"` };
  }

  if (hideSensitivePosts && contentFilter !== 'mature') {
    if (post.isSensitive) {
      return { kind: 'sensitive', label: 'Marked 18+ / sensitive content' };
    }
    if (contentFilter === 'safe' && MATURE_PATTERN.test(combined)) {
      return { kind: 'sensitive', label: 'Filtered by Safe mode (mature language or themes)' };
    }
  }

  return null;
}
