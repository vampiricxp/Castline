import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Compass,
  Feather,
  Flame,
  Home,
  ImagePlus,
  Loader2,
  MessageCircle,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Sun,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ActionOutcomeSummary,
  ActivityEntry,
  AppState,
  Character,
  ChatMessage,
  ChatThread,
  ContentRating,
  NavTab,
  NotificationItem,
  Persona,
  Post,
  PostReply,
  SocialPresence,
  StoryCircle,
  StoryEvent,
  TrendItem,
  World,
} from './types';
import {
  clearAppState,
  exportStateJson,
  importStateJson,
  loadAppState,
  saveAppState,
} from './utils/storage';
import {
  deriveRelationshipLabel,
  formatCompact,
  getInitials,
  pickAccent,
  uid,
} from './utils/format';
import {
  FandomCharacterSuggestion,
  ReplyCharacterDelta,
  requestBotWave,
  requestChatReply,
  requestChatSummary,
  requestDramaDrop,
  requestEventTrigger,
  requestFeedReactions,
  requestFreshFeed,
  requestGenerateWorld,
  requestImportStatusWorld,
  requestMoreThreadReplies,
  requestProactiveDm,
  requestRunActivity,
  setApiContentRating,
} from './services/api';
import { getPostFilterReason, getRatingMeta } from './utils/contentFilter';
import { AmbientAccount, findAmbientAccount } from './data/ambientAccounts';
import { Avatar } from './components/Avatar';
import { PostCard } from './components/PostCard';
import { ComposerModal } from './components/ComposerModal';
import { StoryComposerModal } from './components/StoryComposerModal';
import { MessagesView } from './components/MessagesView';
import { RightRail } from './components/RightRail';
import { CastView } from './components/CastView';
import { WorldsView, StatusImportPayload } from './components/WorldsView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { CharacterProfileView } from './components/CharacterProfileView';
import { DramaView } from './components/DramaView';
import { CreateActivityModal } from './components/CreateActivityModal';
import { OutcomeSheet } from './components/OutcomeSheet';
import { FandomPickerModal } from './components/FandomPickerModal';
import { AvatarMatchModal } from './components/AvatarMatchModal';
import { ContentFilterModal } from './components/ContentFilterModal';
import { VersionChoiceModal } from './components/VersionChoiceModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const XP_PER_LEVEL = 170;

function applyXpAndLevel(currentLevel: number, currentXp: number, xpDelta: number) {
  const safeLevel = Math.max(1, Math.round(currentLevel || 1));
  const safeXp = Math.max(0, Math.min(XP_PER_LEVEL - 1, Math.round(currentXp || 0)));
  const beforeTotal = (safeLevel - 1) * XP_PER_LEVEL + safeXp;
  const afterTotal = Math.max(0, beforeTotal + Math.round(xpDelta));
  const nextLevel = Math.floor(afterTotal / XP_PER_LEVEL) + 1;
  const nextXp = afterTotal % XP_PER_LEVEL;
  return {
    xp: nextXp,
    level: nextLevel,
    levelDelta: nextLevel - safeLevel,
  };
}

function clampPresence(val: number): number {
  return Math.max(0, Math.min(100, Number(val.toFixed(1))));
}

