import { Character, ChatMessage, ChatThread, ContentRating, Persona, Post, SocialPresence, StoryEvent, TrendItem, World } from '../types';

let currentContentRating: ContentRating = 'standard';

export function setApiContentRating(rating: ContentRating) {
  currentContentRating = rating;
}

const SERVER_URL_KEY = 'castline_server_url';
const DEFAULT_SHARED_SERVER = 'https://ais-pre-jm26b6o7u7rnmlrxq7u7tp-306283551316.europe-west2.run.app';

export function getStoredServerUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(SERVER_URL_KEY) || '';
}

export function setStoredServerUrl(url: string) {
  if (typeof window === 'undefined') return;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    window.localStorage.setItem(SERVER_URL_KEY, cleaned);
  } else {
    window.localStorage.removeItem(SERVER_URL_KEY);
  }
}

export function isNativeAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
}

function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const custom = getStoredServerUrl();
  if (custom) return `${custom}${path}`;
  const envBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (envBase && isNativeAndroidApp()) return `${envBase}${path}`;
  if (isNativeAndroidApp()) return `${DEFAULT_SHARED_SERVER}${path}`;
  return path;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const payload =
    body && typeof body === 'object' && !Array.isArray(body)
      ? { contentRating: currentContentRating, ...(body as Record<string, unknown>) }
      : body;
  const res = await fetch(resolveApiUrl(url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface ReplyCharacterDelta {
  characterId: string;
  delta: number;
  note?: string;
  currentlyFeeling?: string;
  memory?: string;
}

export interface ChatReplyResponse {
  messages: Array<{ characterId: string; content: string; mood?: string }>;
  relationshipDeltas: ReplyCharacterDelta[];
  newMemories: Array<{ characterId: string; memory: string }>;
  suggestedReplies: string[];
}

export async function requestChatReply(params: {
  world: World;
  thread: ChatThread;
  participants: Character[];
  messages: ChatMessage[];
  nudgeMode?: boolean;
}): Promise<ChatReplyResponse> {
  const recentFeedContext = params.world.posts
    .slice(0, 4)
    .map((p) => `@${p.authorHandle}: ${p.content}`)
    .join(' | ');
  const recentActivities = params.world.activities
    .slice(0, 3)
    .map((a) => `Day ${a.day} "${a.title}": ${a.outcome}`)
    .join(' | ');

  return postJson<ChatReplyResponse>('/api/chat/reply', {
    worldName: params.world.name,
    worldSetting: params.world.setting,
    storySummary: params.world.storySummary,
    day: params.world.day,
    persona: params.world.persona,
    participants: params.participants,
    isGroup: params.thread.isGroup,
    threadTitle: params.thread.title,
    conversationSummary: params.thread.summary,
    messages: params.messages,
    nudgeMode: Boolean(params.nudgeMode),
    recentFeedContext,
    recentActivities,
  });
}

export interface ProactiveDmResponse {
  messages: Array<{ content: string; mood?: string }>;
  currentlyFeeling?: string;
  suggestedReplies?: string[];
}

export async function requestProactiveDm(params: {
  world: World;
  character: Character;
  existingMessages: ChatMessage[];
}): Promise<ProactiveDmResponse> {
  return postJson<ProactiveDmResponse>('/api/chat/proactive', {
    worldName: params.world.name,
    worldSetting: params.world.setting,
    storySummary: params.world.storySummary,
    day: params.world.day,
    persona: params.world.persona,
    character: params.character,
    recentPosts: params.world.posts.slice(0, 5).map((p) => ({ authorName: p.authorName, content: p.content })),
    recentActivities: params.world.activities.slice(0, 3).map((a) => `Day ${a.day} ${a.title}: ${a.outcome}`).join(' | '),
    existingMessages: params.existingMessages.slice(-8),
  });
}

export async function requestChatSummary(params: {
  existingSummary: string;
  messagesToFold: ChatMessage[];
  personaName: string;
}): Promise<{ summary: string }> {
  return postJson<{ summary: string }>('/api/chat/summarize', params);
}

export interface FeedReactResponse {
  likes: number;
  reposts: number;
  views?: number;
  xpDelta?: number;
  followerDelta: number;
  summaryNote?: string;
  presenceDeltas?: Partial<SocialPresence>;
  replies: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
  quotePost?: { characterId?: string; content?: string };
  newTrend?: { category?: string; topic?: string; summary?: string };
  relationshipDeltas?: ReplyCharacterDelta[];
  newMemories?: Array<{ characterId: string; memory: string }>;
}

export async function requestFeedReactions(params: {
  world: World;
  postContent: string;
  parentPost?: Post;
}): Promise<FeedReactResponse> {
  return postJson<FeedReactResponse>('/api/feed/react', {
    worldName: params.world.name,
    worldSetting: params.world.setting,
    storySummary: params.world.storySummary,
    day: params.world.day,
    persona: params.world.persona,
    characters: params.world.characters,
    postContent: params.postContent,
    parentPost: params.parentPost
      ? { authorHandle: params.parentPost.authorHandle, content: params.parentPost.content }
      : undefined,
  });
}

export interface FeedGenerateResponse {
  posts: Array<{
    characterId: string;
    authorName?: string;
    authorHandle?: string;
    tag?: string;
    content: string;
    likes: number;
    reposts: number;
    replies?: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
  }>;
  trend?: { category?: string; topic?: string; summary?: string };
}

export async function requestFreshFeed(world: World): Promise<FeedGenerateResponse> {
  return postJson<FeedGenerateResponse>('/api/feed/generate', {
    worldName: world.name,
    worldSetting: world.setting,
    storySummary: world.storySummary,
    day: world.day,
    persona: world.persona,
    characters: world.characters,
    recentPosts: world.posts.slice(0, 6).map((p) => ({ authorHandle: p.authorHandle, content: p.content })),
    currentTrends: world.trends.slice(0, 4).map((t: TrendItem) => ({ topic: t.topic })),
  });
}

export interface ThreadRepliesResponse {
  replies: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
}

export async function requestMoreThreadReplies(world: World, post: Post): Promise<ThreadRepliesResponse> {
  return postJson<ThreadRepliesResponse>('/api/feed/thread-replies', {
    worldName: world.name,
    worldSetting: world.setting,
    day: world.day,
    persona: world.persona,
    characters: world.characters,
    post: { authorName: post.authorName, authorHandle: post.authorHandle, content: post.content },
    existingReplies: post.replies.slice(-8).map((r) => ({ authorHandle: r.authorHandle, content: r.content })),
  });
}

export interface BotWaveResponse {
  interactions: Array<{
    postId: string;
    likeDelta?: number;
    repostDelta?: number;
    replies: Array<{ fanName: string; fanHandle: string; content: string }>;
  }>;
}

export async function requestBotWave(world: World, posts: Post[]): Promise<BotWaveResponse> {
  return postJson<BotWaveResponse>('/api/feed/bot-wave', {
    worldName: world.name,
    worldSetting: world.setting,
    day: world.day,
    persona: world.persona,
    posts: posts.slice(0, 4).map((p) => ({
      id: p.id,
      authorName: p.authorName,
      authorHandle: p.authorHandle,
      content: p.content,
      existingHandles: p.replies.map((r) => r.authorHandle),
    })),
  });
}

export interface DramaGenerateResponse {
  posts: Array<{
    characterId: string;
    outletName?: string;
    outletHandle?: string;
    tag?: string;
    content: string;
    likes?: number;
    reposts?: number;
    replies?: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
  }>;
  trend?: { category?: string; topic?: string; summary?: string };
  urgentDm?: { characterId?: string; content?: string; mood?: string };
  storyNote?: string;
}

export async function requestDramaDrop(world: World, customTopic?: string): Promise<DramaGenerateResponse> {
  return postJson<DramaGenerateResponse>('/api/drama/generate', {
    worldName: world.name,
    worldSetting: world.setting,
    storySummary: world.storySummary,
    day: world.day,
    persona: world.persona,
    characters: world.characters,
    recentPosts: world.posts.slice(0, 6).map((p) => ({ authorHandle: p.authorHandle, content: p.content })),
    recentActivities: world.activities.slice(0, 3).map((a) => `Day ${a.day} ${a.title}: ${a.outcome}`).join(' | '),
    customTopic,
  });
}

export interface ActivityRunResponse {
  outcome: string;
  summaryNote?: string;
  followerDelta: number;
  xpDelta: number;
  presenceDeltas?: Partial<SocialPresence>;
  relationshipDeltas?: ReplyCharacterDelta[];
  spottedPost?: {
    outletName?: string;
    outletHandle?: string;
    content?: string;
    likes?: number;
    reposts?: number;
    replies?: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
  };
  followUpDm?: { characterId?: string; content?: string; mood?: string };
  storyNote?: string;
}

export async function requestRunActivity(params: {
  world: World;
  participants: Character[];
  title: string;
  description: string;
  timeLabel: string;
}): Promise<ActivityRunResponse> {
  return postJson<ActivityRunResponse>('/api/activity/run', {
    worldName: params.world.name,
    worldSetting: params.world.setting,
    storySummary: params.world.storySummary,
    day: params.world.day,
    timeLabel: params.timeLabel,
    persona: params.world.persona,
    participants: params.participants,
    title: params.title,
    description: params.description,
  });
}

export interface FandomCharacterSuggestion {
  name: string;
  handle: string;
  fandom: string;
  role: string;
  bio: string;
  personality: string;
  textingStyle: string;
  relationshipLabel?: string;
  mood?: string;
  currentlyFeeling?: string;
  followers?: number;
  openingDm?: string;
}

export async function requestFandomCharacters(params: {
  fandoms: string[];
  existingNames: string[];
  customSearch?: string;
}): Promise<{ characters: FandomCharacterSuggestion[] }> {
  return postJson<{ characters: FandomCharacterSuggestion[] }>('/api/fandoms/characters', params);
}

export interface ImportedStatusWorld {
  name: string;
  tagline: string;
  setting: string;
  storySummary?: string;
  genre?: string;
  day?: number;
  fandoms?: string[];
  persona?: {
    name?: string;
    handle?: string;
    bio?: string;
    followers?: number;
    level?: number;
    xp?: number;
    mainGoal?: string;
    reputationTitle?: string;
    presence?: Partial<SocialPresence>;
  };
  characters: Array<{
    name: string;
    handle: string;
    fandom?: string;
    role: string;
    bio: string;
    personality: string;
    textingStyle: string;
    relationshipScore?: number;
    relationshipLabel?: string;
    relationshipNote?: string;
    mood?: string;
    currentlyFeeling?: string;
    followers?: number;
    memories?: string[];
  }>;
  posts?: Array<{
    authorName: string;
    authorHandle?: string;
    content: string;
    tag?: string;
    day?: number;
    likes?: number;
    reposts?: number;
    isDrama?: boolean;
    replies?: Array<{
      authorName: string;
      authorHandle?: string;
      content: string;
    }>;
  }>;
  threads?: Array<{
    title?: string;
    isGroup?: boolean;
    participantNames: string[];
    summary?: string;
    messages: Array<{
      sender: string;
      content: string;
      mood?: string;
    }>;
  }>;
  activities?: Array<{
    title: string;
    description?: string;
    outcome: string;
    day?: number;
    timeLabel?: string;
    participantNames?: string[];
  }>;
  trends?: Array<{ category?: string; topic: string; summary: string }>;
  openingDms?: Array<{ characterIndex: number; content: string }>;
}

export async function requestImportStatusWorld(params: {
  rawText: string;
  images?: Array<{ mimeType: string; data: string }>;
  mode?: 'new' | 'merge';
  existingContext?: string;
}): Promise<ImportedStatusWorld> {
  return postJson<ImportedStatusWorld>('/api/world/import-status', params);
}

export interface EventTriggerResponse {
  post: {
    characterId: string;
    pressName?: string;
    pressHandle?: string;
    content: string;
    likes?: number;
    reposts?: number;
    replies?: Array<{ characterId: string; fanName?: string; fanHandle?: string; content: string }>;
  };
  urgentDm: { characterId: string; content: string; mood?: string };
  trend?: { category?: string; topic?: string; summary?: string };
  followerDelta: number;
  storyNote?: string;
}

export async function requestEventTrigger(world: World, event: StoryEvent): Promise<EventTriggerResponse> {
  return postJson<EventTriggerResponse>('/api/event/trigger', {
    worldName: world.name,
    worldSetting: world.setting,
    storySummary: world.storySummary,
    day: world.day,
    persona: world.persona,
    characters: world.characters,
    eventTitle: event.title,
    eventPrompt: event.prompt,
  });
}

export interface WorldGenerateResponse {
  name: string;
  tagline: string;
  setting: string;
  genre: string;
  reputationTitle?: string;
  mainGoal?: string;
  personaBio?: string;
  characters: Array<{
    name: string;
    handle: string;
    fandom?: string;
    role: string;
    bio: string;
    personality: string;
    textingStyle: string;
    relationshipScore: number;
    relationshipLabel: string;
    mood?: string;
    currentlyFeeling?: string;
    followers?: number;
  }>;
  posts: Array<{
    characterIndex: number;
    content: string;
    tag?: string;
    likes?: number;
    reposts?: number;
  }>;
  trends: Array<{ category: string; topic: string; summary: string }>;
  events: Array<{ title: string; category: string; description: string; prompt: string }>;
  openingDm?: { characterIndex: number; content: string };
}

export async function requestGenerateWorld(prompt: string, persona: Persona, fandoms?: string[]): Promise<WorldGenerateResponse> {
  return postJson<WorldGenerateResponse>('/api/world/generate', {
    prompt,
    personaName: persona.name,
    personaHandle: persona.handle,
    fandoms,
  });
}
