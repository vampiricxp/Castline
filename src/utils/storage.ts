import { AppState, World } from '../types';
import { createInitialAppState } from '../data/seedWorlds';
import { findAmbientAccount } from '../data/ambientAccounts';

const STORAGE_KEY = 'castline_state_v2';
const BASIC_PERSONA_MIGRATION_KEY = 'castline_basic_persona_v1';
const LEGACY_DEFAULT_USER_AVATAR = '/src/assets/images/avatar_user_persona_1797624402197.jpg';
const LEGACY_DEFAULT_USER_BIO = 'Digital tastemaker and chaos artist. Catch me trending or don’t bother clicking.';

function backfillAmbientAvatars(world: World): World {
  const posts = Array.isArray(world.posts)
    ? world.posts.map((p) => {
        const pAmbient = p.authorId === 'user' ? undefined : findAmbientAccount(p.authorName, p.authorHandle);
        const replies = Array.isArray(p.replies)
          ? p.replies.map((r) => {
              const rAmbient = r.authorId === 'user' ? undefined : findAmbientAccount(r.authorName, r.authorHandle);
              if (rAmbient && (!r.authorAvatarUrl || r.authorAvatarUrl.startsWith('data:image/svg+xml'))) {
                return {
                  ...r,
                  authorAvatarUrl: rAmbient.avatarUrl,
                  authorAccent: rAmbient.accent,
                  authorVerified: rAmbient.verified,
                };
              }
              return r;
            })
          : [];
        return {
          ...p,
          ...(pAmbient && (!p.authorAvatarUrl || p.authorAvatarUrl.startsWith('data:image/svg+xml'))
            ? {
                authorAvatarUrl: pAmbient.avatarUrl,
                authorAccent: pAmbient.accent,
                authorVerified: pAmbient.verified,
              }
            : {}),
          replies,
        };
      })
    : [];

  const notifications = Array.isArray(world.notifications)
    ? world.notifications.map((n) => {
        const nAmbient = findAmbientAccount(n.actorName, n.actorHandle);
        if (nAmbient && (!n.actorAvatarUrl || n.actorAvatarUrl.startsWith('data:image/svg+xml'))) {
          return { ...n, actorAvatarUrl: nAmbient.avatarUrl, actorAccent: nAmbient.accent };
        }
        return n;
      })
    : [];

  return { ...world, posts, notifications };
}

function migrateWorld(w: Partial<World>, fallback: World): World {
  const base: World = {
    ...fallback,
    ...w,
    fandoms: Array.isArray(w.fandoms) ? w.fandoms : fallback.fandoms,
    day: typeof w.day === 'number' && w.day >= 1 ? w.day : fallback.day,
    activities: Array.isArray(w.activities) ? w.activities : [],
    stories: Array.isArray(w.stories) ? w.stories : fallback.stories,
    persona: {
      ...fallback.persona,
      ...(w.persona || {}),
      xp: typeof w.persona?.xp === 'number' ? w.persona.xp : 120,
      level: typeof w.persona?.level === 'number' ? w.persona.level : 1,
      mainGoal: w.persona?.mainGoal || fallback.persona.mainGoal,
      goalProgress: typeof w.persona?.goalProgress === 'number' ? w.persona.goalProgress : 24,
      presence: {
        humor: typeof w.persona?.presence?.humor === 'number' ? w.persona.presence.humor : 68.4,
        aura: typeof w.persona?.presence?.aura === 'number' ? w.persona.presence.aura : 61.2,
        drama: typeof w.persona?.presence?.drama === 'number' ? w.persona.presence.drama : 54.0,
        charisma: typeof w.persona?.presence?.charisma === 'number' ? w.persona.presence.charisma : 72.5,
      },
    },
    characters: Array.isArray(w.characters)
      ? w.characters.map((c) => ({
          ...c,
          proactiveEnabled: typeof c.proactiveEnabled === 'boolean' ? c.proactiveEnabled : true,
          currentlyFeeling: c.currentlyFeeling || `${c.name} is keeping an eye on your next move.`,
          relationshipNote: c.relationshipNote || `Chemistry is building as ${c.relationshipLabel.toLowerCase()}.`,
        }))
      : fallback.characters,
  };
  return backfillAmbientAvatars(base);
}

function resetPersonaToBasic(world: World): World {
  return {
    ...world,
    persona: {
      ...world.persona,
      avatarUrl: undefined,
      bannerUrl: undefined,
      avatarAccent: 'bg-zinc-600',
      verified: false,
      bio: world.persona.bio === LEGACY_DEFAULT_USER_BIO ? '' : world.persona.bio,
      location: world.persona.location === 'Eastside Soundstage' ? '' : world.persona.location,
    },
    posts: world.posts.map((p) => ({
      ...p,
      ...(p.authorId === 'user' ? { authorAvatarUrl: undefined, authorAccent: 'bg-zinc-600', authorVerified: false } : {}),
      replies: p.replies.map((r) =>
        r.authorId === 'user' ? { ...r, authorAvatarUrl: undefined, authorAccent: 'bg-zinc-600', authorVerified: false } : r
      ),
    })),
    stories: world.stories.map((s) =>
      s.characterId === 'user' ? { ...s, avatarUrl: undefined, avatarAccent: 'bg-zinc-600' } : s
    ),
  };
}

