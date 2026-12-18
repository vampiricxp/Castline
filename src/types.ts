export type NavTab =
  | 'feed'
  | 'drama'
  | 'messages'
  | 'notifications'
  | 'cast'
  | 'worlds'
  | 'profile';

export interface SocialPresence {
  humor: number; // 0 to 100
  aura: number; // 0 to 100
  drama: number; // 0 to 100
  charisma: number; // 0 to 100
}

export interface Persona {
  name: string;
  handle: string;
  bio: string;
  location: string;
  avatarUrl?: string;
  bannerUrl?: string;
  avatarInitials: string;
  avatarAccent: string;
  followers: number;
  following: number;
  reputationTitle: string;
  verified: boolean;
  xp: number;
  level: number;
  mainGoal: string;
  goalProgress: number; // 0-100
  presence: SocialPresence;
}

export interface Character {
  id: string;
  name: string;
  handle: string;
  fandom?: string;
  isCanon?: boolean;
  role: string;
  bio: string;
  personality: string;
  textingStyle: string;
  avatarUrl?: string;
  bannerColor?: string;
  avatarInitials: string;
  avatarAccent: string;
  verified: boolean;
  followers: number;
  relationshipScore: number; // -100 to 100 (mapped to 0%–100% Status AI style bar)
  relationshipLabel: string; // e.g., "Secret lovers", "Best Friends", "Rivals"
  relationshipNote?: string; // Short dynamic line like "Playful teasing keeps your sparks flying"
  mood: string;
  currentlyFeeling?: string; // Status AI inner monologue about the user
  memories: string[];
  isUserFollowing: boolean;
  proactiveEnabled?: boolean; // Can message the user first!
}

export interface PostReply {
  id: string;
  authorId: string; // 'user' or character.id or 'fan:<name>'
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  authorInitials: string;
  authorAccent: string;
  authorVerified: boolean;
  content: string;
  createdAt: string;
  likes: number;
  likedByUser: boolean;
}

export interface Post {
  id: string;
  authorId: string; // 'user' or character.id or 'press:<name>'
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  authorInitials: string;
  authorAccent: string;
  authorVerified: boolean;
  content: string;
  createdAt: string;
  day?: number;
  views?: number;
  likes: number;
  reposts: number;
  likedByUser: boolean;
  repostedByUser: boolean;
  bookmarkedByUser: boolean;
  imageUrl?: string;
  imageCaption?: string;
  quoteOf?: {
    postId: string;
    authorName: string;
    authorHandle: string;
    content: string;
  };
  tag?: string; // e.g., "GMZ", "Drama", "Breaking", "Activity"
  isDrama?: boolean;
  isSensitive?: boolean;
  replies: PostReply[];
}

export interface ChatMessage {
  id: string;
  senderId: string; // 'user' or character.id or 'system'
  senderName: string;
  content: string;
  createdAt: string;
  mood?: string;
  replyToId?: string;
  replyToSnippet?: string;
  likedByUser?: boolean;
  isProactive?: boolean;
}

export interface ChatThread {
  id: string;
  isGroup: boolean;
  title: string;
  participantIds: string[];
  messages: ChatMessage[];
  summary: string;
  summarizedCount: number;
  unreadCount: number;
  lastActivityAt: string;
  suggestedReplies: string[];
}

export interface ActivityEntry {
  id: string;
  title: string;
  description: string;
  characterIds: string[];
  day: number;
  timeLabel: string;
  outcome: string;
  followerDelta: number;
  xpDelta: number;
  createdAt: string;
  dramaPostId?: string;
}

export interface StoryCircle {
  id: string;
  characterId: string; // 'user' or character.id
  name: string;
  avatarUrl?: string;
  avatarInitials: string;
  avatarAccent: string;
  caption: string;
  imageUrl?: string;
  createdAt: string;
  viewed: boolean;
}

export interface TrendItem {
  id: string;
  category: string;
  topic: string;
  postCountLabel: string;
  heat: number;
  summary: string;
}

export interface StoryEvent {
  id: string;
  title: string;
  category: string;
  description: string;
  prompt: string;
  triggered?: boolean;
}

export interface NotificationItem {
  id: string;
  type: 'reply' | 'mention' | 'like' | 'repost' | 'dm' | 'follow' | 'event' | 'relationship' | 'drama' | 'activity';
  actorName: string;
  actorHandle: string;
  actorAvatarUrl?: string;
  actorInitials: string;
  actorAccent: string;
  text: string;
  targetPostId?: string;
  targetThreadId?: string;
  day?: number;
  createdAt: string;
  read: boolean;
}

export interface ActionOutcomeSummary {
  id: string;
  label: string;
  summaryNote: string;
  xpDelta: number;
  levelDelta?: number;
  newLevel?: number;
  newXp?: number;
  followerDelta: number;
  presenceDeltas: Partial<SocialPresence>;
  relationshipUpdates: Array<{
    characterId: string;
    name: string;
    handle: string;
    avatarUrl?: string;
    avatarInitials: string;
    avatarAccent: string;
    delta: number; // percentage delta
    newPercent: number; // 0-100
    note: string;
  }>;
  canUndo?: boolean;
}

export interface World {
  id: string;
  name: string;
  tagline: string;
  setting: string;
  genre: string;
  fandoms: string[];
  day: number;
  bannerUrl?: string;
  bannerAccent: string;
  persona: Persona;
  characters: Character[];
  posts: Post[];
  threads: ChatThread[];
  activities: ActivityEntry[];
  stories: StoryCircle[];
  trends: TrendItem[];
  events: StoryEvent[];
  notifications: NotificationItem[];
  storySummary: string;
  createdAt: string;
  updatedAt: string;
}

export type ContentRating = 'safe' | 'standard' | 'mature';

export interface AppState {
  activeWorldId: string;
  worlds: World[];
  theme: 'light' | 'dark';
  autoReplies: boolean;
  autoProactiveDms: boolean;
  showTimestamps: 'relative' | 'exact';
  selectedFandoms: string[];
  contentFilter: ContentRating;
  hideSensitivePosts: boolean;
  mutedWords: string[];
  hasChosenVersion?: boolean;
}