function scoreToPercent(score: number): number {
  return Math.max(0, Math.min(100, Number(((score + 100) / 2).toFixed(1))));
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [feedFilter, setFeedFilter] = useState<'all' | 'cast' | 'saved'>('all');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    const initial = loadAppState();
    const w = initial.worlds.find((item) => item.id === initial.activeWorldId) ?? initial.worlds[0];
    return w?.threads[0]?.id ?? null;
  });

  // Modals / Sheets
  const [composerOpen, setComposerOpen] = useState(false);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityInitialCharId, setActivityInitialCharId] = useState<string | undefined>(undefined);
  const [fandomPickerOpen, setFandomPickerOpen] = useState(false);
  const [contentFilterOpen, setContentFilterOpen] = useState(false);
  const [avatarMatchSummary, setAvatarMatchSummary] = useState<string | null>(null);
  const [activeStory, setActiveStory] = useState<StoryCircle | null>(null);
  const [profileViewTarget, setProfileViewTarget] = useState<
    { kind: 'character'; id: string } | { kind: 'ambient'; account: AmbientAccount } | null
  >(null);
  const [outcomeSheet, setOutcomeSheet] = useState<ActionOutcomeSummary | null>(null);
  const undoWorldRef = useRef<World | null>(null);

  // Speed-dial FAB state (Status AI-style blue + menu)
  const [fabOpen, setFabOpen] = useState(false);

  // Loading states
  const [postingReactingId, setPostingReactingId] = useState<string | null>(null);
  const [loadingRepliesPostId, setLoadingRepliesPostId] = useState<string | null>(null);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const [runningBotWave, setRunningBotWave] = useState(false);
  const [generatingDrama, setGeneratingDrama] = useState(false);
  const [runningActivity, setRunningActivity] = useState(false);
  const [triggeringEventId, setTriggeringEventId] = useState<string | null>(null);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [sendingThreadId, setSendingThreadId] = useState<string | null>(null);
  const [requestingProactive, setRequestingProactive] = useState(false);
  const [isGeneratingWorld, setIsGeneratingWorld] = useState(false);
  const [isImportingWorld, setIsImportingWorld] = useState(false);

  // Errors & toast
  const [feedError, setFeedError] = useState<string | null>(null);
  const [dramaError, setDramaError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [worldError, setWorldError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#111215' : '#FAFAFB');
    }
  }, [state.theme]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const actionParam = params.get('action');
    if (tabParam === 'messages' || tabParam === 'drama' || tabParam === 'cast' || tabParam === 'profile' || tabParam === 'worlds' || tabParam === 'notifications') {
      setActiveTab(tabParam);
    }
    if (actionParam === 'post') {
      setActiveTab('feed');
      setComposerOpen(true);
    }
  }, []);

  useEffect(() => {
    setApiContentRating(state.contentFilter);
  }, [state.contentFilter]);

  const getFilterReason = (post: Post) =>
    getPostFilterReason(post, state.contentFilter, state.hideSensitivePosts, state.mutedWords);

  const activeWorld = useMemo(
    () => state.worlds.find((w) => w.id === state.activeWorldId) ?? state.worlds[0],
    [state.worlds, state.activeWorldId]
  );

  // Close FAB speed dial & viewed profile when switching tabs
  useEffect(() => {
    setFabOpen(false);
    setProfileViewTarget(null);
  }, [activeTab]);

  const unreadDms = useMemo(
    () => activeWorld.threads.reduce((acc, t) => acc + t.unreadCount, 0),
    [activeWorld.threads]
  );

  const unreadNotifs = useMemo(
    () => activeWorld.notifications.filter((n) => !n.read).length,
    [activeWorld.notifications]
  );

  const updateWorld = (worldId: string, updater: (w: World) => World) => {
    setState((prev) => ({
      ...prev,
      worlds: prev.worlds.map((w) =>
        w.id === worldId ? { ...updater(w), updatedAt: new Date().toISOString() } : w
      ),
    }));
  };

  const applyCharacterUpdates = (
    world: World,
    deltas?: ReplyCharacterDelta[],
    memories?: Array<{ characterId: string; memory: string }>,
    moods?: Array<{ characterId: string; mood?: string }>
  ): Character[] => {
    return world.characters.map((c) => {
      const deltaObj = deltas?.find((d) => d.characterId === c.id);
      const memObjs = memories?.filter((m) => m.characterId === c.id) ?? [];
      const moodObj = moods?.find((m) => m.characterId === c.id && m.mood);
      // Scale percentage deltas nicely into -100..100 internal score
      const rawDelta = deltaObj ? deltaObj.delta * 2 : 0;
      const nextScore = Math.max(-100, Math.min(100, c.relationshipScore + rawDelta));
      const newMemStrings = [
        ...memObjs.map((m) => m.memory.trim()),
        ...(deltaObj?.memory ? [deltaObj.memory.trim()] : []),
      ].filter((m) => m && !c.memories.includes(m));

      return {
        ...c,
        relationshipScore: nextScore,
        relationshipLabel: deltaObj ? deriveRelationshipLabel(nextScore, c.relationshipLabel) : c.relationshipLabel,
        relationshipNote: deltaObj?.note || c.relationshipNote,
        currentlyFeeling: deltaObj?.currentlyFeeling || c.currentlyFeeling,
        mood: moodObj?.mood || c.mood,
        memories: newMemStrings.length > 0 ? [...c.memories, ...newMemStrings].slice(-24) : c.memories,
      };
    });
  };

  const resolveAuthor = (
    world: World,
    characterId: string,
    fallbackName?: string,
    fallbackHandle?: string
  ) => {
    const found = world.characters.find((c) => c.id === characterId);
    if (found) {
      return {
        authorId: found.id,
        authorName: found.name,
        authorHandle: found.handle,
        authorAvatarUrl: found.avatarUrl,
        authorInitials: found.avatarInitials,
        authorAccent: found.avatarAccent,
        authorVerified: found.verified,
      };
    }
    const ambient = findAmbientAccount(fallbackName, fallbackHandle);
    if (ambient) {
      return {
        authorId: ambient.id,
        authorName: ambient.name,
        authorHandle: ambient.handle,
        authorAvatarUrl: ambient.avatarUrl,
        authorInitials: ambient.initials,
        authorAccent: ambient.accent,
        authorVerified: ambient.verified,
      };
    }
    const name = (fallbackName || 'softie_hours').trim();
    const handle = (fallbackHandle || name.toLowerCase().replace(/[^a-z0-9_]+/g, '') || 'fan').replace(/^@/, '');
    const isPress = handle === 'gmz' || handle === 'famedrop' || handle === 'chartwatch' || name.toUpperCase() === 'GMZ';
    return {
      authorId: isPress ? `press_${handle}` : `fan_${handle}`,
      authorName: name,
      authorHandle: handle,
      authorInitials: handle === 'gmz' ? 'GMZ' : getInitials(name),
      authorAccent: handle === 'gmz' ? 'bg-red-600' : handle === 'famedrop' ? 'bg-cyan-600' : pickAccent(name.length),
      authorVerified: isPress,
    };
  };

  const pushMessageToCharacterThread = (
    world: World,
    character: Character,
    content: string,
    mood?: string,
    isProactive = false
  ): { threads: ChatThread[]; threadId: string } => {
    const nextThreads = [...world.threads];
    const idx = nextThreads.findIndex(
      (t) => !t.isGroup && t.participantIds.length === 1 && t.participantIds[0] === character.id
    );
    const msg: ChatMessage = {
      id: uid('msg'),
      senderId: character.id,
      senderName: character.name,
      content,
      createdAt: new Date().toISOString(),
      mood,
      isProactive,
    };
    if (idx >= 0) {
      const tid = nextThreads[idx].id;
      nextThreads[idx] = {
        ...nextThreads[idx],
        messages: [...nextThreads[idx].messages, msg],
        unreadCount: activeTab === 'messages' && activeThreadId === tid ? 0 : nextThreads[idx].unreadCount + 1,
        lastActivityAt: msg.createdAt,
      };
      return { threads: nextThreads, threadId: tid };
    }
    const newId = uid('thread');
    nextThreads.unshift({
      id: newId,
      isGroup: false,
      title: character.name,
      participantIds: [character.id],
      messages: [msg],
      summary: world.setting,
      summarizedCount: 0,
      unreadCount: 1,
      lastActivityAt: msg.createdAt,
      suggestedReplies: [],
    });
    return { threads: nextThreads, threadId: newId };
  };

  const buildRelationshipUpdates = (
    beforeChars: Character[],
    afterChars: Character[],
    deltas?: ReplyCharacterDelta[]
  ) => {
    if (!deltas || deltas.length === 0) return [];
    return deltas
      .map((d) => {
        const before = beforeChars.find((c) => c.id === d.characterId);
        const after = afterChars.find((c) => c.id === d.characterId);
        if (!after || !before) return null;
        return {
          characterId: after.id,
          name: after.name,
          handle: after.handle,
          avatarUrl: after.avatarUrl,
          avatarInitials: after.avatarInitials,
          avatarAccent: after.avatarAccent,
          delta: d.delta,
          newPercent: scoreToPercent(after.relationshipScore),
          note: d.note || after.relationshipNote || '',
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  };

  // --- POST & SCORE CHANGES ---
  const handleCreatePost = async (payload: { content: string; imageUrl?: string; isSensitive?: boolean }) => {
    const { content, imageUrl, isSensitive } = payload;
    const worldId = activeWorld.id;
    const beforeSnapshot = structuredClone(activeWorld);
    undoWorldRef.current = beforeSnapshot;

    const postId = uid('post');
    const newPost: Post = {
      id: postId,
      authorId: 'user',
      authorName: activeWorld.persona.name,
      authorHandle: activeWorld.persona.handle,
      authorAvatarUrl: activeWorld.persona.avatarUrl,
      authorInitials: activeWorld.persona.avatarInitials,
      authorAccent: activeWorld.persona.avatarAccent,
      authorVerified: activeWorld.persona.verified,
      content,
      imageUrl,
      createdAt: new Date().toISOString(),
      day: activeWorld.day,
      views: Math.floor(Math.random() * 12000) + 1200,
      likes: 0,
      reposts: 0,
      likedByUser: false,
      repostedByUser: false,
      bookmarkedByUser: false,
      isSensitive: Boolean(isSensitive),
      replies: [],
    };

    setFeedError(null);
    updateWorld(worldId, (w) => ({ ...w, posts: [newPost, ...w.posts] }));
    setPostingReactingId(postId);

    try {
      const promptContent = content
        ? imageUrl
          ? `${content} [attached a photo]`
          : content
        : '[posted a photo]';
      const reactions = await requestFeedReactions({ world: beforeSnapshot, postContent: promptContent });
      const rawXp = typeof reactions.xpDelta === 'number' && Number.isFinite(reactions.xpDelta) ? reactions.xpDelta : 20;
      const xpDelta = Math.max(-120, Math.min(120, Math.round(rawXp)));
      const followerDelta = Math.round(reactions.followerDelta || 0);
      const pDeltas: Partial<SocialPresence> = reactions.presenceDeltas || {};
      const nextChars = applyCharacterUpdates(beforeSnapshot, reactions.relationshipDeltas, reactions.newMemories);
      const levelResult = applyXpAndLevel(beforeSnapshot.persona.level, beforeSnapshot.persona.xp, xpDelta);

      updateWorld(worldId, (w) => {
        const addedReplies: PostReply[] = (Array.isArray(reactions.replies) ? reactions.replies : []).map((r) => {
          const auth = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
          return {
            id: uid('rep'),
            ...auth,
            content: r.content,
            createdAt: new Date().toISOString(),
            likes: Math.floor(Math.random() * 1400) + 25,
            likedByUser: false,
          };
        });

        let updatedPosts = w.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                likes: p.likes + Math.max(0, Math.round(reactions.likes || 0)),
                reposts: p.reposts + Math.max(0, Math.round(reactions.reposts || 0)),
                views: p.views || Math.max(500, Math.round(reactions.views || 4800)),
                replies: [...p.replies, ...addedReplies],
              }
            : p
        );

        if (reactions.quotePost?.characterId && reactions.quotePost?.content) {
          const qAuth = resolveAuthor(w, reactions.quotePost.characterId);
          if (w.characters.some((c) => c.id === reactions.quotePost?.characterId)) {
            updatedPosts = [
              {
                id: uid('post'),
                ...qAuth,
                content: reactions.quotePost.content,
                createdAt: new Date().toISOString(),
                day: w.day,
                likes: Math.floor(Math.random() * 6400) + 320,
                reposts: Math.floor(Math.random() * 640) + 40,
                likedByUser: false,
                repostedByUser: false,
                bookmarkedByUser: false,
                quoteOf: {
                  postId,
                  authorName: w.persona.name,
                  authorHandle: w.persona.handle,
                  content,
                },
                replies: [],
              },
              ...updatedPosts,
            ];
          }
        }

        const updatedTrends = [...w.trends];
        if (reactions.newTrend?.topic && reactions.newTrend?.summary) {
          updatedTrends.unshift({
            id: uid('trend'),
            category: reactions.newTrend.category || 'Trending now',
            topic: reactions.newTrend.topic,
            summary: reactions.newTrend.summary,
            postCountLabel: `${(Math.random() * 24 + 2.4).toFixed(1)}K posts`,
            heat: 90,
          });
        }

        const curPresence = w.persona.presence;
        const newNotifs: NotificationItem[] = addedReplies.slice(0, 3).map((r) => ({
          id: uid('notif'),
          type: 'reply',
          actorName: r.authorName,
          actorHandle: r.authorHandle,
          actorAvatarUrl: r.authorAvatarUrl,
          actorInitials: r.authorInitials,
          actorAccent: r.authorAccent,
          text: `replied to you: "${r.content.slice(0, 68)}"`,
          targetPostId: postId,
          day: w.day,
          createdAt: new Date().toISOString(),
          read: false,
        }));

        return {
          ...w,
          persona: {
            ...w.persona,
            followers: Math.max(0, w.persona.followers + followerDelta),
            xp: levelResult.xp,
            level: levelResult.level,
            goalProgress: Math.max(0, Math.min(100, w.persona.goalProgress + (xpDelta >= 0 ? 2 : -2))),
            presence: {
              humor: clampPresence(curPresence.humor + (pDeltas.humor || 0)),
              aura: clampPresence(curPresence.aura + (pDeltas.aura || 0)),
              drama: clampPresence(curPresence.drama + (pDeltas.drama || 0)),
              charisma: clampPresence(curPresence.charisma + (pDeltas.charisma || 0)),
            },
          },
          characters: nextChars,
          posts: updatedPosts,
          trends: updatedTrends.slice(0, 6),
          notifications: [...newNotifs, ...w.notifications].slice(0, 40),
        };
      });

      if (levelResult.levelDelta > 0) {
        showToast(`Level up! Reached Level ${levelResult.level}`);
      } else if (levelResult.levelDelta < 0) {
        showToast(`Level down — dropped to Level ${levelResult.level}`);
      }

      setOutcomeSheet({
        id: uid('out'),
        label: 'Score Changes',
        summaryNote: reactions.summaryNote || 'Low-key engagement keeps the fans fed and curious.',
        xpDelta,
        levelDelta: levelResult.levelDelta,
        newLevel: levelResult.level,
        newXp: levelResult.xp,
        followerDelta,
        presenceDeltas: pDeltas,
        relationshipUpdates: buildRelationshipUpdates(beforeSnapshot.characters, nextChars, reactions.relationshipDeltas),
        canUndo: true,
      });
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Could not fetch cast reactions.');
    } finally {
      setPostingReactingId(null);
    }
  };

  // --- RUN ACTIVITY (Status AI Create Activity & Feed Activity Bar!) ---
  const handleRunActivity = async (payload: {
    title: string;
    description: string;
    characterIds: string[];
    timeLabel: string;
  }) => {
    const participants = payload.characterIds
      .map((id) => activeWorld.characters.find((c) => c.id === id))
      .filter((c): c is Character => Boolean(c));
    if (participants.length === 0) return;

    const worldId = activeWorld.id;
    const beforeSnapshot = structuredClone(activeWorld);
    undoWorldRef.current = beforeSnapshot;
    setRunningActivity(true);
    setFeedError(null);

    try {
      const res = await requestRunActivity({
        world: beforeSnapshot,
        participants,
        title: payload.title,
        description: payload.description,
        timeLabel: payload.timeLabel,
      });

      const xpDelta = Math.max(25, Math.round(res.xpDelta || 48));
      const followerDelta = Math.round(res.followerDelta || 0);
      const pDeltas: Partial<SocialPresence> = res.presenceDeltas || {};
      const nextChars = applyCharacterUpdates(beforeSnapshot, res.relationshipDeltas);

      const newEntry: ActivityEntry = {
        id: uid('act'),
        title: payload.title,
        description: payload.description,
        characterIds: payload.characterIds,
        day: beforeSnapshot.day,
        timeLabel: payload.timeLabel,
        outcome: res.outcome,
        followerDelta,
        xpDelta,
        createdAt: new Date().toISOString(),
      };

      updateWorld(worldId, (w) => {
        let nextPosts = [...w.posts];
        let nextNotifs = [...w.notifications];
        if (res.spottedPost?.content) {
          const auth = resolveAuthor(
            w,
            'press_gmz',
            res.spottedPost.outletName || 'GMZ',
            res.spottedPost.outletHandle || 'gmz'
          );
          const replies: PostReply[] = (Array.isArray(res.spottedPost.replies) ? res.spottedPost.replies : []).map((r) => {
            const ra = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
            return {
              id: uid('rep'),
              ...ra,
              content: r.content,
              createdAt: new Date().toISOString(),
              likes: Math.floor(Math.random() * 1800) + 40,
              likedByUser: false,
            };
          });
          const spId = uid('post');
          nextPosts = [
            {
              id: spId,
              ...auth,
              content: res.spottedPost.content,
              createdAt: new Date().toISOString(),
              day: w.day,
              views: Math.floor(Math.random() * 48000) + 9000,
              likes: Math.max(800, Math.round(res.spottedPost.likes || 12400)),
              reposts: Math.max(120, Math.round(res.spottedPost.reposts || 1420)),
              likedByUser: false,
              repostedByUser: false,
              bookmarkedByUser: false,
              tag: 'GMZ',
              isDrama: true,
              replies,
            },
            ...nextPosts,
          ];
          nextNotifs = [
            {
              id: uid('notif'),
              type: 'activity',
              actorName: auth.authorName,
              actorHandle: auth.authorHandle,
              actorInitials: auth.authorInitials,
              actorAccent: auth.authorAccent,
              text: `spotted you during "${payload.title}"`,
              targetPostId: spId,
              day: w.day,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...nextNotifs,
          ];
        }

        let nextThreads = [...w.threads];
        if (res.followUpDm?.content) {
          const dmChar = w.characters.find((c) => c.id === res.followUpDm?.characterId) ?? participants[0];
          const pushed = pushMessageToCharacterThread(
            { ...w, threads: nextThreads },
            dmChar,
            res.followUpDm.content,
            res.followUpDm.mood,
            true
          );
          nextThreads = pushed.threads;
          nextNotifs = [
            {
              id: uid('notif'),
              type: 'dm',
              actorName: dmChar.name,
              actorHandle: dmChar.handle,
              actorAvatarUrl: dmChar.avatarUrl,
              actorInitials: dmChar.avatarInitials,
              actorAccent: dmChar.avatarAccent,
              text: `messaged you after "${payload.title}"`,
              targetThreadId: pushed.threadId,
              day: w.day,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...nextNotifs,
          ];
        }

        const levelResult = applyXpAndLevel(w.persona.level, w.persona.xp, xpDelta);
        const curPresence = w.persona.presence;
        return {
          ...w,
          persona: {
            ...w.persona,
            followers: Math.max(0, w.persona.followers + followerDelta),
            xp: levelResult.xp,
            level: levelResult.level,
            goalProgress: Math.max(0, Math.min(100, w.persona.goalProgress + (xpDelta >= 0 ? 4 : -2))),
            presence: {
              humor: clampPresence(curPresence.humor + (pDeltas.humor || 0)),
              aura: clampPresence(curPresence.aura + (pDeltas.aura || 0)),
              drama: clampPresence(curPresence.drama + (pDeltas.drama || 0)),
              charisma: clampPresence(curPresence.charisma + (pDeltas.charisma || 0)),
            },
          },
          characters: nextChars,
          activities: [newEntry, ...w.activities],
          posts: nextPosts,
          threads: nextThreads,
          notifications: nextNotifs.slice(0, 40),
          storySummary: res.storyNote ? `${w.storySummary} ${res.storyNote}`.slice(-1400) : w.storySummary,
        };
      });

      const actLevelResult = applyXpAndLevel(beforeSnapshot.persona.level, beforeSnapshot.persona.xp, xpDelta);
      setOutcomeSheet({
        id: uid('out'),
        label: payload.title,
        summaryNote: res.outcome,
        xpDelta,
        levelDelta: actLevelResult.levelDelta,
        newLevel: actLevelResult.level,
        newXp: actLevelResult.xp,
        followerDelta,
        presenceDeltas: pDeltas,
        relationshipUpdates: buildRelationshipUpdates(beforeSnapshot.characters, nextChars, res.relationshipDeltas),
        canUndo: true,
      });
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Could not run activity.');
    } finally {
      setRunningActivity(false);
    }
  };

  // --- DRAMA PAGE GENERATOR ---
  const handleStirDrama = async (customTopic?: string) => {
    if (generatingDrama) return;
    setGeneratingDrama(true);
    setDramaError(null);
    const worldId = activeWorld.id;
    try {
      const res = await requestDramaDrop(activeWorld, customTopic);
      updateWorld(worldId, (w) => {
        const newPosts: Post[] = (Array.isArray(res.posts) ? res.posts : []).map((item) => {
          const auth = resolveAuthor(
            w,
            item.characterId,
            item.outletName || 'GMZ',
            item.outletHandle || 'gmz'
          );
          const replies: PostReply[] = (Array.isArray(item.replies) ? item.replies : []).map((r) => {
            const rAuth = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
            return {
              id: uid('rep'),
              ...rAuth,
              content: r.content,
              createdAt: new Date().toISOString(),
              likes: Math.floor(Math.random() * 4800) + 120,
              likedByUser: false,
            };
          });
          return {
            id: uid('post'),
            ...auth,
            content: item.content,
            createdAt: new Date().toISOString(),
            day: w.day,
            views: Math.floor(Math.random() * 90000) + 14000,
            likes: Math.max(900, Math.round(item.likes || 24000)),
            reposts: Math.max(200, Math.round(item.reposts || 3200)),
            likedByUser: false,
            repostedByUser: false,
            bookmarkedByUser: false,
            tag: item.tag || 'GMZ',
            isDrama: true,
            replies,
          };
        });

        let nextThreads = [...w.threads];
        let nextNotifs = [...w.notifications];
        if (res.urgentDm?.content) {
          const dmChar = w.characters.find((c) => c.id === res.urgentDm?.characterId) ?? w.characters[0];
          if (dmChar) {
            const pushed = pushMessageToCharacterThread(
              { ...w, threads: nextThreads },
              dmChar,
              res.urgentDm.content,
              res.urgentDm.mood,
              true
            );
            nextThreads = pushed.threads;
            nextNotifs = [
              {
                id: uid('notif'),
                type: 'drama',
                actorName: dmChar.name,
                actorHandle: dmChar.handle,
                actorAvatarUrl: dmChar.avatarUrl,
                actorInitials: dmChar.avatarInitials,
                actorAccent: dmChar.avatarAccent,
                text: `texted you about the drama: "${res.urgentDm.content.slice(0, 60)}"`,
                targetThreadId: pushed.threadId,
                day: w.day,
                createdAt: new Date().toISOString(),
                read: false,
              },
              ...nextNotifs,
            ];
          }
        }

        const nextTrends = [...w.trends];
        if (res.trend?.topic && res.trend?.summary) {
          nextTrends.unshift({
            id: uid('trend'),
            category: res.trend.category || 'Drama · GMZ',
            topic: res.trend.topic,
            summary: res.trend.summary,
            postCountLabel: `${(Math.random() * 48 + 9).toFixed(1)}K posts`,
            heat: 97,
          });
        }

        return {
          ...w,
          posts: [...newPosts, ...w.posts],
          threads: nextThreads,
          trends: nextTrends.slice(0, 6),
          notifications: nextNotifs.slice(0, 40),
          persona: {
            ...w.persona,
            presence: {
              ...w.persona.presence,
              drama: clampPresence(w.persona.presence.drama + 1.4),
            },
          },
          storySummary: res.storyNote ? `${w.storySummary} ${res.storyNote}`.slice(-1400) : w.storySummary,
        };
      });
      showToast('Fresh drama just dropped on GMZ');
    } catch (err) {
      setDramaError(err instanceof Error ? err.message : 'Could not stir drama.');
    } finally {
      setGeneratingDrama(false);
    }
  };

  // --- PROACTIVE FIRST TEXT (Always Free!) ---
  const handleTriggerProactiveDm = async (specificCharId?: string) => {
    if (requestingProactive || activeWorld.characters.length === 0) return;
    const pool = activeWorld.characters.filter((c) => c.proactiveEnabled !== false);
    const chosen = specificCharId
      ? activeWorld.characters.find((c) => c.id === specificCharId)
      : pool.length > 0
      ? pool[Math.floor(Math.random() * pool.length)]
      : activeWorld.characters[Math.floor(Math.random() * activeWorld.characters.length)];
    if (!chosen) return;

    const existingThread = activeWorld.threads.find(
      (t) => !t.isGroup && t.participantIds.length === 1 && t.participantIds[0] === chosen.id
    );

    setRequestingProactive(true);
    setChatError(null);
    const worldId = activeWorld.id;
    try {
      const res = await requestProactiveDm({
        world: activeWorld,
        character: chosen,
        existingMessages: existingThread?.messages || [],
      });

      const msgs = Array.isArray(res.messages) ? res.messages.filter((m) => m.content?.trim()) : [];
      if (msgs.length === 0) return;

      let targetThreadId = '';
      updateWorld(worldId, (w) => {
        let threads = [...w.threads];
        msgs.forEach((m) => {
          const pushed = pushMessageToCharacterThread({ ...w, threads }, chosen, m.content.trim(), m.mood, true);
          threads = pushed.threads;
          targetThreadId = pushed.threadId;
        });
        if (res.suggestedReplies && targetThreadId) {
          threads = threads.map((t) =>
            t.id === targetThreadId ? { ...t, suggestedReplies: res.suggestedReplies || t.suggestedReplies } : t
          );
        }
        return {
          ...w,
          threads,
          characters: w.characters.map((c) =>
            c.id === chosen.id
              ? { ...c, currentlyFeeling: res.currentlyFeeling || c.currentlyFeeling, mood: msgs[0].mood || c.mood }
              : c
          ),
          notifications: [
            {
              id: uid('notif'),
              type: 'dm' as const,
              actorName: chosen.name,
              actorHandle: chosen.handle,
              actorAvatarUrl: chosen.avatarUrl,
              actorInitials: chosen.avatarInitials,
              actorAccent: chosen.avatarAccent,
              text: `messaged you first: "${msgs[0].content.slice(0, 62)}"`,
              targetThreadId,
              day: w.day,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...w.notifications,
          ].slice(0, 40),
        };
      });

      if (targetThreadId && activeTab === 'messages') {
        setActiveThreadId(targetThreadId);
      }
      showToast(`${chosen.name} texted you first`);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not fetch proactive message.');
    } finally {
      setRequestingProactive(false);
    }
  };

  const proactiveFnRef = useRef(handleTriggerProactiveDm);
  proactiveFnRef.current = handleTriggerProactiveDm;

  const busyRef = useRef(false);
  busyRef.current =
    Boolean(postingReactingId) ||
    Boolean(loadingRepliesPostId) ||
    refreshingFeed ||
    runningBotWave ||
    generatingDrama ||
    runningActivity ||
    Boolean(triggeringEventId) ||
    isSendingChat ||
    requestingProactive ||
    isGeneratingWorld ||
    isImportingWorld;

  const hasProactiveCharacter = activeWorld.characters.some((c) => c.proactiveEnabled !== false);

  useEffect(() => {
    if (!state.autoProactiveDms || !hasProactiveCharacter) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || busyRef.current) return;
      void proactiveFnRef.current();
    }, 105_000);
    return () => window.clearInterval(timer);
  }, [state.autoProactiveDms, activeWorld.id, hasProactiveCharacter]);

  // --- REPLY TO POST (triggers 5-6 replies, cast banter, follower gain & Score Changes!) ---
  const handleReplySubmit = async (postId: string, content: string) => {
    const worldId = activeWorld.id;
    const beforeSnapshot = activeWorld;
    const targetPost = beforeSnapshot.posts.find((p) => p.id === postId);
    if (!targetPost) return;

    undoWorldRef.current = beforeSnapshot;
    const userReplyId = uid('rep');
    const userReply: PostReply = {
      id: userReplyId,
      authorId: 'user',
      authorName: beforeSnapshot.persona.name,
      authorHandle: beforeSnapshot.persona.handle,
      authorAvatarUrl: beforeSnapshot.persona.avatarUrl,
      authorInitials: beforeSnapshot.persona.avatarInitials,
      authorAccent: beforeSnapshot.persona.avatarAccent,
      authorVerified: beforeSnapshot.persona.verified,
      content,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedByUser: false,
    };

    updateWorld(worldId, (w) => ({
      ...w,
      posts: w.posts.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, userReply] } : p)),
    }));
    setPostingReactingId(postId);
    setFeedError(null);

    try {
      const reactions = await requestFeedReactions({
        world: beforeSnapshot,
        postContent: content,
        parentPost: targetPost,
      });

      const rawXp = typeof reactions.xpDelta === 'number' && Number.isFinite(reactions.xpDelta) ? reactions.xpDelta : 22;
      const xpDelta = Math.max(-120, Math.min(120, Math.round(rawXp)));
      const followerDelta =
        typeof reactions.followerDelta === 'number' && reactions.followerDelta !== 0
          ? Math.round(reactions.followerDelta)
          : Math.floor(260 + Math.random() * 520);
      const pDeltas: Partial<SocialPresence> = reactions.presenceDeltas || {};
      const nextChars = applyCharacterUpdates(beforeSnapshot, reactions.relationshipDeltas, reactions.newMemories);
      const levelResult = applyXpAndLevel(beforeSnapshot.persona.level, beforeSnapshot.persona.xp, xpDelta);

      updateWorld(worldId, (w) => {
        const addedReplies: PostReply[] = (Array.isArray(reactions.replies) ? reactions.replies : []).map((r) => {
          const auth = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
          return {
            id: uid('rep'),
            ...auth,
            content: r.content,
            createdAt: new Date().toISOString(),
            likes: Math.floor(Math.random() * 2400) + 45,
            likedByUser: false,
          };
        });

        const replyLikesGain = Math.max(14, Math.min(25000, Math.round(Math.abs(reactions.likes || 420) * 0.25)));
        const curPresence = w.persona.presence;

        const firstFan = addedReplies.find((r) => !w.characters.some((c) => c.id === r.authorId));
        const newNotifs: NotificationItem[] = [];

        if (followerDelta > 0) {
          const otherCount = Math.max(1, followerDelta - 1);
          newNotifs.push({
            id: uid('notif'),
            type: 'follow',
            actorName: firstFan?.authorName || 'softie_hours',
            actorHandle: firstFan?.authorHandle || 'softie_hours',
            actorAvatarUrl: firstFan?.authorAvatarUrl,
            actorInitials: firstFan?.authorInitials || 'SH',
            actorAccent: firstFan?.authorAccent || 'bg-zinc-600',
            text: `and ${formatCompact(otherCount)} others followed you after your reply to @${targetPost.authorHandle}`,
            targetPostId: postId,
            day: w.day,
            createdAt: new Date().toISOString(),
            read: false,
          });
        }

        addedReplies.slice(0, 3).forEach((r) => {
          newNotifs.push({
            id: uid('notif'),
            type: 'reply',
            actorName: r.authorName,
            actorHandle: r.authorHandle,
            actorAvatarUrl: r.authorAvatarUrl,
            actorInitials: r.authorInitials,
            actorAccent: r.authorAccent,
            text: `replied to you: "${r.content.slice(0, 68)}"`,
            targetPostId: postId,
            day: w.day,
            createdAt: new Date().toISOString(),
            read: false,
          });
        });

        return {
          ...w,
          persona: {
            ...w.persona,
            followers: Math.max(0, w.persona.followers + followerDelta),
            xp: levelResult.xp,
            level: levelResult.level,
            goalProgress: Math.max(0, Math.min(100, w.persona.goalProgress + (xpDelta >= 0 ? 1 : -1))),
            presence: {
              humor: clampPresence(curPresence.humor + (pDeltas.humor || 0)),
              aura: clampPresence(curPresence.aura + (pDeltas.aura || 0)),
              drama: clampPresence(curPresence.drama + (pDeltas.drama || 0)),
              charisma: clampPresence(curPresence.charisma + (pDeltas.charisma || 0)),
            },
          },
          characters: nextChars,
          posts: w.posts.map((p) => {
            if (p.id !== postId) return p;
            return {
              ...p,
              replies: [
                ...p.replies.map((r) => (r.id === userReplyId ? { ...r, likes: replyLikesGain } : r)),
                ...addedReplies,
              ],
            };
          }),
          notifications: [...newNotifs, ...w.notifications].slice(0, 40),
        };
      });

      if (levelResult.levelDelta > 0) {
        showToast(`Level up! Reached Level ${levelResult.level}`);
      } else if (levelResult.levelDelta < 0) {
        showToast(`Level down — dropped to Level ${levelResult.level}`);
      }

      setOutcomeSheet({
        id: uid('out'),
        label: 'Score Changes',
        summaryNote: reactions.summaryNote || 'Your reply stirred up the comments and pulled in new followers.',
        xpDelta,
        levelDelta: levelResult.levelDelta,
        newLevel: levelResult.level,
        newXp: levelResult.xp,
        followerDelta,
        presenceDeltas: pDeltas,
        relationshipUpdates: buildRelationshipUpdates(beforeSnapshot.characters, nextChars, reactions.relationshipDeltas),
        canUndo: true,
      });
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Could not fetch replies.');
    } finally {
      setPostingReactingId(null);
    }
  };

  // --- REFRESH FEED ---
  const handleRefreshFeed = async () => {
    if (refreshingFeed) return;
    setRefreshingFeed(true);
    setFeedError(null);
    try {
      const data = await requestFreshFeed(activeWorld);
      updateWorld(activeWorld.id, (w) => {
        const newPosts: Post[] = (Array.isArray(data.posts) ? data.posts : []).map((item) => {
          const auth = resolveAuthor(w, item.characterId, item.authorName, item.authorHandle);
          const isPress = auth.authorId.startsWith('press_');
          const replies: PostReply[] = (Array.isArray(item.replies) ? item.replies : []).map((r) => {
            const rAuth = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
            return {
              id: uid('rep'),
              ...rAuth,
              content: r.content,
              createdAt: new Date().toISOString(),
              likes: Math.floor(Math.random() * 1400) + 25,
              likedByUser: false,
            };
          });
          return {
            id: uid('post'),
            ...auth,
            content: item.content,
            createdAt: new Date().toISOString(),
            day: w.day,
            likes: Math.max(40, Math.round(item.likes || 1800)),
            reposts: Math.max(5, Math.round(item.reposts || 180)),
            likedByUser: false,
            repostedByUser: false,
            bookmarkedByUser: false,
            tag: item.tag || (isPress ? (auth.authorHandle === 'gmz' ? 'GMZ' : 'Breaking') : undefined),
            isDrama: isPress || item.tag === 'GMZ' || item.tag === 'Drama',
            replies,
          };
        });
        return { ...w, posts: [...newPosts, ...w.posts] };
      });
      showToast('New cast & fan posts added');
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Failed to refresh feed.');
    } finally {
      setRefreshingFeed(false);
    }
  };

  // --- LOAD MORE REPLIES (FAN / STAN / INSIDER / CAST @-REPLY BANTER) ---
  const handleLoadMoreReplies = async (postId: string) => {
    if (loadingRepliesPostId) return;
    const target = activeWorld.posts.find((p) => p.id === postId);
    if (!target) return;
    setLoadingRepliesPostId(postId);
    setFeedError(null);
    const worldId = activeWorld.id;
    try {
      const data = await requestMoreThreadReplies(activeWorld, target);
      const rawReplies = Array.isArray(data.replies) ? data.replies.filter((r) => r.content?.trim()) : [];
      if (rawReplies.length === 0) return;

      updateWorld(worldId, (w) => ({
        ...w,
        posts: w.posts.map((p) => {
          if (p.id !== postId) return p;
          const added: PostReply[] = rawReplies.map((r) => {
            const auth = resolveAuthor(w, r.characterId, r.fanName, r.fanHandle);
            return {
              id: uid('rep'),
              ...auth,
              content: r.content.trim(),
              createdAt: new Date().toISOString(),
              likes: Math.floor(Math.random() * 1800) + 35,
              likedByUser: false,
            };
          });
          return { ...p, replies: [...p.replies, ...added] };
        }),
      }));
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Could not load more replies.');
    } finally {
      setLoadingRepliesPostId(null);
    }
  };

  // --- BOT INTERACTION WAVE (aesthetic stan/mutual bots reply, like & repost across posts) ---
  const handleBotWave = async (silent = false) => {
    if (runningBotWave || activeWorld.posts.length === 0) return;
    setRunningBotWave(true);
    if (!silent) setFeedError(null);
    const worldId = activeWorld.id;
    const pool = activeWorld.posts.slice(0, 6);
    const batch = pool.slice(0, silent ? 2 : 4);
    try {
      const data = await requestBotWave(activeWorld, batch);
      const interactions = Array.isArray(data.interactions) ? data.interactions : [];
      if (interactions.length === 0) return;

      let totalReplies = 0;
      let firstBotActor: { name: string; handle: string; avatarUrl?: string; initials: string; accent: string } | null = null;
      let firstPostId: string | undefined;

      updateWorld(worldId, (w) => {
        const byId = new Map(interactions.map((i) => [i.postId, i]));
        const nextPosts = w.posts.map((p) => {
          const hit = byId.get(p.id);
          if (!hit) return p;
          const addedReplies: PostReply[] = (Array.isArray(hit.replies) ? hit.replies : [])
            .filter((r) => r.content?.trim())
            .map((r) => {
              const auth = resolveAuthor(w, 'fan', r.fanName, r.fanHandle);
              totalReplies += 1;
              if (!firstBotActor && p.authorId === 'user') {
                firstBotActor = {
                  name: auth.authorName,
                  handle: auth.authorHandle,
                  avatarUrl: auth.authorAvatarUrl,
                  initials: auth.authorInitials,
                  accent: auth.authorAccent,
                };
                firstPostId = p.id;
              }
              return {
                id: uid('rep'),
                ...auth,
                content: r.content.trim(),
                createdAt: new Date().toISOString(),
                likes: Math.floor(Math.random() * 980) + 18,
                likedByUser: false,
              };
            });
          const likeBoost = Math.max(0, Math.round(hit.likeDelta || 120));
          const repostBoost = Math.max(0, Math.round(hit.repostDelta || 14));
          return {
            ...p,
            likes: p.likes + likeBoost,
            reposts: p.reposts + repostBoost,
            replies: [...p.replies, ...addedReplies],
          };
        });

        const nextNotifs =
          firstBotActor && firstPostId
            ? [
                {
                  id: uid('notif'),
                  type: 'reply' as const,
                  actorName: firstBotActor.name,
                  actorHandle: firstBotActor.handle,
                  actorAvatarUrl: firstBotActor.avatarUrl,
                  actorInitials: firstBotActor.initials,
                  actorAccent: firstBotActor.accent,
                  text: 'replied to your post with the rest of the timeline',
                  targetPostId: firstPostId,
                  day: w.day,
                  createdAt: new Date().toISOString(),
                  read: false,
                },
                ...w.notifications,
              ].slice(0, 60)
            : w.notifications;

        return { ...w, posts: nextPosts, notifications: nextNotifs };
      });

      if (!silent && totalReplies > 0) {
        showToast(`${totalReplies} aesthetic bot ${totalReplies === 1 ? 'reply' : 'replies'} dropped`);
      }
    } catch (err) {
      if (!silent) {
        setFeedError(err instanceof Error ? err.message : 'Could not trigger bot reactions.');
      }
    } finally {
      setRunningBotWave(false);
    }
  };

  const botWaveFnRef = useRef(handleBotWave);
  botWaveFnRef.current = handleBotWave;

  useEffect(() => {
    if (!state.autoReplies || activeTab !== 'feed') return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || busyRef.current) return;
      void botWaveFnRef.current(true);
    }, 65_000);
    return () => window.clearInterval(timer);
  }, [state.autoReplies, activeTab, activeWorld.id]);

  // --- STORY EVENTS ---
  const handleTriggerEvent = async (event: StoryEvent) => {
    if (triggeringEventId) return;
    setTriggeringEventId(event.id);
    try {
      const res = await requestEventTrigger(activeWorld, event);
      updateWorld(activeWorld.id, (w) => {
        const auth = resolveAuthor(w, res.post.characterId, res.post.pressName || 'GMZ', res.post.pressHandle || 'gmz');
        const newPost: Post = {
          id: uid('post'),
          ...auth,
          content: res.post.content,
          createdAt: new Date().toISOString(),
          day: w.day,
          likes: Math.max(200, Math.round(res.post.likes || 12000)),
          reposts: Math.max(40, Math.round(res.post.reposts || 1200)),
          likedByUser: false,
          repostedByUser: false,
          bookmarkedByUser: false,
          tag: event.category || 'Breaking',
          isDrama: true,
          replies: [],
        };
        const dmChar = w.characters.find((c) => c.id === res.urgentDm.characterId) ?? w.characters[0];
        const pushed = dmChar
          ? pushMessageToCharacterThread(w, dmChar, res.urgentDm.content, res.urgentDm.mood, true)
          : { threads: w.threads, threadId: '' };
        return {
          ...w,
          persona: { ...w.persona, followers: Math.max(0, w.persona.followers + Math.round(res.followerDelta || 0)) },
          posts: [newPost, ...w.posts],
          threads: pushed.threads,
          events: w.events.map((ev) => (ev.id === event.id ? { ...ev, triggered: true } : ev)),
          storySummary: res.storyNote ? `${w.storySummary} ${res.storyNote}`.slice(-1400) : w.storySummary,
        };
      });
      showToast(`Event: ${event.title}`);
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Could not trigger event.');
    } finally {
      setTriggeringEventId(null);
    }
  };

  // --- UNLIMITED CHAT ---
  const maybeSummarizeThread = async (worldId: string, threadId: string, personaName: string, thread: ChatThread) => {
    if (thread.messages.length - thread.summarizedCount < 42) return;
    const foldEnd = thread.messages.length - 20;
    const sliceToFold = thread.messages.slice(thread.summarizedCount, foldEnd);
    try {
      const { summary } = await requestChatSummary({ existingSummary: thread.summary, messagesToFold: sliceToFold, personaName });
      if (!summary) return;
      updateWorld(worldId, (w) => ({
        ...w,
        threads: w.threads.map((t) => (t.id === threadId ? { ...t, summary, summarizedCount: foldEnd } : t)),
      }));
    } catch {
      // non-fatal
    }
  };

  const fetchAndAppendChatReply = async (
    worldSnapshot: World,
    threadSnapshot: ChatThread,
    messagesForContext: ChatMessage[],
    nudgeMode = false
  ) => {
    const participants = threadSnapshot.participantIds
      .map((id) => worldSnapshot.characters.find((c) => c.id === id))
      .filter((c): c is Character => Boolean(c));
    if (participants.length === 0) return;

    setIsSendingChat(true);
    setSendingThreadId(threadSnapshot.id);
    setChatError(null);

    try {
      const res = await requestChatReply({
        world: worldSnapshot,
        thread: threadSnapshot,
        participants,
        messages: messagesForContext,
        nudgeMode,
      });

      const appended: ChatMessage[] = res.messages.map((m) => {
        const sender = worldSnapshot.characters.find((c) => c.id === m.characterId) ?? participants[0];
        return {
          id: uid('msg'),
          senderId: sender.id,
          senderName: sender.name,
          content: m.content,
          createdAt: new Date().toISOString(),
          mood: m.mood,
        };
      });

      let updatedSnap: ChatThread | null = null;
      updateWorld(worldSnapshot.id, (w) => {
        const nextThreads = w.threads.map((t) => {
          if (t.id !== threadSnapshot.id) return t;
          const nt: ChatThread = {
            ...t,
            messages: [...t.messages, ...appended],
            lastActivityAt: appended[appended.length - 1]?.createdAt || new Date().toISOString(),
            unreadCount: 0,
            suggestedReplies: res.suggestedReplies || [],
          };
          updatedSnap = nt;
          return nt;
        });
        const moodUpdates = res.messages.filter((m) => m.mood).map((m) => ({ characterId: m.characterId, mood: m.mood }));
        return {
          ...w,
          characters: applyCharacterUpdates(w, res.relationshipDeltas, res.newMemories, moodUpdates),
          threads: nextThreads,
        };
      });
      if (updatedSnap) {
        void maybeSummarizeThread(worldSnapshot.id, threadSnapshot.id, worldSnapshot.persona.name, updatedSnap);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Failed to receive reply.');
    } finally {
      setIsSendingChat(false);
      setSendingThreadId(null);
    }
  };

  const handleSendMessage = async (threadId: string, content: string, replyTo?: ChatMessage) => {
    const thread = activeWorld.threads.find((t) => t.id === threadId);
    if (!thread) return;
    const userMsg: ChatMessage = {
      id: uid('msg'),
      senderId: 'user',
      senderName: activeWorld.persona.name,
      content,
      createdAt: new Date().toISOString(),
      replyToId: replyTo?.id,
      replyToSnippet: replyTo?.content.slice(0, 80),
    };
    const nextMessages = [...thread.messages, userMsg];
    updateWorld(activeWorld.id, (w) => ({
      ...w,
      threads: w.threads.map((t) =>
        t.id === threadId ? { ...t, messages: nextMessages, lastActivityAt: userMsg.createdAt, unreadCount: 0 } : t
      ),
    }));
    await fetchAndAppendChatReply(activeWorld, { ...thread, messages: nextMessages }, nextMessages, false);
  };

  // --- ADD FANDOM CANON CHARACTER ---
  const handleAddFandomCharacter = (c: FandomCharacterSuggestion, openChat = false) => {
    const newChar: Character = {
      id: uid('char'),
      name: c.name,
      handle: c.handle.replace(/^@/, ''),
      fandom: c.fandom,
      isCanon: true,
      role: c.role,
      bio: c.bio,
      personality: c.personality,
      textingStyle: c.textingStyle,
      avatarInitials: getInitials(c.name),
      avatarAccent: pickAccent(activeWorld.characters.length + 1),
      verified: true,
      followers: Math.max(5000, Math.round(c.followers || 85000)),
      relationshipScore: 20,
      relationshipLabel: c.relationshipLabel || 'Acquaintance',
      relationshipNote: `Just joined from ${c.fandom}.`,
      mood: c.mood || 'Curious',
      currentlyFeeling: c.currentlyFeeling || `Noticing you on the timeline for the first time.`,
      memories: [],
      isUserFollowing: true,
      proactiveEnabled: true,
    };

    let threadId = '';
    updateWorld(activeWorld.id, (w) => {
      let nextThreads = [...w.threads];
      if (c.openingDm) {
        const pushed = pushMessageToCharacterThread({ ...w, threads: nextThreads }, newChar, c.openingDm, c.mood, true);
        nextThreads = pushed.threads;
        threadId = pushed.threadId;
      }
      return {
        ...w,
        characters: [...w.characters, newChar],
        threads: nextThreads,
      };
    });

    showToast(`${newChar.name} joined your cast!`);
    if (openChat) {
      if (threadId) setActiveThreadId(threadId);
      setActiveTab('messages');
    }
  };

  // --- IMPORT FROM STATUS AI (Full World + Past DMs + Memories + Screenshots + Merge!) ---
  const handleImportStatusWorld = async (payload: StatusImportPayload) => {
    setIsImportingWorld(true);
    setWorldError(null);
    try {
      const existingContext =
        payload.mode === 'merge'
          ? JSON.stringify({
              name: activeWorld.name,
              day: activeWorld.day,
              persona: { name: activeWorld.persona.name, handle: activeWorld.persona.handle },
              characters: activeWorld.characters.map((c) => ({
                name: c.name,
                handle: c.handle,
                relationshipLabel: c.relationshipLabel,
              })),
            })
          : undefined;

      const res = await requestImportStatusWorld({
        rawText: payload.rawText,
        images: payload.images,
        mode: payload.mode,
        existingContext,
      });

      const matchCharInList = (list: Character[], name?: string, handle?: string): Character | undefined => {
        const cleanHandle = (handle || '').replace(/^@/, '').toLowerCase().trim();
        const cleanName = (name || '').toLowerCase().trim();
        return list.find(
          (c) =>
            (cleanHandle && c.handle.toLowerCase() === cleanHandle) ||
            (cleanName && c.name.toLowerCase() === cleanName)
        );
      };

      const isMerge = payload.mode === 'merge';
      const baseDay = res.day || (isMerge ? activeWorld.day : 1);
      const baseChars: Character[] = isMerge ? [...activeWorld.characters] : [];
      const importedCharsRaw = Array.isArray(res.characters) ? res.characters : [];

      let addedCharsCount = 0;
      const resolvedImportChars: Character[] = [];

      importedCharsRaw.forEach((c, idx) => {
        const cleanHandle = (c.handle || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '')).replace(/^@/, '');
        const existing = isMerge ? matchCharInList(baseChars, c.name, cleanHandle) : undefined;
        const cleanMemories = Array.isArray(c.memories)
          ? c.memories.map((m) => m.trim()).filter(Boolean)
          : [];

        if (existing) {
          const mergedMemories = Array.from(new Set([...existing.memories, ...cleanMemories])).slice(-32);
          const updated: Character = {
            ...existing,
            fandom: c.fandom || existing.fandom,
            isCanon: Boolean(c.fandom || existing.isCanon),
            role: c.role || existing.role,
            bio: c.bio || existing.bio,
            personality: c.personality || existing.personality,
            textingStyle: c.textingStyle || existing.textingStyle,
            relationshipScore:
              typeof c.relationshipScore === 'number'
                ? Math.max(-100, Math.min(100, Math.round(c.relationshipScore)))
                : existing.relationshipScore,
            relationshipLabel: c.relationshipLabel || existing.relationshipLabel,
            relationshipNote: c.relationshipNote || existing.relationshipNote,
            mood: c.mood || existing.mood,
            currentlyFeeling: c.currentlyFeeling || existing.currentlyFeeling,
            followers: c.followers ? Math.max(100, Math.round(c.followers)) : existing.followers,
            memories: mergedMemories,
          };
          const i = baseChars.findIndex((x) => x.id === existing.id);
          if (i >= 0) baseChars[i] = updated;
          resolvedImportChars.push(updated);
        } else {
          const created: Character = {
            id: uid('char'),
            name: c.name,
            handle: cleanHandle,
            fandom: c.fandom,
            isCanon: Boolean(c.fandom),
            role: c.role,
            bio: c.bio,
            personality: c.personality,
            textingStyle: c.textingStyle,
            avatarInitials: getInitials(c.name),
            avatarAccent: pickAccent(baseChars.length + idx),
            verified: true,
            followers: Math.max(1000, Math.round(c.followers || 45000)),
            relationshipScore: Math.max(-100, Math.min(100, Math.round(c.relationshipScore ?? 20))),
            relationshipLabel: c.relationshipLabel || 'Acquaintance',
            relationshipNote: c.relationshipNote,
            mood: c.mood || 'Curious',
            currentlyFeeling: c.currentlyFeeling || `Watching your next post.`,
            memories: cleanMemories.slice(-32),
            isUserFollowing: true,
            proactiveEnabled: true,
          };
          baseChars.push(created);
          resolvedImportChars.push(created);
          addedCharsCount += 1;
        }
      });

      const personaName = res.persona?.name || activeWorld.persona.name;
      const personaHandle = (res.persona?.handle || activeWorld.persona.handle).replace(/^@/, '');
      const isUserSender = (sender: string) => {
        const s = sender.trim().toLowerCase();
        return (
          s === 'user' ||
          s === 'me' ||
          s === 'you' ||
          s === personaName.toLowerCase() ||
          s === `@${personaHandle.toLowerCase()}` ||
          s === personaHandle.toLowerCase()
        );
      };

      const mappedPosts: Post[] = (Array.isArray(res.posts) ? res.posts : []).map((p) => {
        const matchChar = matchCharInList(baseChars, p.authorName, p.authorHandle);
        const isGmz = p.authorName.toUpperCase() === 'GMZ';
        const isUserPost = isUserSender(p.authorName);
        const replies: PostReply[] = (Array.isArray(p.replies) ? p.replies : []).map((r) => {
          const rc = matchCharInList(baseChars, r.authorName, r.authorHandle);
          const rIsUser = isUserSender(r.authorName);
          return {
            id: uid('rep'),
            authorId: rIsUser ? 'user' : rc?.id || uid('fan'),
            authorName: rIsUser ? personaName : rc?.name || r.authorName,
            authorHandle: rIsUser
              ? personaHandle
              : rc?.handle || (r.authorHandle || r.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '')).replace(/^@/, ''),
            authorAvatarUrl: rIsUser ? activeWorld.persona.avatarUrl : rc?.avatarUrl,
            authorInitials: rIsUser ? getInitials(personaName) : getInitials(r.authorName),
            authorAccent: rIsUser ? activeWorld.persona.avatarAccent : rc?.avatarAccent || pickAccent(r.authorName.length),
            authorVerified: Boolean(rIsUser || rc?.verified),
            content: r.content,
            createdAt: new Date().toISOString(),
            likes: Math.floor(20 + Math.random() * 240),
            likedByUser: false,
          };
        });

        return {
          id: uid('post'),
          authorId: isUserPost ? 'user' : matchChar?.id || (isGmz ? 'press_gmz' : uid('fan')),
          authorName: isUserPost ? personaName : p.authorName,
          authorHandle: isUserPost
            ? personaHandle
            : matchChar?.handle || (p.authorHandle || p.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '')).replace(/^@/, ''),
          authorAvatarUrl: isUserPost ? activeWorld.persona.avatarUrl : matchChar?.avatarUrl,
          authorInitials: isGmz ? 'GMZ' : isUserPost ? getInitials(personaName) : getInitials(p.authorName),
          authorAccent: isGmz ? 'bg-red-600' : isUserPost ? activeWorld.persona.avatarAccent : matchChar?.avatarAccent || pickAccent(p.authorName.length),
          authorVerified: true,
          content: p.content,
          createdAt: new Date().toISOString(),
          day: p.day || baseDay,
          likes: Math.max(20, Math.round(p.likes || 4200)),
          reposts: Math.max(4, Math.round(p.reposts || 410)),
          likedByUser: false,
          repostedByUser: false,
          bookmarkedByUser: false,
          tag: p.tag || (isGmz ? 'GMZ' : undefined),
          isDrama: Boolean(p.isDrama || isGmz || p.tag === 'GMZ' || p.tag === 'Drama'),
          replies,
        };
      });

      // Build full past DM & group chat threads!
      const nextThreads: ChatThread[] = isMerge ? [...activeWorld.threads] : [];
      let importedMsgCount = 0;
      const nowMs = Date.now();

      (Array.isArray(res.threads) ? res.threads : []).forEach((rawThread) => {
        if (!Array.isArray(rawThread.messages) || rawThread.messages.length === 0) return;
        const participantChars = (Array.isArray(rawThread.participantNames) ? rawThread.participantNames : [])
          .filter((n) => !isUserSender(n))
          .map((n) => matchCharInList(baseChars, n))
          .filter((c): c is Character => Boolean(c));

        const uniquePartIds = Array.from(new Set(participantChars.map((c) => c.id)));
        if (uniquePartIds.length === 0) return;

        const mappedMsgs: ChatMessage[] = rawThread.messages.map((m, mIdx) => {
          const senderIsUser = isUserSender(m.sender);
          const senderChar = !senderIsUser
            ? matchCharInList(baseChars, m.sender) || participantChars[0]
            : undefined;
          return {
            id: uid('msg'),
            senderId: senderIsUser ? 'user' : senderChar?.id || uniquePartIds[0],
            senderName: senderIsUser ? personaName : senderChar?.name || m.sender,
            content: m.content,
            createdAt: new Date(nowMs - (rawThread.messages.length - mIdx) * 60_000).toISOString(),
            mood: m.mood || senderChar?.mood,
          };
        });

        const isGroup = Boolean(rawThread.isGroup || uniquePartIds.length > 1);
        const existingIdx = nextThreads.findIndex((t) => {
          if (t.isGroup !== isGroup) return false;
          if (t.participantIds.length !== uniquePartIds.length) return false;
          return uniquePartIds.every((id) => t.participantIds.includes(id));
        });

        if (existingIdx >= 0) {
          const existingThread = nextThreads[existingIdx];
          const existingTexts = new Set(existingThread.messages.map((m) => `${m.senderId}:${m.content.trim()}`));
          const fresh = mappedMsgs.filter((m) => !existingTexts.has(`${m.senderId}:${m.content.trim()}`));
          if (fresh.length > 0) {
            nextThreads[existingIdx] = {
              ...existingThread,
              messages: [...existingThread.messages, ...fresh],
              summary: rawThread.summary || existingThread.summary,
              lastActivityAt: new Date().toISOString(),
            };
            importedMsgCount += fresh.length;
          }
        } else {
          const firstChar = participantChars[0];
          nextThreads.unshift({
            id: uid('thread'),
            isGroup,
            title: rawThread.title || (isGroup ? participantChars.map((c) => c.name.split(' ')[0]).join(', ') : firstChar.name),
            participantIds: uniquePartIds,
            messages: mappedMsgs,
            summary: rawThread.summary || res.storySummary || res.setting,
            summarizedCount: 0,
            unreadCount: 0,
            lastActivityAt: new Date().toISOString(),
            suggestedReplies: [],
          });
          importedMsgCount += mappedMsgs.length;
        }
      });

      // Fallback opening DMs if no full threads were pasted
      if (nextThreads.length === 0 && Array.isArray(res.openingDms)) {
        res.openingDms.forEach((dm) => {
          const ch = resolvedImportChars[dm.characterIndex];
          if (!ch) return;
          nextThreads.push({
            id: uid('thread'),
            isGroup: false,
            title: ch.name,
            participantIds: [ch.id],
            messages: [
              {
                id: uid('msg'),
                senderId: ch.id,
                senderName: ch.name,
                content: dm.content,
                createdAt: new Date().toISOString(),
                mood: ch.mood,
                isProactive: true,
              },
            ],
            summary: res.storySummary || res.setting,
            summarizedCount: 0,
            unreadCount: 1,
            lastActivityAt: new Date().toISOString(),
            suggestedReplies: [],
          });
          importedMsgCount += 1;
        });
      }

      const mappedActivities: ActivityEntry[] = (Array.isArray(res.activities) ? res.activities : []).map((a) => {
        const partIds = (Array.isArray(a.participantNames) ? a.participantNames : [])
          .map((n) => matchCharInList(baseChars, n)?.id)
          .filter((id): id is string => Boolean(id));
        return {
          id: uid('act'),
          title: a.title,
          description: a.description || a.outcome,
          characterIds: partIds,
          day: a.day || baseDay,
          timeLabel: a.timeLabel || 'Earlier',
          outcome: a.outcome,
          followerDelta: 0,
          xpDelta: 0,
          createdAt: new Date().toISOString(),
        };
      });

      const mappedTrends: TrendItem[] = (Array.isArray(res.trends) ? res.trends : []).map((t) => ({
        id: uid('trend'),
        category: t.category || 'Trending',
        topic: t.topic,
        summary: t.summary,
        postCountLabel: `${(Math.random() * 20 + 2).toFixed(1)}K posts`,
        heat: 88,
      }));

      const nextPresence: SocialPresence = {
        humor: clampPresence(res.persona?.presence?.humor ?? activeWorld.persona.presence.humor),
        aura: clampPresence(res.persona?.presence?.aura ?? activeWorld.persona.presence.aura),
        drama: clampPresence(res.persona?.presence?.drama ?? activeWorld.persona.presence.drama),
        charisma: clampPresence(res.persona?.presence?.charisma ?? activeWorld.persona.presence.charisma),
      };

      const summaryParts = [
        `${baseChars.length} cast`,
        `${importedMsgCount} msgs`,
        `${mappedPosts.length} posts`,
      ];
      if (mappedActivities.length > 0) summaryParts.push(`${mappedActivities.length} activities`);
      const summaryLabel = summaryParts.join(' · ');

      if (isMerge) {
        updateWorld(activeWorld.id, (w) => {
          const existingPostTexts = new Set(w.posts.map((p) => `${p.authorHandle}:${p.content.trim()}`));
          const freshPosts = mappedPosts.filter((p) => !existingPostTexts.has(`${p.authorHandle}:${p.content.trim()}`));
          return {
            ...w,
            day: Math.max(w.day, baseDay),
            fandoms: Array.from(new Set([...w.fandoms, ...(res.fandoms || [])])),
            storySummary: res.storySummary
              ? `${w.storySummary}\n\n${res.storySummary}`.slice(-4000)
              : w.storySummary,
            persona: {
              ...w.persona,
              bio: res.persona?.bio || w.persona.bio,
              followers: res.persona?.followers ? Math.max(w.persona.followers, Math.round(res.persona.followers)) : w.persona.followers,
              mainGoal: res.persona?.mainGoal || w.persona.mainGoal,
              level: res.persona?.level ? Math.max(w.persona.level, Math.round(res.persona.level)) : w.persona.level,
              xp: res.persona?.xp ? Math.max(w.persona.xp, Math.round(res.persona.xp)) : w.persona.xp,
              presence: nextPresence,
            },
            characters: baseChars,
            posts: [...freshPosts, ...w.posts],
            threads: nextThreads,
            activities: [...mappedActivities, ...w.activities],
            trends: mappedTrends.length > 0 ? [...mappedTrends, ...w.trends].slice(0, 8) : w.trends,
          };
        });
        setActiveThreadId(nextThreads[0]?.id ?? activeThreadId);
        setActiveTab('feed');
        if (addedCharsCount > 0 || baseChars.some((c) => !c.avatarUrl)) {
          setAvatarMatchSummary(summaryLabel);
        }
        showToast(`Merged into "${activeWorld.name}" (${summaryLabel})`);
      } else {
        const newWorld: World = {
          id: uid('world'),
          name: res.name,
          tagline: res.tagline,
          setting: res.setting,
          genre: res.genre || 'Transferred from Status AI',
          fandoms: res.fandoms || [],
          day: baseDay,
          bannerAccent: 'from-blue-950 via-zinc-900 to-black',
          persona: {
            ...activeWorld.persona,
            name: personaName,
            handle: personaHandle,
            bio: res.persona?.bio || activeWorld.persona.bio,
            avatarInitials: getInitials(personaName),
            followers: Math.max(0, Math.round(res.persona?.followers || 10000)),
            level: Math.max(1, Math.round(res.persona?.level || 1)),
            xp: Math.max(0, Math.round(res.persona?.xp || 0)),
            mainGoal: res.persona?.mainGoal || 'Dominate the timeline',
            reputationTitle: res.persona?.reputationTitle || 'Main Character',
            presence: nextPresence,
          },
          characters: baseChars,
          posts: mappedPosts,
          threads: nextThreads,
          activities: mappedActivities,
          stories: baseChars.slice(0, 5).map((c) => ({
            id: uid('st'),
            characterId: c.id,
            name: c.name.split(' ')[0],
            avatarUrl: c.avatarUrl,
            avatarInitials: c.avatarInitials,
            avatarAccent: c.avatarAccent,
            caption: c.currentlyFeeling || c.bio,
            createdAt: new Date().toISOString(),
            viewed: false,
          })),
          trends: mappedTrends,
          events: activeWorld.events,
          notifications: [],
          storySummary: res.storySummary || res.setting,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setState((prev) => ({ ...prev, activeWorldId: newWorld.id, worlds: [newWorld, ...prev.worlds] }));
        setActiveThreadId(nextThreads[0]?.id ?? null);
        setActiveTab('feed');
        setAvatarMatchSummary(summaryLabel);
        showToast(`Transferred "${newWorld.name}" (${summaryLabel})`);
      }
    } catch (err) {
      setWorldError(err instanceof Error ? err.message : 'Failed to transfer world.');
    } finally {
      setIsImportingWorld(false);
    }
  };

  // --- GENERATE NEW WORLD ---
  const handleGenerateWorld = async (prompt: string) => {
    setIsGeneratingWorld(true);
    setWorldError(null);
    try {
      const res = await requestGenerateWorld(prompt, activeWorld.persona, state.selectedFandoms);
      const newChars: Character[] = (Array.isArray(res.characters) ? res.characters : []).map((c, idx) => ({
        id: uid('char'),
        name: c.name,
        handle: c.handle.replace(/^@/, ''),
        fandom: c.fandom,
        isCanon: Boolean(c.fandom),
        role: c.role,
        bio: c.bio,
        personality: c.personality,
        textingStyle: c.textingStyle,
        avatarInitials: getInitials(c.name),
        avatarAccent: pickAccent(idx),
        verified: true,
        followers: Math.max(500, Math.round(c.followers || 25000)),
        relationshipScore: Math.max(-100, Math.min(100, Math.round(c.relationshipScore || 15))),
        relationshipLabel: c.relationshipLabel || 'Acquaintance',
        mood: c.mood || 'Curious',
        currentlyFeeling: c.currentlyFeeling || 'Watching the timeline.',
        memories: [],
        isUserFollowing: true,
        proactiveEnabled: true,
      }));
      const newPosts: Post[] = (Array.isArray(res.posts) ? res.posts : []).map((p) => {
        const c = newChars[p.characterIndex] ?? newChars[0];
        return {
          id: uid('post'),
          authorId: c.id,
          authorName: c.name,
          authorHandle: c.handle,
          authorInitials: c.avatarInitials,
          authorAccent: c.avatarAccent,
          authorVerified: true,
          content: p.content,
          createdAt: new Date().toISOString(),
          day: 1,
          likes: Math.max(40, Math.round(p.likes || 2200)),
          reposts: Math.max(5, Math.round(p.reposts || 210)),
          likedByUser: false,
          repostedByUser: false,
          bookmarkedByUser: false,
          tag: p.tag,
          isDrama: p.tag === 'GMZ' || p.tag === 'Drama',
          replies: [],
        };
      });
      const opener = newChars[res.openingDm?.characterIndex ?? 0] ?? newChars[0];
      const threads: ChatThread[] = opener
        ? [{
            id: uid('thread'),
            isGroup: false,
            title: opener.name,
            participantIds: [opener.id],
            messages: [{
              id: uid('msg'),
              senderId: opener.id,
              senderName: opener.name,
              content: res.openingDm?.content || `So… ready for tonight?`,
              createdAt: new Date().toISOString(),
              mood: opener.mood,
              isProactive: true,
            }],
            summary: res.setting,
            summarizedCount: 0,
            unreadCount: 1,
            lastActivityAt: new Date().toISOString(),
            suggestedReplies: [],
          }]
        : [];
      const newWorld: World = {
        id: uid('world'),
        name: res.name,
        tagline: res.tagline,
        setting: res.setting,
        genre: res.genre,
        fandoms: state.selectedFandoms,
        day: 1,
        bannerAccent: 'from-slate-800 via-blue-950 to-zinc-950',
        persona: {
          ...activeWorld.persona,
          bio: res.personaBio || activeWorld.persona.bio,
          mainGoal: res.mainGoal || activeWorld.persona.mainGoal,
          followers: 12000,
        },
        characters: newChars,
        posts: newPosts,
        threads,
        activities: [],
        stories: [],
        trends: (Array.isArray(res.trends) ? res.trends : []).map((t) => ({
          id: uid('trend'),
          category: t.category,
          topic: t.topic,
          summary: t.summary,
          postCountLabel: `${(Math.random() * 14 + 2).toFixed(1)}K posts`,
          heat: 85,
        })),
        events: (Array.isArray(res.events) ? res.events : []).map((ev) => ({ id: uid('ev'), ...ev })),
        notifications: [],
        storySummary: res.setting,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, activeWorldId: newWorld.id, worlds: [newWorld, ...prev.worlds] }));
      setActiveThreadId(threads[0]?.id ?? null);
      setActiveTab('feed');
      showToast(`Created world: ${newWorld.name}`);
    } catch (err) {
      setWorldError(err instanceof Error ? err.message : 'Could not create world.');
    } finally {
      setIsGeneratingWorld(false);
    }
  };

  // --- POST HANDLERS ---
  const postHandlers = {
    onToggleLike: (postId: string) =>
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        posts: w.posts.map((p) => (p.id === postId ? { ...p, likedByUser: !p.likedByUser, likes: p.likes + (p.likedByUser ? -1 : 1) } : p)),
      })),
    onToggleRepost: (postId: string) =>
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        posts: w.posts.map((p) => (p.id === postId ? { ...p, repostedByUser: !p.repostedByUser, reposts: p.reposts + (p.repostedByUser ? -1 : 1) } : p)),
      })),
    onToggleBookmark: (postId: string) =>
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        posts: w.posts.map((p) => (p.id === postId ? { ...p, bookmarkedByUser: !p.bookmarkedByUser } : p)),
      })),
    onToggleReplyLike: (postId: string, replyId: string) =>
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        posts: w.posts.map((p) =>
          p.id === postId
            ? { ...p, replies: p.replies.map((r) => (r.id === replyId ? { ...r, likedByUser: !r.likedByUser, likes: r.likes + (r.likedByUser ? -1 : 1) } : r)) }
            : p
        ),
      })),
    onReplySubmit: handleReplySubmit,
    onLoadMoreReplies: handleLoadMoreReplies,
    onDeletePost: (postId: string) =>
      updateWorld(activeWorld.id, (w) => ({ ...w, posts: w.posts.filter((p) => p.id !== postId) })),
    onAuthorClick: (authorId: string, handle?: string) => {
      if (authorId === 'user') {
        setProfileViewTarget(null);
        setActiveTab('profile');
        return;
      }
      const c =
        activeWorld.characters.find((item) => item.id === authorId) ||
        (handle ? activeWorld.characters.find((item) => item.handle.toLowerCase() === handle.toLowerCase()) : undefined);
      if (c) {
        setProfileViewTarget({ kind: 'character', id: c.id });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const amb = findAmbientAccount(handle, handle);
      if (amb) {
        setProfileViewTarget({ kind: 'ambient', account: amb });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    onMentionClick: (handle: string) => {
      const lower = handle.toLowerCase();
      if (lower === activeWorld.persona.handle.toLowerCase()) {
        setProfileViewTarget(null);
        setActiveTab('profile');
        return;
      }
      const c = activeWorld.characters.find((item) => item.handle.toLowerCase() === lower);
      if (c) {
        setProfileViewTarget({ kind: 'character', id: c.id });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const amb = findAmbientAccount(lower, lower);
      if (amb) {
        setProfileViewTarget({ kind: 'ambient', account: amb });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
  };

  const handleOpenDm = (character: Character) => {
    setProfileViewTarget(null);
    const existing = activeWorld.threads.find(
      (t) => !t.isGroup && t.participantIds.length === 1 && t.participantIds[0] === character.id
    );
    if (existing) {
      setActiveThreadId(existing.id);
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        threads: w.threads.map((t) => (t.id === existing.id ? { ...t, unreadCount: 0 } : t)),
      }));
    } else {
      const newId = uid('thread');
      updateWorld(activeWorld.id, (w) => ({
        ...w,
        threads: [
          {
            id: newId,
            isGroup: false,
            title: character.name,
            participantIds: [character.id],
            messages: [],
            summary: '',
            summarizedCount: 0,
            unreadCount: 0,
            lastActivityAt: new Date().toISOString(),
            suggestedReplies: [`Hey ${character.name.split(' ')[0]}, got a minute?`],
          },
          ...w.threads,
        ],
      }));
      setActiveThreadId(newId);
    }
    setActiveTab('messages');
  };

  const filteredPosts = useMemo(() => {
    if (feedFilter === 'saved') return activeWorld.posts.filter((p) => p.bookmarkedByUser);
    if (feedFilter === 'cast') {
      const charIds = new Set(activeWorld.characters.map((c) => c.id));
      return activeWorld.posts.filter((p) => charIds.has(p.authorId));
    }
    return activeWorld.posts;
  }, [activeWorld.posts, activeWorld.characters, feedFilter]);

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'drama', label: 'Drama', icon: Flame },
    { id: 'messages', label: 'Messages', icon: MessageCircle, badge: unreadDms },
    { id: 'notifications', label: 'Alerts', icon: Bell, badge: unreadNotifs },
    { id: 'cast', label: 'Cast', icon: Users },
    { id: 'worlds', label: 'Worlds', icon: Compass },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const isMessagesView = activeTab === 'messages';

  return (
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#111215] text-[#111827] dark:text-[#F3F4F6]">
      {/* Mobile Top Bar (compact 44px single bar) */}
      <header className="lg:hidden sticky top-0 z-30 h-[44px] px-3 bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="font-display font-extrabold text-[16px] tracking-tight text-zinc-900 dark:text-white whitespace-nowrap"
          >
            Castline
          </button>
          <span className="text-[11.5px] font-mono tabular-nums text-amber-400 font-semibold whitespace-nowrap">
            Day {activeWorld.day} · Lvl {activeWorld.persona.level}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setContentFilterOpen(true)}
            title="Switch between Family Friendly and 18+ Version"
            className={`px-2 py-1 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
              state.contentFilter === 'mature'
                ? 'border-amber-500/50 bg-amber-500/12 text-amber-500'
                : state.contentFilter === 'safe'
                ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-500'
                : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            {state.contentFilter === 'mature' ? (
              <ShieldAlert className="w-3 h-3" />
            ) : state.contentFilter === 'safe' ? (
              <ShieldCheck className="w-3 h-3" />
            ) : (
              <Shield className="w-3 h-3 text-[#3898FF]" />
            )}
            {getRatingMeta(state.contentFilter).shortLabel}
          </button>
          <button
            type="button"
            onClick={() => setFandomPickerOpen(true)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#3898FF] hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Pick fandoms"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className="relative w-8 h-8 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="absolute top-1 right-1 min-w-[13px] h-3.5 px-1 rounded-full bg-[#3898FF] text-white text-[9px] font-mono flex items-center justify-center">
                {unreadNotifs}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className={`mx-auto flex ${isMessagesView ? 'max-w-[1480px]' : 'max-w-[1320px]'}`}>
        {/* Desktop Left Rail */}
        <aside className="hidden lg:flex flex-col justify-between w-[235px] shrink-0 px-4 py-5 sticky top-0 h-screen border-r border-zinc-200 dark:border-zinc-800/80 bg-[#FAFAFB] dark:bg-[#111215]">
          <div>
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className="px-3 py-2 font-display font-extrabold text-[22px] tracking-tight text-zinc-900 dark:text-white whitespace-nowrap"
            >
              Castline
            </button>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[15px] transition-colors whitespace-nowrap ${
                      active
                        ? 'font-display font-bold text-zinc-900 dark:text-white bg-zinc-200/70 dark:bg-[#1F2127]'
                        : 'font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/40 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 shrink-0 ${item.id === 'drama' && active ? 'text-red-500' : ''}`} />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#3898FF] text-white text-[11px] font-mono tabular-nums font-semibold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-5 w-full py-2.5 px-4 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] text-white font-display font-semibold text-[14.5px] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Feather className="w-4 h-4" />
              New Post
            </button>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
            <PWAInstallButton variant="sidebar" />
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-white/[0.04]"
            >
              {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{state.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-white/[0.04] text-left"
            >
              <Avatar src={activeWorld.persona.avatarUrl} alt={activeWorld.persona.name} initials={activeWorld.persona.avatarInitials} accent={activeWorld.persona.avatarAccent} fallbackVariant="silhouette" size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-zinc-900 dark:text-white truncate">{activeWorld.persona.name}</div>
                <div className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">@{activeWorld.persona.handle}</div>
              </div>
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className={`flex-1 min-w-0 ${isMessagesView && !profileViewTarget ? '' : 'pb-[80px] lg:pb-12'}`}>
          {profileViewTarget && (
            <CharacterProfileView
              character={
                profileViewTarget.kind === 'character'
                  ? activeWorld.characters.find((c) => c.id === profileViewTarget.id)
                  : undefined
              }
              ambientAccount={profileViewTarget.kind === 'ambient' ? profileViewTarget.account : undefined}
              posts={activeWorld.posts}
              activities={activeWorld.activities}
              timestampMode={state.showTimestamps}
              onBack={() => setProfileViewTarget(null)}
              onToggleFollow={(characterId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  characters: w.characters.map((c) =>
                    c.id === characterId ? { ...c, isUserFollowing: !c.isUserFollowing } : c
                  ),
                }))
              }
              onOpenDm={handleOpenDm}
              onStartActivityWith={(c) => {
                setActivityInitialCharId(c.id);
                setActivityModalOpen(true);
              }}
              getFilterReason={getFilterReason}
              postHandlers={postHandlers}
            />
          )}

          {!profileViewTarget && activeTab === 'feed' && (
            <div className="min-h-screen relative">
              {/* Desktop Feed Title Row (hidden on mobile to maximize screen space) */}
              <div className="hidden lg:flex px-5 pt-3 pb-2 items-center justify-between gap-2 bg-white dark:bg-[#111215] border-b border-zinc-200 dark:border-zinc-800/80">
                <div className="min-w-0">
                  <h1 className="font-display font-bold text-[19px] text-zinc-900 dark:text-white truncate leading-tight">
                    {activeWorld.name}
                  </h1>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
                    Day {activeWorld.day} · <span className="font-mono tabular-nums">{formatCompact(activeWorld.persona.followers)}</span> followers · unlimited chats
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setContentFilterOpen(true)}
                    title="Switch between Family Friendly and 18+ Version"
                    className={`px-2.5 py-1.5 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                      state.contentFilter === 'mature'
                        ? 'border-amber-500/50 bg-amber-500/12 text-amber-500 hover:bg-amber-500/20'
                        : state.contentFilter === 'safe'
                        ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-500 hover:bg-emerald-500/20'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {state.contentFilter === 'mature' ? (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    ) : state.contentFilter === 'safe' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Shield className="w-3.5 h-3.5 text-[#3898FF]" />
                    )}
                    {getRatingMeta(state.contentFilter).shortLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBotWave(false)}
                    disabled={runningBotWave || activeWorld.posts.length === 0}
                    className="px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    {runningBotWave ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3898FF]" />
                    ) : (
                      <Users className="w-3.5 h-3.5" />
                    )}
                    Bot wave
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRefreshFeed()}
                    disabled={refreshingFeed}
                    className="px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingFeed ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Stories row — scrolls naturally with feed instead of pinning over content */}
              <div className="px-3 sm:px-5 py-2 flex items-center gap-3 overflow-x-auto bg-white dark:bg-[#111215] border-b border-zinc-100 dark:border-zinc-800/60">
                <button
                  type="button"
                  onClick={() => setStoryComposerOpen(true)}
                  className="flex flex-col items-center gap-1 shrink-0"
                >
                  <div className="relative">
                    <Avatar src={activeWorld.persona.avatarUrl} alt="You" initials={activeWorld.persona.avatarInitials} accent={activeWorld.persona.avatarAccent} fallbackVariant="silhouette" size="md" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#3898FF] border-2 border-white dark:border-[#111215] text-white flex items-center justify-center">
                      <Plus className="w-2.5 h-2.5" />
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Add story</span>
                </button>

                {activeWorld.stories.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setActiveStory(st);
                      updateWorld(activeWorld.id, (w) => ({
                        ...w,
                        stories: w.stories.map((s) => (s.id === st.id ? { ...s, viewed: true } : s)),
                      }));
                    }}
                    className="flex flex-col items-center gap-1 shrink-0"
                  >
                    <div className={`p-0.5 rounded-full ${st.viewed ? 'ring-1 ring-zinc-600' : st.characterId === 'user' ? 'ring-2 ring-[#3898FF]' : 'ring-2 ring-emerald-400'}`}>
                      <Avatar
                        src={st.imageUrl || st.avatarUrl}
                        alt={st.name}
                        initials={st.avatarInitials}
                        accent={st.avatarAccent}
                        fallbackVariant={st.characterId === 'user' ? 'silhouette' : 'initials'}
                        size="md"
                      />
                    </div>
                    <span className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate max-w-[54px]">
                      {st.characterId === 'user' ? 'You' : st.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Compact sticky Filter Tabs bar (only bar that sticks below mobile top bar) */}
              <div className="sticky top-[44px] lg:top-0 z-20 flex items-center justify-between px-2 sm:px-3 bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80">
                <div className="flex items-center">
                  {([
                    { id: 'all', label: 'For You' },
                    { id: 'cast', label: 'Cast' },
                    { id: 'saved', label: 'Saved' },
                  ] as const).map((tab) => {
                    const active = feedFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFeedFilter(tab.id)}
                        className={`px-3.5 py-2 text-[13px] font-semibold relative transition-colors whitespace-nowrap ${
                          active ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {tab.label}
                        {active && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#3898FF] rounded-full" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex lg:hidden items-center gap-1 pr-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleBotWave(false)}
                    disabled={runningBotWave || activeWorld.posts.length === 0}
                    aria-label="Drop bot replies"
                    title="Bot wave"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                  >
                    {runningBotWave ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#3898FF]" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRefreshFeed()}
                    disabled={refreshingFeed}
                    aria-label="Refresh feed"
                    title="Refresh"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingFeed ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {feedError && (
                <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-[13px] text-rose-400">
                  <span>{feedError}</span>
                  <button type="button" onClick={() => setFeedError(null)}><X className="w-4 h-4" /></button>
                </div>
              )}

              <div>
                {filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    timestampMode={state.showTimestamps}
                    isReacting={postingReactingId === post.id}
                    isLoadingMoreReplies={loadingRepliesPostId === post.id}
                    filterReason={getFilterReason(post)}
                    {...postHandlers}
                  />
                ))}
              </div>

              {/* Status AI-style blue + speed-dial FAB (mobile/tablet) */}
              {fabOpen && (
                <div
                  className="lg:hidden fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px]"
                  onClick={() => setFabOpen(false)}
                  aria-hidden="true"
                />
              )}
              <div className="lg:hidden fixed bottom-[72px] right-4 z-40 flex flex-col items-end gap-3">
                {fabOpen && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setFabOpen(false);
                        setActivityModalOpen(true);
                      }}
                      className="flex items-center gap-2.5 animate-enter"
                    >
                      <span className="text-[13px] font-semibold text-white drop-shadow">
                        Activity
                      </span>
                      <span className="w-12 h-12 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] shadow-xl text-white flex items-center justify-center transition-transform active:scale-95">
                        <Calendar className="w-5 h-5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFabOpen(false);
                        setStoryComposerOpen(true);
                      }}
                      className="flex items-center gap-2.5 animate-enter"
                    >
                      <span className="text-[13px] font-semibold text-white drop-shadow">
                        Story
                      </span>
                      <span className="w-12 h-12 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] shadow-xl text-white flex items-center justify-center transition-transform active:scale-95">
                        <ImagePlus className="w-5 h-5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFabOpen(false);
                        setComposerOpen(true);
                      }}
                      className="flex items-center gap-2.5 animate-enter"
                    >
                      <span className="text-[13px] font-semibold text-white drop-shadow">
                        Post
                      </span>
                      <span className="w-12 h-12 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] shadow-xl text-white flex items-center justify-center transition-transform active:scale-95">
                        <SquarePen className="w-5 h-5" />
                      </span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setFabOpen((prev) => !prev)}
                  aria-label={fabOpen ? 'Close create menu' : 'Create post, story, or activity'}
                  aria-expanded={fabOpen}
                  className="w-13 h-13 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] shadow-xl text-white flex items-center justify-center transition-transform duration-150 active:scale-95"
                >
                  {fabOpen ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                </button>
              </div>
            </div>
          )}

          {!profileViewTarget && activeTab === 'drama' && (
            <DramaView
              posts={activeWorld.posts}
              trends={activeWorld.trends}
              timestampMode={state.showTimestamps}
              isGeneratingDrama={generatingDrama}
              dramaError={dramaError}
              onStirDrama={handleStirDrama}
              getFilterReason={getFilterReason}
              postHandlers={postHandlers}
            />
          )}

          {!profileViewTarget && activeTab === 'messages' && (
            <MessagesView
              persona={activeWorld.persona}
              characters={activeWorld.characters}
              threads={activeWorld.threads}
              activeThreadId={activeThreadId}
              timestampMode={state.showTimestamps}
              isSending={isSendingChat}
              sendingThreadId={sendingThreadId}
              isRequestingProactive={requestingProactive}
              chatError={chatError}
              onSelectThread={(tid) => {
                setActiveThreadId(tid);
                if (tid) {
                  updateWorld(activeWorld.id, (w) => ({
                    ...w,
                    threads: w.threads.map((t) => (t.id === tid ? { ...t, unreadCount: 0 } : t)),
                  }));
                }
              }}
              onSendMessage={handleSendMessage}
              onContinueChat={async (threadId) => {
                const thread = activeWorld.threads.find((t) => t.id === threadId);
                if (thread) await fetchAndAppendChatReply(activeWorld, thread, thread.messages, true);
              }}
              onRegenerateLast={async (threadId) => {
                const thread = activeWorld.threads.find((t) => t.id === threadId);
                if (!thread) return;
                let cutIdx = thread.messages.length;
                while (cutIdx > 0 && thread.messages[cutIdx - 1].senderId !== 'user' && thread.messages[cutIdx - 1].senderId !== 'system') cutIdx--;
                const trimmed = thread.messages.slice(0, cutIdx);
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) => (t.id === threadId ? { ...t, messages: trimmed } : t)),
                }));
                await fetchAndAppendChatReply(activeWorld, { ...thread, messages: trimmed }, trimmed, trimmed.length === 0 || trimmed[trimmed.length - 1]?.senderId !== 'user');
              }}
              onTriggerProactiveDm={handleTriggerProactiveDm}
              onToggleProactive={(characterId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  characters: w.characters.map((c) =>
                    c.id === characterId ? { ...c, proactiveEnabled: c.proactiveEnabled === false } : c
                  ),
                }))
              }
              onToggleMessageLike={(threadId, messageId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) =>
                    t.id === threadId ? { ...t, messages: t.messages.map((m) => (m.id === messageId ? { ...m, likedByUser: !m.likedByUser } : m)) } : t
                  ),
                }))
              }
              onDeleteMessage={(threadId, messageId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) =>
                    t.id === threadId ? { ...t, messages: t.messages.filter((m) => m.id !== messageId) } : t
                  ),
                }))
              }
              onCreateThread={(participantIds, title) => {
                const chars = participantIds.map((id) => activeWorld.characters.find((c) => c.id === id)).filter((c): c is Character => Boolean(c));
                const isGroup = chars.length > 1;
                const newId = uid('thread');
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: [
                    {
                      id: newId,
                      isGroup,
                      title: title || (isGroup ? chars.map((c) => c.name.split(' ')[0]).join(', ') : chars[0]?.name || 'Chat'),
                      participantIds: chars.map((c) => c.id),
                      messages: [],
                      summary: '',
                      summarizedCount: 0,
                      unreadCount: 0,
                      lastActivityAt: new Date().toISOString(),
                      suggestedReplies: [],
                    },
                    ...w.threads,
                  ],
                }));
                return newId;
              }}
              onAddParticipant={(threadId, charId) => {
                const c = activeWorld.characters.find((item) => item.id === charId);
                if (!c) return;
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) =>
                    t.id === threadId && !t.participantIds.includes(charId)
                      ? { ...t, isGroup: true, participantIds: [...t.participantIds, charId] }
                      : t
                  ),
                }));
              }}
              onUpdateSummary={(threadId, summary) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) => (t.id === threadId ? { ...t, summary } : t)),
                }))
              }
              onClearThread={(threadId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  threads: w.threads.map((t) => (t.id === threadId ? { ...t, messages: [], summary: '', summarizedCount: 0 } : t)),
                }))
              }
              onDeleteThread={(threadId) => {
                updateWorld(activeWorld.id, (w) => ({ ...w, threads: w.threads.filter((t) => t.id !== threadId) }));
                if (activeThreadId === threadId) setActiveThreadId(null);
              }}
              onDismissError={() => setChatError(null)}
            />
          )}

          {!profileViewTarget && activeTab === 'notifications' && (
            <NotificationsView
              notifications={activeWorld.notifications}
              timestampMode={state.showTimestamps}
              onMarkAllRead={() =>
                updateWorld(activeWorld.id, (w) => ({ ...w, notifications: w.notifications.map((n) => ({ ...n, read: true })) }))
              }
              onClickNotification={(item) => {
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  notifications: w.notifications.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
                }));
                if (item.targetThreadId) {
                  setActiveThreadId(item.targetThreadId);
                  setActiveTab('messages');
                } else {
                  setActiveTab('feed');
                }
              }}
            />
          )}

          {!profileViewTarget && activeTab === 'cast' && (
            <CastView
              characters={activeWorld.characters}
              onOpenDm={handleOpenDm}
              onOpenProfile={(c) => {
                setProfileViewTarget({ kind: 'character', id: c.id });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onStartActivityWith={(c) => {
                setActivityInitialCharId(c.id);
                setActivityModalOpen(true);
              }}
              onOpenFandomPicker={() => setFandomPickerOpen(true)}
              onAddCharacter={(char) => {
                updateWorld(activeWorld.id, (w) => ({ ...w, characters: [...w.characters, char] }));
                showToast(`${char.name} added`);
              }}
              onUpdateCharacter={(char) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  characters: w.characters.map((c) => (c.id === char.id ? char : c)),
                  posts: w.posts.map((p) => ({
                    ...p,
                    authorAvatarUrl: p.authorId === char.id ? char.avatarUrl : p.authorAvatarUrl,
                    replies: p.replies.map((r) =>
                      r.authorId === char.id ? { ...r, authorAvatarUrl: char.avatarUrl } : r
                    ),
                  })),
                  stories: w.stories.map((s) =>
                    s.characterId === char.id ? { ...s, avatarUrl: char.avatarUrl } : s
                  ),
                }))
              }
              onDeleteCharacter={(charId) =>
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  characters: w.characters.filter((c) => c.id !== charId),
                }))
              }
            />
          )}

          {!profileViewTarget && activeTab === 'worlds' && (
            <WorldsView
              worlds={state.worlds}
              activeWorldId={state.activeWorldId}
              isGeneratingWorld={isGeneratingWorld}
              isImportingWorld={isImportingWorld}
              worldError={worldError}
              onSelectWorld={(worldId) => {
                const target = state.worlds.find((w) => w.id === worldId);
                setState((prev) => ({ ...prev, activeWorldId: worldId }));
                setActiveThreadId(target?.threads[0]?.id ?? null);
                setActiveTab('feed');
              }}
              onGenerateWorld={handleGenerateWorld}
              onImportStatusWorld={handleImportStatusWorld}
              onOpenFandomPicker={() => setFandomPickerOpen(true)}
              onDeleteWorld={(worldId) => {
                setState((prev) => {
                  const remaining = prev.worlds.filter((w) => w.id !== worldId);
                  if (remaining.length === 0) return prev;
                  return { ...prev, worlds: remaining, activeWorldId: prev.activeWorldId === worldId ? remaining[0].id : prev.activeWorldId };
                });
              }}
            />
          )}

          {!profileViewTarget && activeTab === 'profile' && (
            <ProfileView
              world={activeWorld}
              theme={state.theme}
              timestampMode={state.showTimestamps}
              autoProactiveDms={state.autoProactiveDms}
              contentFilter={state.contentFilter}
              onOpenContentFilter={() => setContentFilterOpen(true)}
              getFilterReason={getFilterReason}
              onUpdatePersona={(persona: Persona) => {
                updateWorld(activeWorld.id, (w) => ({
                  ...w,
                  persona,
                  posts: w.posts.map((p) => ({
                    ...p,
                    authorAvatarUrl: p.authorId === 'user' ? persona.avatarUrl : p.authorAvatarUrl,
                    replies: p.replies.map((r) =>
                      r.authorId === 'user' ? { ...r, authorAvatarUrl: persona.avatarUrl } : r
                    ),
                  })),
                }));
                showToast('Profile updated');
              }}
              onToggleTheme={() => setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))}
              onToggleTimestampMode={() => setState((prev) => ({ ...prev, showTimestamps: prev.showTimestamps === 'relative' ? 'exact' : 'relative' }))}
              onToggleAutoProactive={() => setState((prev) => ({ ...prev, autoProactiveDms: !prev.autoProactiveDms }))}
              onOpenWorlds={() => setActiveTab('worlds')}
              onExportData={() => {
                const json = exportStateJson(state);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `castline-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('Backup exported');
              }}
              onImportData={(jsonText) => {
                const next = importStateJson(jsonText);
                setState(next);
                showToast('Backup imported');
              }}
              onResetAll={() => {
                const fresh = clearAppState();
                setState(fresh);
                setActiveThreadId(fresh.worlds[0]?.threads[0]?.id ?? null);
                setActiveTab('feed');
                showToast('Reset to default world');
              }}
              postHandlers={postHandlers}
            />
          )}
        </main>

        {!isMessagesView && (
          <RightRail
            world={activeWorld}
            triggeringEventId={triggeringEventId}
            onTriggerEvent={handleTriggerEvent}
            onOpenDm={handleOpenDm}
            onOpenActivity={() => setActivityModalOpen(true)}
            onOpenFandomPicker={() => setFandomPickerOpen(true)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}
      </div>

      {/* Mobile Bottom Nav (56px) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[56px] pb-safe bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800/80 grid grid-cols-5 items-center">
        {[
          { id: 'feed' as NavTab, label: 'Feed', icon: Home },
          { id: 'drama' as NavTab, label: 'Drama', icon: Flame },
          { id: 'messages' as NavTab, label: 'Chat', icon: MessageCircle, badge: unreadDms },
          { id: 'cast' as NavTab, label: 'Cast', icon: Users },
          { id: 'profile' as NavTab, label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center h-full min-h-[44px] ${
                active ? (item.id === 'drama' ? 'text-red-500' : 'text-[#3898FF]') : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute top-1.5 right-[26%] min-w-[15px] h-[15px] px-1 rounded-full bg-[#3898FF] text-white text-[9px] font-mono flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals & Sheets */}
      <ComposerModal
        open={composerOpen}
        persona={activeWorld.persona}
        characters={activeWorld.characters}
        onClose={() => setComposerOpen(false)}
        onSubmit={async (payload) => {
          setActiveTab('feed');
          await handleCreatePost(payload);
        }}
      />

      <StoryComposerModal
        open={storyComposerOpen}
        persona={activeWorld.persona}
        onClose={() => setStoryComposerOpen(false)}
        onSubmit={({ caption, imageUrl }) => {
          const newStory: StoryCircle = {
            id: uid('story'),
            characterId: 'user',
            name: activeWorld.persona.name,
            avatarUrl: activeWorld.persona.avatarUrl,
            avatarInitials: activeWorld.persona.avatarInitials,
            avatarAccent: activeWorld.persona.avatarAccent,
            caption,
            imageUrl,
            createdAt: new Date().toISOString(),
            viewed: false,
          };
          updateWorld(activeWorld.id, (w) => ({
            ...w,
            stories: [newStory, ...w.stories],
          }));
          setActiveTab('feed');
          showToast('Story posted');
        }}
      />

      <ContentFilterModal
        open={contentFilterOpen}
        contentFilter={state.contentFilter}
        hideSensitivePosts={state.hideSensitivePosts}
        mutedWords={state.mutedWords}
        onClose={() => setContentFilterOpen(false)}
        onChangeRating={(rating: ContentRating) => {
          setState((prev) => ({ ...prev, contentFilter: rating, hasChosenVersion: true }));
          showToast(`Switched to ${getRatingMeta(rating).title}`);
        }}
        onToggleHideSensitive={() =>
          setState((prev) => ({ ...prev, hideSensitivePosts: !prev.hideSensitivePosts }))
        }
        onUpdateMutedWords={(mutedWords) => setState((prev) => ({ ...prev, mutedWords }))}
      />

      <VersionChoiceModal
        open={!state.hasChosenVersion}
        onSelect={(rating: ContentRating) => {
          setState((prev) => ({ ...prev, contentFilter: rating, hasChosenVersion: true }));
          showToast(
            rating === 'safe'
              ? 'Family Friendly version enabled'
              : '18+ Version enabled (non-explicit)'
          );
        }}
      />

      <CreateActivityModal
        open={activityModalOpen}
        day={activeWorld.day}
        characters={activeWorld.characters}
        initialCharacterId={activityInitialCharId}
        isRunning={runningActivity}
        onClose={() => {
          setActivityModalOpen(false);
          setActivityInitialCharId(undefined);
        }}
        onSubmit={handleRunActivity}
      />

      <FandomPickerModal
        open={fandomPickerOpen}
        selectedFandoms={state.selectedFandoms}
        existingCharacterNames={activeWorld.characters.map((c) => c.name)}
        onSaveFandoms={(fandoms) => setState((prev) => ({ ...prev, selectedFandoms: fandoms }))}
        onAddCharacter={handleAddFandomCharacter}
        onClose={() => setFandomPickerOpen(false)}
      />

      <OutcomeSheet
        outcome={outcomeSheet}
        onClose={() => setOutcomeSheet(null)}
        onUndo={() => {
          if (undoWorldRef.current) {
            const snap = undoWorldRef.current;
            setState((prev) => ({
              ...prev,
              worlds: prev.worlds.map((w) => (w.id === snap.id ? snap : w)),
            }));
            undoWorldRef.current = null;
            setOutcomeSheet(null);
            showToast('Last action undone');
          }
        }}
      />

      <AvatarMatchModal
        open={Boolean(avatarMatchSummary)}
        worldName={activeWorld.name}
        statsSummary={avatarMatchSummary || ''}
        persona={activeWorld.persona}
        characters={activeWorld.characters}
        onSetPersonaAvatar={(dataUrl) => {
          updateWorld(activeWorld.id, (w) => ({
            ...w,
            persona: { ...w.persona, avatarUrl: dataUrl },
            posts: w.posts.map((p) => (p.authorId === 'user' ? { ...p, authorAvatarUrl: dataUrl } : p)),
          }));
        }}
        onSetCharacterAvatar={(characterId, dataUrl) => {
          updateWorld(activeWorld.id, (w) => ({
            ...w,
            characters: w.characters.map((c) => (c.id === characterId ? { ...c, avatarUrl: dataUrl } : c)),
            posts: w.posts.map((p) => (p.authorId === characterId ? { ...p, authorAvatarUrl: dataUrl } : p)),
            stories: w.stories.map((s) => (s.characterId === characterId ? { ...s, avatarUrl: dataUrl } : s)),
          }));
        }}
        onClose={() => setAvatarMatchSummary(null)}
      />

      {/* Story viewer modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setActiveStory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border border-zinc-800 overflow-hidden animate-enter relative ${
              activeStory.imageUrl ? 'aspect-[4/5] flex flex-col justify-between bg-black' : 'bg-[#1A1C21] p-6 text-center space-y-4'
            }`}
          >
            {activeStory.imageUrl ? (
              <>
                <img
                  src={activeStory.imageUrl}
                  alt={activeStory.caption || `${activeStory.name}'s story`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
                <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={activeStory.avatarUrl}
                      alt={activeStory.name}
                      initials={activeStory.avatarInitials}
                      accent={activeStory.avatarAccent}
                      fallbackVariant={activeStory.characterId === 'user' ? 'silhouette' : 'initials'}
                      size="sm"
                      className="ring-2 ring-white/40"
                    />
                    <span className="font-display font-bold text-[15px] text-white truncate drop-shadow">
                      {activeStory.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStory(null)}
                    aria-label="Close story"
                    className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="relative z-10 p-4 space-y-3">
                  {activeStory.caption && (
                    <p className="text-center text-[15px] font-medium leading-snug text-white drop-shadow break-words">
                      {activeStory.caption}
                    </p>
                  )}
                  <div className="flex justify-center gap-2">
                    {activeStory.characterId === 'user' ? (
                      <button
                        type="button"
                        onClick={() => {
                          const storyId = activeStory.id;
                          updateWorld(activeWorld.id, (w) => ({
                            ...w,
                            stories: w.stories.filter((s) => s.id !== storyId),
                          }));
                          setActiveStory(null);
                          showToast('Story deleted');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white text-[13px] font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete story
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const ch = activeWorld.characters.find((c) => c.id === activeStory.characterId);
                          setActiveStory(null);
                          if (ch) handleOpenDm(ch);
                        }}
                        className="px-5 py-2 rounded-full bg-[#3898FF] text-white text-[13.5px] font-semibold"
                      >
                        Reply in DM
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveStory(null)}
                      className="px-4 py-2 rounded-full bg-black/60 text-white text-[13.5px]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-center">
                  <Avatar
                    src={activeStory.avatarUrl}
                    alt={activeStory.name}
                    initials={activeStory.avatarInitials}
                    accent={activeStory.avatarAccent}
                    fallbackVariant={activeStory.characterId === 'user' ? 'silhouette' : 'initials'}
                    size="xl"
                  />
                </div>
                <div className="font-display font-bold text-[18px] text-white">{activeStory.name}</div>
                <p className="text-[15px] leading-relaxed text-zinc-200">{activeStory.caption}</p>
                <div className="flex justify-center gap-2 pt-2">
                  {activeStory.characterId === 'user' ? (
                    <button
                      type="button"
                      onClick={() => {
                        const storyId = activeStory.id;
                        updateWorld(activeWorld.id, (w) => ({
                          ...w,
                          stories: w.stories.filter((s) => s.id !== storyId),
                        }));
                        setActiveStory(null);
                        showToast('Story deleted');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white text-[13px] font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete story
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const ch = activeWorld.characters.find((c) => c.id === activeStory.characterId);
                        setActiveStory(null);
                        if (ch) handleOpenDm(ch);
                      }}
                      className="px-5 py-2 rounded-full bg-[#3898FF] text-white text-[13.5px] font-semibold"
                    >
                      Reply in DM
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveStory(null)}
                    className="px-4 py-2 rounded-full bg-zinc-800 text-zinc-300 text-[13.5px]"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13px] font-semibold shadow-xl animate-enter whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