export function loadAppState(): AppState {
  const initial = createInitialAppState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('castline_state_v1');
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.worlds) || parsed.worlds.length === 0) {
      return initial;
    }
    const needsBasicReset = !localStorage.getItem(BASIC_PERSONA_MIGRATION_KEY);
    const migratedWorlds = parsed.worlds.map((w, i) => {
      const migrated = migrateWorld(w, initial.worlds[i % initial.worlds.length]);
      if (needsBasicReset) {
        return resetPersonaToBasic(migrated);
      }
      if (migrated.persona.avatarUrl === LEGACY_DEFAULT_USER_AVATAR) {
        return {
          ...migrated,
          persona: { ...migrated.persona, avatarUrl: undefined, avatarAccent: 'bg-zinc-600' },
        };
      }
      return migrated;
    });
    if (needsBasicReset) {
      localStorage.setItem(BASIC_PERSONA_MIGRATION_KEY, '1');
    }
    const activeWorldId = migratedWorlds.some((w) => w.id === parsed.activeWorldId)
      ? (parsed.activeWorldId as string)
      : migratedWorlds[0].id;
    return {
      activeWorldId,
      worlds: migratedWorlds,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      autoReplies: typeof parsed.autoReplies === 'boolean' ? parsed.autoReplies : true,
      autoProactiveDms: typeof parsed.autoProactiveDms === 'boolean' ? parsed.autoProactiveDms : true,
      showTimestamps: parsed.showTimestamps === 'exact' ? 'exact' : 'relative',
      selectedFandoms: Array.isArray(parsed.selectedFandoms) ? parsed.selectedFandoms : ['K-pop', 'Jujutsu Kaisen'],
      contentFilter:
        parsed.contentFilter === 'safe' || parsed.contentFilter === 'mature' ? parsed.contentFilter : 'standard',
      hideSensitivePosts: typeof parsed.hideSensitivePosts === 'boolean' ? parsed.hideSensitivePosts : true,
      mutedWords: Array.isArray(parsed.mutedWords)
        ? parsed.mutedWords.filter((w): w is string => typeof w === 'string' && w.trim().length > 0).slice(0, 50)
        : [],
      hasChosenVersion: Boolean(parsed.hasChosenVersion),
    };
  } catch {
    return initial;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist state to localStorage:', err);
  }
}

export function clearAppState(): AppState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('castline_state_v1');
  } catch {
    // ignore storage removal errors
  }
  return createInitialAppState();
}

export function exportStateJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(json: string): AppState {
  const initial = createInitialAppState();
  const parsed = JSON.parse(json) as Partial<AppState>;
  if (!Array.isArray(parsed.worlds) || parsed.worlds.length === 0) {
    throw new Error('Invalid backup file: no worlds found.');
  }
  const migratedWorlds = parsed.worlds.map((w, i) =>
    migrateWorld(w, initial.worlds[i % initial.worlds.length])
  );
  return {
    activeWorldId: migratedWorlds.some((w) => w.id === parsed.activeWorldId)
      ? (parsed.activeWorldId as string)
      : migratedWorlds[0].id,
    worlds: migratedWorlds,
    theme: parsed.theme === 'light' ? 'light' : 'dark',
    autoReplies: typeof parsed.autoReplies === 'boolean' ? parsed.autoReplies : true,
    autoProactiveDms: typeof parsed.autoProactiveDms === 'boolean' ? parsed.autoProactiveDms : true,
    showTimestamps: parsed.showTimestamps === 'exact' ? 'exact' : 'relative',
    selectedFandoms: Array.isArray(parsed.selectedFandoms) ? parsed.selectedFandoms : [],
    contentFilter:
      parsed.contentFilter === 'safe' || parsed.contentFilter === 'mature' ? parsed.contentFilter : 'standard',
    hideSensitivePosts: typeof parsed.hideSensitivePosts === 'boolean' ? parsed.hideSensitivePosts : true,
    mutedWords: Array.isArray(parsed.mutedWords)
      ? parsed.mutedWords.filter((w): w is string => typeof w === 'string' && w.trim().length > 0).slice(0, 50)
      : [],
    hasChosenVersion: typeof parsed.hasChosenVersion === 'boolean' ? parsed.hasChosenVersion : true,
  };
}
