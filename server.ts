import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: '15mb' }));

const MODEL = 'gemini-helium';

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string } | undefined;
  const msg = anyErr?.message || 'Unexpected error calling Gemini API.';
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 500, message: 'Server API key is not configured. Check Settings > Secrets.' };
  }
  if (anyErr?.status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return { status: 429, message: 'Rate limit reached. Please wait a moment and try again.' };
  }
  if (anyErr?.status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'API key permission error. Please verify your key in Settings > Secrets.' };
  }
  return { status: anyErr?.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500, message: msg };
}

function safeParseJson<T>(raw: string | undefined): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('Model returned an empty response.');
  }
  return JSON.parse(cleaned) as T;
}

interface CharacterPayload {
  id: string;
  name: string;
  handle: string;
  fandom?: string;
  isCanon?: boolean;
  role: string;
  bio: string;
  personality: string;
  textingStyle: string;
  relationshipScore: number;
  relationshipLabel: string;
  mood: string;
  currentlyFeeling?: string;
  memories: string[];
}

function formatCharacterBrief(c: CharacterPayload): string {
  const mem = Array.isArray(c.memories) && c.memories.length > 0
    ? c.memories.slice(-8).join('; ')
    : 'No private memories logged yet.';
  const canonTag = c.fandom ? ` [CANON FROM: ${clampString(c.fandom, 60)} — stay strictly true to their authentic canon lore, voice, quirks, catchphrases, and personality!]` : '';
  return [
    `- ID: ${clampString(c.id, 60)}`,
    `  Name: ${clampString(c.name, 80)} (@${clampString(c.handle, 50)})${canonTag}`,
    `  Role: ${clampString(c.role, 120)}`,
    `  Personality: ${clampString(c.personality, 600)}`,
    `  Texting Style: ${clampString(c.textingStyle, 350)}`,
    `  Current Mood: ${clampString(c.mood, 40, 'Neutral')}`,
    `  Inner Feeling about user: ${clampString(c.currentlyFeeling, 300)}`,
    `  Relationship: ${clampString(c.relationshipLabel, 40)} (${Math.round((clampNumber(c.relationshipScore, -100, 100, 0) + 100) / 2)}%)`,
    `  Memories: ${mem}`,
  ].join('\n');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model: MODEL });
});

function formatContentRatingRule(rating: unknown): string {
  if (rating === 'safe') {
    return 'CONTENT FILTER (ALL AGES / SAFE): Keep ALL dialogue, posts, drama, and replies strictly PG/clean. Zero profanity, zero alcohol/substance references, zero suggestive heat, and keep conflict lighthearted and wholesome.';
  }
  if (rating === 'mature') {
    return 'CONTENT FILTER (18+ MATURE): Mature TV-MA romance-drama tone is enabled — allow bold flirting, suggestive teasing, charged romantic tension, fade-to-black chemistry, late-night nightlife/drinking references, intense jealousy, sharper roasting, and natural adult profanity when fitting the canon character. Keep it non-explicit (no graphic sexual descriptions, explicit pornography, non-consensual sexual content, or self-harm).';
  }
  return 'CONTENT FILTER (13+ STANDARD): Keep content PG-13 — lively fandom drama, rivalries, teasing, rumors, and mild romance are welcome, avoiding heavy profanity, substance abuse, or explicit mature themes.';
}

const AMBIENT_ROSTER_BRIEF = `RECURRING AESTHETIC COMMUNITY & BOT ACCOUNTS (use characterId="fan" or "press" with exact fanName/fanHandle! Vary them widely across replies so the timeline feels packed with lively real-feeling mutuals, lurkers, and stans):
PRESS / INSIDER:
- Fame Drop (@famedrop) [verified press]: breaking insider rumors, negotiations, exclusive headlines.
- GMZ (@gmz) [verified press]: chaotic tabloid sightings, leaks, shipping rumors.
- Chart Watch (@chartwatch) [verified press]: viral spikes, trends, follower counts, tickets.
AESTHETIC STAN & INTERACTION BOTS:
- velvet hour (@velvet_hour): dreamy twilight stan typing soft lowercase reactions ("this feels like a car ride at 1am").
- rainonmywindow (@rainonmywindow): moody late-night observer with wry poetic one-liners & subtle side-eye.
- b_side.vinyl (@b_side_vinyl): music-nerd stan obsessed with bridges, mixes, headphones, and unreleased demos.
- matcha_at_2am (@matcha_at_2am): cafe-core mutual giving playful ratings & complimenting outfits.
- mochi.on.mute (@mochi_on_mute): cozy sleepy reply bot ("curling up to read these replies").
- silverdigicam (@silverdigicam): Y2K flash-photo archivist obsessed with visual eras, lighting, and candids.
- mothlight.zip (@mothlight_zip): overthinks cryptic captions like album clues; quiet lowercase wit.
- angelicstatic (@angelicstatic): chronically online hype & panic bot ("oh we are SO back", "delete before PR wakes up").
- cherryontrack (@cherryontrack): playful coquette mutual swooning over banter & flirty replies.
- cloud9fancam (@cloud9fancam): lives for 4K edits, slow-mo clips, and teasing drama posts as teaser trailers.
- polaroid.sigh (@polaroid_sigh): nostalgic soft-launch spotter cheering on friendships & chemistry.
- strawberries.mp3 (@strawberries_mp3): sweet chaotic reply bot hyping the user & teasing rivals.
- kisserofclouds (@kisserofclouds): gentle romanticist typing soft lowercase reactions.
- linenandstatic (@linenandstatic): dry minimalist critic making deadpan observations about vibes & PR timing.
CLASSIC STAN ACCOUNTS:
- vocallinecrisis (@vocallinecrisis): concept theories, era lore, lowercase stan energy.
- lightstick_collector (@lightstick_collector): complains about ticket prices, streams 4K fancams in bed, occasional ALL CAPS.
- softie_hours (@softie_hours): dry sarcastic lowercase one-liners roasting staff & chaotic cast posts.
- lua_visuals (@lua_visuals): witty @handle clapbacks ("imagine being the...").
- vocal_void (@vocal_void): deadpan 3-5 word reactions ("not the purple LEDs", "here we go again").
- neon_nectar (@neon_nectar): running jokes, shipping chaos, calling out repeat habits.
- main_era_archive (@main_era_archive): keeps receipts/screenshots, hypes the user & ships.
- tea_and_pixels (@tea_and_pixels): playful reply-guy quoting iconic moments ("actually iconic").
- afterhours_feed (@afterhours_feed): 3am reactions to suspicious posts & subtweets.`;

// 1. Unlimited 1-on-1 DM or Group Chat reply (strict canon fidelity + inner feelings!)
app.post('/api/chat/reply', async (req, res) => {
  try {
    const ai = getAI();
    const {
      worldName,
      worldSetting,
      storySummary,
      day,
      persona,
      participants,
      isGroup,
      threadTitle,
      conversationSummary,
      messages,
      nudgeMode,
      recentFeedContext,
      recentActivities,
    } = req.body ?? {};

    if (!Array.isArray(participants) || participants.length === 0) {
      res.status(400).json({ error: 'At least one character participant is required.' });
      return;
    }

    const safeParticipants = participants.slice(0, 6) as CharacterPayload[];
    const participantBriefs = safeParticipants.map(formatCharacterBrief).join('\n');
    const historySlice = Array.isArray(messages) ? messages.slice(-36) : [];
    const transcript = historySlice
      .map((m: { senderName?: string; senderId?: string; content?: string; replyToSnippet?: string }) => {
        const who = m.senderId === 'user'
          ? `${clampString(persona?.name, 60, 'User')} (@${clampString(persona?.handle, 40, 'user')})`
          : clampString(m.senderName, 60, 'Character');
        const replyPrefix = m.replyToSnippet ? `[replying to "${clampString(m.replyToSnippet, 100)}"] ` : '';
        return `${who}: ${replyPrefix}${clampString(m.content, 1200)}`;
      })
      .join('\n');

    const groupRule = isGroup
      ? `This is a lively GROUP CHAT titled "${clampString(threadTitle, 80, 'Group Chat')}". Characters talk to the user AND react directly to each other's messages in canon voice. Return 1 to 3 realistic consecutive text bubbles.`
      : `This is a private 1-on-1 DM thread between the user and ${clampString(safeParticipants[0].name, 80)}. Return 1 to 3 natural texting bubbles like real DMs (short punchy reactions, double-texts, teasing, honesty — avoid robotic essays).`;

    const nudgeInstruction = nudgeMode
      ? 'The user tapped Continue so the character(s) naturally double-text, follow up on silence, react to recent drama/activities, or confess a lingering thought.'
      : 'Respond directly to the user\'s latest message in 100% canon character, with emotional continuity.';

    const systemInstruction = `You are the live character engine for Castline, a Status AI-style social media roleplay app.

WORLD: ${clampString(worldName, 80)} (Day ${clampNumber(day, 1, 9999, 1)})
SETTING: ${clampString(worldSetting, 700)}
ONGOING STORY: ${clampString(storySummary, 900) || 'Things are heating up.'}
RECENT TIMELINE: ${clampString(recentFeedContext, 700) || 'Quiet for now.'}
RECENT ACTIVITIES: ${clampString(recentActivities, 500) || 'None yet.'}

USER PERSONA:
- Name: ${clampString(persona?.name, 60, 'You')} (@${clampString(persona?.handle, 40, 'you')})
- Bio: ${clampString(persona?.bio, 260)}
- Followers: ${clampNumber(persona?.followers, 0, 100000000, 0)}

CAST IN THIS CHAT:
${participantBriefs}

STRICT CANON RULES:
- For any fandom/canon character, embody their exact canon personality, speech rhythm, humor, defenses, pride, softness, lore references, and how they react to rivals/friends/crushes. Never flatten them into a generic polite assistant!
- ${groupRule}
- ${nudgeInstruction}
- *Roleplay actions in asterisks* are welcome when natural.
- Update relationshipDeltas (-6 to +8 percentage-style points) with a short vivid note explaining WHY their feeling shifted.
- Update currentlyFeeling with a fresh 1-2 sentence first-person inner monologue about how they feel about the user RIGHT NOW (Status AI style!).
- Add a concise memory only when something memorable happened.
- Provide 3 short, fun suggestedReplies the user could send next.
- ${formatContentRatingRule(req.body?.contentRating)}`;

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: `EARLIER MEMORY SUMMARY:\n${clampString(conversationSummary, 1200) || 'None yet.'}\n\nRECENT MESSAGES:\n${transcript || '(Start the conversation naturally in character.)'}\n\nReturn JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  content: { type: 'string' },
                  mood: { type: 'string' },
                },
                required: ['characterId', 'content'],
              },
            },
            relationshipDeltas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  delta: { type: 'number' },
                  note: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                },
                required: ['characterId', 'delta'],
              },
            },
            newMemories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  memory: { type: 'string' },
                },
                required: ['characterId', 'memory'],
              },
            },
            suggestedReplies: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['messages', 'suggestedReplies'],
        },
      },
    });

    const parsed = safeParseJson<{
      messages: Array<{ characterId: string; content: string; mood?: string }>;
      relationshipDeltas?: Array<{ characterId: string; delta: number; note?: string; currentlyFeeling?: string }>;
      newMemories?: Array<{ characterId: string; memory: string }>;
      suggestedReplies?: string[];
    }>(interaction.output_text);

    const validIds = new Set(safeParticipants.map((p) => p.id));
    const fallbackId = safeParticipants[0].id;

    const cleanMessages = (Array.isArray(parsed.messages) ? parsed.messages : [])
      .slice(0, 4)
      .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
      .map((m) => ({
        characterId: validIds.has(m.characterId) ? m.characterId : fallbackId,
        content: m.content.trim().slice(0, 1200),
        mood: m.mood ? m.mood.trim().slice(0, 32) : undefined,
      }));

    if (cleanMessages.length === 0) {
      throw new Error('Model did not generate any character messages.');
    }

    res.json({
      messages: cleanMessages,
      relationshipDeltas: (Array.isArray(parsed.relationshipDeltas) ? parsed.relationshipDeltas : [])
        .filter((d) => d && validIds.has(d.characterId))
        .map((d) => ({
          characterId: d.characterId,
          delta: clampNumber(d.delta, -10, 10, 0),
          note: d.note ? d.note.trim().slice(0, 140) : undefined,
          currentlyFeeling: d.currentlyFeeling ? d.currentlyFeeling.trim().slice(0, 280) : undefined,
        })),
      newMemories: (Array.isArray(parsed.newMemories) ? parsed.newMemories : [])
        .filter((m) => m && validIds.has(m.characterId) && typeof m.memory === 'string' && m.memory.trim().length > 0)
        .slice(0, 3)
        .map((m) => ({ characterId: m.characterId, memory: m.memory.trim().slice(0, 180) })),
      suggestedReplies: (Array.isArray(parsed.suggestedReplies) ? parsed.suggestedReplies : [])
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 3)
        .map((s) => s.trim().slice(0, 90)),
    });
  } catch (err) {
    console.error('[/api/chat/reply]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 2. PROACTIVE FIRST TEXT — Character messages YOU first with a story-relevant DM!
app.post('/api/chat/proactive', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, persona, character, recentPosts, recentActivities, existingMessages } = req.body ?? {};
    if (!character || !character.id) {
      res.status(400).json({ error: 'Character is required.' });
      return;
    }

    const recentContext = (Array.isArray(recentPosts) ? recentPosts.slice(0, 6) : [])
      .map((p: { authorName?: string; content?: string }) => `${clampString(p.authorName, 50)}: ${clampString(p.content, 180)}`)
      .join('\n');

    const lastDms = (Array.isArray(existingMessages) ? existingMessages.slice(-8) : [])
      .map((m: { senderName?: string; content?: string }) => `${clampString(m.senderName, 40)}: ${clampString(m.content, 180)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You write proactive "texting you first" DMs for Castline (like Status AI).
WORLD: ${clampString(worldName, 80)} (Day ${clampNumber(day, 1, 9999, 1)})
SETTING: ${clampString(worldSetting, 600)}
STORY: ${clampString(storySummary, 700)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)}) — ${clampString(persona?.bio, 200)}

CHARACTER WHO IS TEXTING FIRST:
${formatCharacterBrief(character as CharacterPayload)}

Write 1 to 2 natural, story-relevant DM bubbles where this character texts the user FIRST — reacting to recent timeline drama, an activity they did together, jealousy/teasing, a secret, canon banter, or checking in late at night. Stay 100% true to their canon personality and texting habits!
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `RECENT TIMELINE:\n${recentContext || '(Quiet timeline)'}\nRECENT ACTIVITIES:\n${clampString(recentActivities, 400) || 'None yet'}\nLAST DM EXCHANGE:\n${lastDms || '(No prior DMs — this is their first text!)'}\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  content: { type: 'string' },
                  mood: { type: 'string' },
                },
                required: ['content'],
              },
            },
            currentlyFeeling: { type: 'string' },
            suggestedReplies: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['messages'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/chat/proactive]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 3. Summarize older chat turns for infinite memory
app.post('/api/chat/summarize', async (req, res) => {
  try {
    const ai = getAI();
    const { existingSummary, messagesToFold, personaName } = req.body ?? {};
    if (!Array.isArray(messagesToFold) || messagesToFold.length === 0) {
      res.status(400).json({ error: 'No messages provided to summarize.' });
      return;
    }

    const lines = messagesToFold
      .slice(0, 60)
      .map((m: { senderName?: string; content?: string }) => `${clampString(m.senderName, 50)}: ${clampString(m.content, 500)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: 'Condense roleplay DM history into a tight continuity summary (max 140 words) preserving emotional tension, secrets, promises, canon references, and plot points.',
      input: `User name: ${clampString(personaName, 60, 'User')}\nPrevious summary:\n${clampString(existingSummary, 1000) || 'None'}\n\nMessages to fold:\n${lines}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({ summary: (interaction.output_text ?? '').trim().slice(0, 1200) });
  } catch (err) {
    console.error('[/api/chat/summarize]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Feed reactions when user posts or replies — returns Status AI Score Changes!
app.post('/api/feed/react', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, persona, characters, postContent, parentPost } = req.body ?? {};
    const content = clampString(postContent, 600);
    if (!content) {
      res.status(400).json({ error: 'Post content is required.' });
      return;
    }

    const castList = (Array.isArray(characters) ? characters.slice(0, 10) : []) as CharacterPayload[];
    const castBrief = castList.map(formatCharacterBrief).join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You power the live social media feed of "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}).
SETTING: ${clampString(worldSetting, 600)}
WORLD CONTEXT: ${clampString(storySummary, 700)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)}) — ${clampNumber(persona?.followers, 0, 100000000, 0)} followers.

CAST:
${castBrief}

The user ${parentPost ? `REPLIED to @${clampString(parentPost.authorHandle, 40)}'s post ("${clampString(parentPost.content, 240)}")` : 'posted a new update on the main timeline'}.

${AMBIENT_ROSTER_BRIEF}

Generate authentic, punchy, CANON-TRUE social reactions that make the timeline feel genuinely alive:
- ${parentPost ? '5 to 6 replies' : '4 to 6 replies'} in natural thread order! Mix:
  • ${parentPost ? 'The original post author replying directly to @' + clampString(persona?.handle, 40) + ' (strictly in canon!) plus 1 to 2 OTHER cast members jumping in to reply to the user AND to EACH OTHER using @handles (banter, teasing, jealousy, defending, roasting!).' : '2 to 3 replies from DIFFERENT main cast members (exact characterId) strictly in canon voice — make them @-reply and bounce off EACH OTHER directly!'}
  • ${parentPost ? '2 to 3 replies from the RECURRING COMMUNITY ACCOUNTS above (use characterId: "fan" or "press" with exact fanName and fanHandle) reacting DIRECTLY to the user’s reply (@' + clampString(persona?.handle, 40) + ') or quoting cast banter!' : '2 to 3 replies from the RECURRING COMMUNITY ACCOUNTS above (use characterId: "fan" or "press" with exact fanName and fanHandle).'}
  • Include playful @handle reply chains back-and-forth (cast replying to cast, cast replying to fans, fans reacting to cast!).
- 0 or 1 quotePost from a cast member (or Fame Drop / GMZ if dramatic).
- Realistic likes, reposts, views, and POINTS/XP + FOLLOWER SCORING based on how the post/reply lands on the timeline:
  • FUNNY, WITTY, CLEVER, OR CHARMING POSTS: Reward with positive xpDelta (+35 to +95 points, higher if hilarious or iconic), positive followerDelta (${parentPost ? '+280 to +2200' : '+220 to +1900'}), and positive presenceDeltas (humor +1.5 to +4, charisma/aura +0.5 to +2.5).
  • BAD, CRINGE, EMBARRASSING, MEAN-SPIRITED, OR FLOP POSTS (e.g., mortifying confessions, awkward failed jokes, tone-deaf flexing, cringey pickup lines, getting caught lying, unfunny or embarrassing behavior): Penalize with NEGATIVE xpDelta (-25 to -85 points!), NEGATIVE followerDelta (-150 to -1400), and NEGATIVE presenceDeltas (aura -1.5 to -4, charisma -1 to -3, humor -1 to -3; drama +1 to +3 if messy). Have the cast and fans roast, cringe, or express secondhand embarrassment!
  • NEUTRAL / CASUAL POSTS: Modest positive xpDelta (+10 to +28 points) and small followerDelta (+40 to +350).
- summaryNote: 1 crisp Status AI-style verdict line explaining WHY they gained or lost points (e.g., "That joke had the whole timeline crying — massive point boost!" or "Secondhand embarrassment hit hard and cost you points and followers.").
- relationshipDeltas with delta (-8 to +8), short flavor note, and optional updated currentlyFeeling.
- Optional newTrend if dramatic or viral.
- ${formatContentRatingRule(req.body?.contentRating)}`,
      input: `USER POST:\n"${content}"\n\nReturn JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            likes: { type: 'number' },
            reposts: { type: 'number' },
            views: { type: 'number' },
            xpDelta: { type: 'number' },
            followerDelta: { type: 'number' },
            summaryNote: { type: 'string' },
            presenceDeltas: {
              type: 'object',
              properties: {
                humor: { type: 'number' },
                aura: { type: 'number' },
                drama: { type: 'number' },
                charisma: { type: 'number' },
              },
            },
            replies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  fanName: { type: 'string' },
                  fanHandle: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['characterId', 'content'],
              },
            },
            quotePost: {
              type: 'object',
              properties: {
                characterId: { type: 'string' },
                content: { type: 'string' },
              },
            },
            newTrend: {
              type: 'object',
              properties: {
                category: { type: 'string' },
                topic: { type: 'string' },
                summary: { type: 'string' },
              },
            },
            relationshipDeltas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  delta: { type: 'number' },
                  note: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                },
                required: ['characterId', 'delta'],
              },
            },
            newMemories: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  memory: { type: 'string' },
                },
                required: ['characterId', 'memory'],
              },
            },
          },
          required: ['likes', 'reposts', 'followerDelta', 'replies'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/feed/react]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 5. Generate fresh timeline posts
app.post('/api/feed/generate', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, persona, characters, recentPosts, currentTrends } = req.body ?? {};
    const castList = (Array.isArray(characters) ? characters.slice(0, 10) : []) as CharacterPayload[];
    const castBrief = castList.map(formatCharacterBrief).join('\n');
    const recentBrief = (Array.isArray(recentPosts) ? recentPosts.slice(0, 6) : [])
      .map((p: { authorHandle?: string; content?: string }) => `@${clampString(p.authorHandle, 40)}: ${clampString(p.content, 160)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You write lively, canon-accurate social media posts for "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}).
SETTING: ${clampString(worldSetting, 600)}
STORY: ${clampString(storySummary, 700)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})
TRENDS: ${(Array.isArray(currentTrends) ? currentTrends.map((t: { topic?: string }) => clampString(t.topic, 60)).join(', ') : '')}

CAST:
${castBrief}

${AMBIENT_ROSTER_BRIEF}

Create 4 fresh timeline posts mixing:
- 2 to 3 posts from main cast members (exact characterId, strictly canon voice and relationships!).
- 1 to 2 standalone posts from RECURRING COMMUNITY ACCOUNTS above (use characterId: "fan" or "press" with authorName and authorHandle — e.g. Fame Drop dropping an insider rumor, vocallinecrisis analyzing the era, or lightstick_collector complaining about ticket prices!).
Give EACH post 4 to 5 lively replies mixing:
- At least 2 DIFFERENT main cast members replying directly to the post AND @-replying to EACH OTHER (teasing, arguing, flirting, inside jokes, jealousy — strictly in canon voice!).
- 2 to 3 recurring fan/stan/insider accounts reacting to the post AND to the cast banter using @handles!
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `RECENT TIMELINE:\n${recentBrief || '(Fresh timeline)'}\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  authorName: { type: 'string' },
                  authorHandle: { type: 'string' },
                  tag: { type: 'string' },
                  content: { type: 'string' },
                  likes: { type: 'number' },
                  reposts: { type: 'number' },
                  replies: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        characterId: { type: 'string' },
                        fanName: { type: 'string' },
                        fanHandle: { type: 'string' },
                        content: { type: 'string' },
                      },
                      required: ['characterId', 'content'],
                    },
                  },
                },
                required: ['characterId', 'content', 'likes', 'reposts'],
              },
            },
            trend: {
              type: 'object',
              properties: {
                category: { type: 'string' },
                topic: { type: 'string' },
                summary: { type: 'string' },
              },
            },
          },
          required: ['posts'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/feed/generate]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 5b. Generate more lively replies on ANY existing post (fan/stan accounts + cast @-replying!)
app.post('/api/feed/thread-replies', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, day, persona, characters, post, existingReplies } = req.body ?? {};
    const postContent = clampString(post?.content, 500);
    if (!postContent) {
      res.status(400).json({ error: 'Post content is required.' });
      return;
    }

    const castList = (Array.isArray(characters) ? characters.slice(0, 10) : []) as CharacterPayload[];
    const castBrief = castList.map(formatCharacterBrief).join('\n');
    const prior = (Array.isArray(existingReplies) ? existingReplies.slice(-8) : [])
      .map((r: { authorHandle?: string; content?: string }) => `@${clampString(r.authorHandle, 40)}: ${clampString(r.content, 180)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You expand a comment thread in "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}) so it feels like a hilarious, bustling live fandom timeline.
SETTING: ${clampString(worldSetting, 500)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})

CAST:
${castBrief}

${AMBIENT_ROSTER_BRIEF}

Generate 4 BRAND-NEW replies (do not repeat earlier replies!). ALWAYS include:
- At least 2 DIFFERENT main cast members replying directly to the post author AND @-replying to EACH OTHER in their exact canon voices (bickering, roasting, teasing, backing each other up, referencing running jokes!).
- 2 recurring fan/stan/insider accounts jumping in with witty @handle comments reacting to the cast-to-cast chaos!
Keep every reply short, punchy, and authentically social-media coded.
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `ORIGINAL POST by ${clampString(post?.authorName, 60)} (@${clampString(post?.authorHandle, 40)}):\n"${postContent}"\n\nEXISTING REPLIES:\n${prior || '(none yet)'}\n\nReturn JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            replies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  fanName: { type: 'string' },
                  fanHandle: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['characterId', 'content'],
              },
            },
          },
          required: ['replies'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/feed/thread-replies]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 5c. Bot interaction wave — aesthetic fan/stan bots drop replies + likes/reposts across recent posts
app.post('/api/feed/bot-wave', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, day, persona, posts } = req.body ?? {};
    const postList = (Array.isArray(posts) ? posts.slice(0, 4) : []) as Array<{
      id?: string;
      authorName?: string;
      authorHandle?: string;
      content?: string;
      existingHandles?: string[];
    }>;

    if (postList.length === 0) {
      res.json({ interactions: [] });
      return;
    }

    const postsBrief = postList
      .map(
        (p, idx) =>
          `${idx + 1}. [postId="${clampString(p.id, 80)}"] @${clampString(p.authorHandle, 40)}: "${clampString(p.content, 240)}" (already replied: ${(Array.isArray(p.existingHandles) ? p.existingHandles.slice(-8).join(', ') : '') || 'none'})`
      )
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You simulate aesthetic background stan/mutual bots interacting with posts on "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}).
SETTING: ${clampString(worldSetting, 400)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})

${AMBIENT_ROSTER_BRIEF}

IMPORTANT:
- ONLY use the AESTHETIC STAN & INTERACTION BOTS or CLASSIC STAN ACCOUNTS above (do NOT impersonate main cast characters or press outlets).
- Pick DIFFERENT bots for each post (avoid repeating handles listed in "already replied").
- For EACH post listed, generate 1 to 2 super short, natural, funny, lowercase or aesthetic Twitter/Status-style replies reacting directly to the post (and occasionally @-mentioning the author or another bot!).
- Include realistic likeDelta (80 to 2400) and repostDelta (8 to 260) showing background engagement rolling in.
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `POSTS TO INTERACT WITH:\n${postsBrief}\n\nReturn JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            interactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  postId: { type: 'string' },
                  likeDelta: { type: 'number' },
                  repostDelta: { type: 'number' },
                  replies: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        fanName: { type: 'string' },
                        fanHandle: { type: 'string' },
                        content: { type: 'string' },
                      },
                      required: ['fanName', 'fanHandle', 'content'],
                    },
                  },
                },
                required: ['postId', 'replies'],
              },
            },
          },
          required: ['interactions'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/feed/bot-wave]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 6. DRAMA GENERATOR — GMZ-style gossip & plot-relevant drama posts!
app.post('/api/drama/generate', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, persona, characters, recentPosts, recentActivities, customTopic } = req.body ?? {};
    const castList = (Array.isArray(characters) ? characters.slice(0, 10) : []) as CharacterPayload[];
    const castBrief = castList.map(formatCharacterBrief).join('\n');
    const recentBrief = (Array.isArray(recentPosts) ? recentPosts.slice(0, 6) : [])
      .map((p: { authorHandle?: string; content?: string }) => `@${clampString(p.authorHandle, 40)}: ${clampString(p.content, 160)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You run the GMZ / gossip / plot-stirring Drama Desk for "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}).
SETTING: ${clampString(worldSetting, 600)}
STORY: ${clampString(storySummary, 700)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})
RECENT ACTIVITIES: ${clampString(recentActivities, 500) || 'None yet.'}

CAST:
${castBrief}

${AMBIENT_ROSTER_BRIEF}

Write 2 juicy, plot-relevant drama posts (such as a GMZ sighting report, Fame Drop insider headline, anonymous blind item, leaked snippet, shipping war, subtle subtweet from a rival, or fandom meltdown) directly referencing the cast, recent posts, or user activities${customTopic ? ` — specifically stirring up drama around: "${clampString(customTopic, 250)}"` : ''}.
Include 4-5 heated/funny replies per post featuring at least 2 canon cast members @-replying directly to EACH OTHER (arguing, denying rumors, jealous banter, damage control) mixed with the recurring community accounts above screaming about the drama! Plus 1 trending drama topic, plus 1 urgent DM from the character most rattled by the drama!
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `RECENT TIMELINE:\n${recentBrief || '(Fresh timeline)'}\n\nGenerate JSON drama drop.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  outletName: { type: 'string' },
                  outletHandle: { type: 'string' },
                  tag: { type: 'string' },
                  content: { type: 'string' },
                  likes: { type: 'number' },
                  reposts: { type: 'number' },
                  replies: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        characterId: { type: 'string' },
                        fanName: { type: 'string' },
                        fanHandle: { type: 'string' },
                        content: { type: 'string' },
                      },
                      required: ['characterId', 'content'],
                    },
                  },
                },
                required: ['characterId', 'content'],
              },
            },
            trend: {
              type: 'object',
              properties: {
                category: { type: 'string' },
                topic: { type: 'string' },
                summary: { type: 'string' },
              },
            },
            urgentDm: {
              type: 'object',
              properties: {
                characterId: { type: 'string' },
                content: { type: 'string' },
                mood: { type: 'string' },
              },
            },
            storyNote: { type: 'string' },
          },
          required: ['posts'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/drama/generate]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 7. RUN ACTIVITY (Status AI Create Activity flow!)
app.post('/api/activity/run', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, timeLabel, persona, participants, title, description } = req.body ?? {};
    const cleanTitle = clampString(title, 120);
    if (!cleanTitle || !Array.isArray(participants) || participants.length === 0) {
      res.status(400).json({ error: 'Activity title and at least one character are required.' });
      return;
    }

    const safeParticipants = participants.slice(0, 6) as CharacterPayload[];
    const participantBriefs = safeParticipants.map(formatCharacterBrief).join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You simulate in-world Activities for Castline (just like Status AI's Create Activity feature).
WORLD: ${clampString(worldName, 80)} (Day ${clampNumber(day, 1, 9999, 1)}, ${clampString(timeLabel, 30, 'Afternoon')})
SETTING: ${clampString(worldSetting, 600)}
STORY: ${clampString(storySummary, 700)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})

CHARACTERS IN THIS ACTIVITY:
${participantBriefs}

Play out what happens during the activity in 3-5 vivid, engaging sentences staying strictly true to canon personalities!
Also return:
- A GMZ / social media spotted-together post (with 2 replies) about people noticing them!
- One follow-up DM from a participating character reacting privately right after the activity.
- Realistic followerDelta, xpDelta (35-95), presenceDeltas (humor, aura, drama, charisma), relationshipDeltas with updated currentlyFeeling & short flavor note, and memories for each participating character.
- storyNote (1 sentence to add to world memory).
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `ACTIVITY TITLE: ${cleanTitle}\nDESCRIPTION: ${clampString(description, 600) || '(Improvise something memorable in character!)'}\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            outcome: { type: 'string' },
            summaryNote: { type: 'string' },
            followerDelta: { type: 'number' },
            xpDelta: { type: 'number' },
            presenceDeltas: {
              type: 'object',
              properties: {
                humor: { type: 'number' },
                aura: { type: 'number' },
                drama: { type: 'number' },
                charisma: { type: 'number' },
              },
            },
            relationshipDeltas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterId: { type: 'string' },
                  delta: { type: 'number' },
                  note: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                  memory: { type: 'string' },
                },
                required: ['characterId', 'delta'],
              },
            },
            spottedPost: {
              type: 'object',
              properties: {
                outletName: { type: 'string' },
                outletHandle: { type: 'string' },
                content: { type: 'string' },
                likes: { type: 'number' },
                reposts: { type: 'number' },
                replies: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      characterId: { type: 'string' },
                      fanName: { type: 'string' },
                      fanHandle: { type: 'string' },
                      content: { type: 'string' },
                    },
                    required: ['characterId', 'content'],
                  },
                },
              },
            },
            followUpDm: {
              type: 'object',
              properties: {
                characterId: { type: 'string' },
                content: { type: 'string' },
                mood: { type: 'string' },
              },
            },
            storyNote: { type: 'string' },
          },
          required: ['outcome', 'followerDelta', 'xpDelta'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/activity/run]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 8. FANDOM CHARACTER RECOMMENDER — pick fandoms, get canon-accurate characters!
app.post('/api/fandoms/characters', async (req, res) => {
  try {
    const ai = getAI();
    const { fandoms, existingNames, customSearch } = req.body ?? {};
    const fandomList = Array.isArray(fandoms) ? fandoms.slice(0, 10).map((f) => clampString(f, 60)).filter(Boolean) : [];
    const searchStr = clampString(customSearch, 100);
    if (fandomList.length === 0 && !searchStr) {
      res.status(400).json({ error: 'Select at least one fandom or enter a character/fandom name.' });
      return;
    }

    const skipNames = Array.isArray(existingNames) ? existingNames.slice(0, 30).join(', ') : '';

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are an encyclopedia of popular fandom characters for Status AI-style social roleplay.
Return 6 iconic, beloved, CANON-ACCURATE characters from the requested fandoms${skipNames ? ` (skip any already in the world: ${skipNames})` : ''}.
For each character:
- Use their real canon name, a realistic in-character @handle, their exact fandom label, role, authentic social-media bio, rich canon personality (including quirks, flaws, loyalties, and canon lore!), exact textingStyle (lowercase vs formal, slang, tone, sarcasm, *actions*), starting mood, a first-person currentlyFeeling line about meeting the user, and an authentic first DM they'd actually send!`,
      input: `FANDOMS: ${fandomList.join(', ') || searchStr}${searchStr ? `\nFOCUS SEARCH: ${searchStr}` : ''}\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            characters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  handle: { type: 'string' },
                  fandom: { type: 'string' },
                  role: { type: 'string' },
                  bio: { type: 'string' },
                  personality: { type: 'string' },
                  textingStyle: { type: 'string' },
                  relationshipLabel: { type: 'string' },
                  mood: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                  followers: { type: 'number' },
                  openingDm: { type: 'string' },
                },
                required: ['name', 'handle', 'fandom', 'role', 'bio', 'personality', 'textingStyle'],
              },
            },
          },
          required: ['characters'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/fandoms/characters]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

// 9. IMPORT A WORLD FROM STATUS AI (paste full logs / DMs / lore + upload screenshots -> instant Castline world!)
app.post('/api/world/import-status', async (req, res) => {
  try {
    const ai = getAI();
    const { rawText, images, mode, existingContext } = req.body ?? {};
    const text = clampString(rawText, 60000);
    const rawImages = Array.isArray(images) ? images.slice(0, 8) : [];
    const safeImages: Array<{ mimeType: string; data: string }> = [];

    for (const img of rawImages) {
      if (!img || typeof img !== 'object') continue;
      const mimeType = typeof img.mimeType === 'string' ? img.mimeType.toLowerCase() : '';
      const data = typeof img.data === 'string' ? img.data.replace(/^data:[^;]+;base64,/, '') : '';
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) continue;
      if (!data || data.length > 5_500_000) continue;
      if (!/^[A-Za-z0-9+/=]+$/.test(data)) continue;
      safeImages.push({ mimeType, data });
    }

    if (!text && safeImages.length === 0) {
      res.status(400).json({ error: 'Paste your Status AI world info, characters, or chats—or upload screenshots—to import.' });
      return;
    }

    const existingBlock =
      mode === 'merge' && typeof existingContext === 'string' && existingContext.trim()
        ? `\n\nEXISTING ACTIVE CASTLINE WORLD (match existing characters by exact name/handle when extracting new memories, posts, activities, or DMs):\n${clampString(existingContext, 8000)}`
        : '';

    const promptText = [
      text ? `PASTED STATUS AI WORLD / CHARACTERS / POSTS / DM LOGS:\n${text}` : 'NO TEXT PASTED — extract everything visible in the attached Status AI screenshots.',
      existingBlock,
      '\nExtract ALL world details, characters, relationship scores, memories, posts (with replies), activities, trends, and FULL past DM/group chat conversations accurately into JSON.',
    ].join('\n');

    const inputPayload =
      safeImages.length > 0
        ? [
            ...safeImages.map((img) => ({
              type: 'image' as const,
              mime_type: img.mimeType,
              data: img.data,
            })),
            { type: 'text' as const, text: promptText },
          ]
        : promptText;

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You transfer a user's COMPLETE existing Status AI world into Castline so they DO NOT have to start over.
Rules:
1. Extract EVERY character mentioned in the pasted text OR visible in the screenshots. Keep their exact names, @handles, fandoms, bios, roles, relationship labels, moods, and "Currently feeling" inner monologues!
2. Map relationship percentages (0-100%) to relationshipScore (-100 to 100) using score = Math.round(percent * 2 - 100). If a label suggests closeness without a percentage, pick a faithful score.
3. Preserve canonical personality traits and exact texting voice (capitalization, slang, emojis, tone, quirks) so characters behave IDENTICALLY to their Status AI / canon selves.
4. Extract ALL character memories & plot facts into each character's memories array (e.g., past hangouts, secrets, fights, ships, promises, inside jokes).
5. Preserve ALL past DM and group-chat conversations in threads[]. Copy every visible/pasted message word-for-word in chronological order! Use sender: "user" for messages sent by the user/persona (right-side bubbles in screenshots or labeled "Me"/"You"/persona name), and the character's exact name for incoming messages.
6. Preserve ALL past timeline posts, GMZ drama posts, rumors, and replies in posts[].
7. Preserve past activities/events in activities[] and compile an overall plot recap in storySummary.
8. If persona stats are visible (followers, Level, XP, Humor/Aura/Drama/Charisma, Main Goal, Day number), extract them accurately.
9. In merge mode, still include any character whose memories, feelings, relationship %, or DMs are updated or newly introduced.
10. Do NOT invent fake filler history if the user didn't provide it; leave arrays empty when none were provided, except you may fill in brief canon-accurate personality/textingStyle/bio for known fandom characters when missing.`,
      input: inputPayload,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            tagline: { type: 'string' },
            setting: { type: 'string' },
            storySummary: { type: 'string' },
            genre: { type: 'string' },
            day: { type: 'number' },
            fandoms: { type: 'array', items: { type: 'string' } },
            persona: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                handle: { type: 'string' },
                bio: { type: 'string' },
                followers: { type: 'number' },
                level: { type: 'number' },
                xp: { type: 'number' },
                mainGoal: { type: 'string' },
                reputationTitle: { type: 'string' },
                presence: {
                  type: 'object',
                  properties: {
                    humor: { type: 'number' },
                    aura: { type: 'number' },
                    drama: { type: 'number' },
                    charisma: { type: 'number' },
                  },
                },
              },
            },
            characters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  handle: { type: 'string' },
                  fandom: { type: 'string' },
                  role: { type: 'string' },
                  bio: { type: 'string' },
                  personality: { type: 'string' },
                  textingStyle: { type: 'string' },
                  relationshipScore: { type: 'number' },
                  relationshipLabel: { type: 'string' },
                  relationshipNote: { type: 'string' },
                  mood: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                  followers: { type: 'number' },
                  memories: { type: 'array', items: { type: 'string' } },
                },
                required: ['name', 'handle', 'role', 'bio', 'personality', 'textingStyle'],
              },
            },
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  authorName: { type: 'string' },
                  authorHandle: { type: 'string' },
                  content: { type: 'string' },
                  tag: { type: 'string' },
                  day: { type: 'number' },
                  likes: { type: 'number' },
                  reposts: { type: 'number' },
                  isDrama: { type: 'boolean' },
                  replies: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        authorName: { type: 'string' },
                        authorHandle: { type: 'string' },
                        content: { type: 'string' },
                      },
                      required: ['authorName', 'content'],
                    },
                  },
                },
                required: ['authorName', 'content'],
              },
            },
            threads: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  isGroup: { type: 'boolean' },
                  participantNames: { type: 'array', items: { type: 'string' } },
                  summary: { type: 'string' },
                  messages: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        sender: { type: 'string' },
                        content: { type: 'string' },
                        mood: { type: 'string' },
                      },
                      required: ['sender', 'content'],
                    },
                  },
                },
                required: ['participantNames', 'messages'],
              },
            },
            activities: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  outcome: { type: 'string' },
                  day: { type: 'number' },
                  timeLabel: { type: 'string' },
                  participantNames: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'outcome'],
              },
            },
            trends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  topic: { type: 'string' },
                  summary: { type: 'string' },
                },
                required: ['topic', 'summary'],
              },
            },
            openingDms: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterIndex: { type: 'number' },
                  content: { type: 'string' },
                },
                required: ['characterIndex', 'content'],
              },
            },
          },
          required: ['name', 'tagline', 'setting', 'characters'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/world/import-status]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 10. Trigger story event
app.post('/api/event/trigger', async (req, res) => {
  try {
    const ai = getAI();
    const { worldName, worldSetting, storySummary, day, persona, characters, eventTitle, eventPrompt } = req.body ?? {};
    const castList = (Array.isArray(characters) ? characters.slice(0, 10) : []) as CharacterPayload[];
    const castBrief = castList.map(formatCharacterBrief).join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `You are the drama director for "${clampString(worldName, 80)}" (Day ${clampNumber(day, 1, 9999, 1)}).
SETTING: ${clampString(worldSetting, 600)}
USER: ${clampString(persona?.name, 60)} (@${clampString(persona?.handle, 40)})
STORY: ${clampString(storySummary, 700)}

CAST:
${castBrief}

A breaking story event just occurred! Generate a GMZ/breaking post with 2-3 replies, an urgent first DM from the most impacted canon character, a trend, followerDelta, and 1-sentence storyNote.
${formatContentRatingRule(req.body?.contentRating)}`,
      input: `EVENT: ${clampString(eventTitle, 100)}\nDETAILS: ${clampString(eventPrompt, 500)}\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            post: {
              type: 'object',
              properties: {
                characterId: { type: 'string' },
                pressName: { type: 'string' },
                pressHandle: { type: 'string' },
                content: { type: 'string' },
                likes: { type: 'number' },
                reposts: { type: 'number' },
                replies: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      characterId: { type: 'string' },
                      fanName: { type: 'string' },
                      fanHandle: { type: 'string' },
                      content: { type: 'string' },
                    },
                    required: ['characterId', 'content'],
                  },
                },
              },
              required: ['characterId', 'content'],
            },
            urgentDm: {
              type: 'object',
              properties: {
                characterId: { type: 'string' },
                content: { type: 'string' },
                mood: { type: 'string' },
              },
              required: ['characterId', 'content'],
            },
            trend: {
              type: 'object',
              properties: {
                category: { type: 'string' },
                topic: { type: 'string' },
                summary: { type: 'string' },
              },
            },
            followerDelta: { type: 'number' },
            storyNote: { type: 'string' },
          },
          required: ['post', 'urgentDm', 'followerDelta'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/event/trigger]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 11. Generate brand-new custom world
app.post('/api/world/generate', async (req, res) => {
  try {
    const ai = getAI();
    const { prompt, personaName, personaHandle, fandoms } = req.body ?? {};
    const cleanPrompt = clampString(prompt, 600);
    if (!cleanPrompt) {
      res.status(400).json({ error: 'Please describe the world or fandom you want to create.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: `Create a rich Status AI-style social roleplay world. Include 4 iconic canon-true characters (if fandoms are mentioned, use real beloved canon characters from them!) with authentic texting styles, bios, relationship dynamics, currentlyFeeling thoughts, 3 initial posts (one GMZ gossip post!), 3 trends, 3 triggerable story events, and an opening DM.`,
      input: `PREMISE: ${cleanPrompt}\nSELECTED FANDOMS: ${Array.isArray(fandoms) ? fandoms.join(', ') : ''}\nUSER: ${clampString(personaName, 60, 'You')} (@${clampString(personaHandle, 40, 'you')})\n\nGenerate JSON.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            tagline: { type: 'string' },
            setting: { type: 'string' },
            genre: { type: 'string' },
            reputationTitle: { type: 'string' },
            mainGoal: { type: 'string' },
            personaBio: { type: 'string' },
            characters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  handle: { type: 'string' },
                  fandom: { type: 'string' },
                  role: { type: 'string' },
                  bio: { type: 'string' },
                  personality: { type: 'string' },
                  textingStyle: { type: 'string' },
                  relationshipScore: { type: 'number' },
                  relationshipLabel: { type: 'string' },
                  mood: { type: 'string' },
                  currentlyFeeling: { type: 'string' },
                  followers: { type: 'number' },
                },
                required: ['name', 'handle', 'role', 'bio', 'personality', 'textingStyle', 'relationshipScore', 'relationshipLabel'],
              },
            },
            posts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  characterIndex: { type: 'number' },
                  content: { type: 'string' },
                  tag: { type: 'string' },
                  likes: { type: 'number' },
                  reposts: { type: 'number' },
                },
                required: ['characterIndex', 'content'],
              },
            },
            trends: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  topic: { type: 'string' },
                  summary: { type: 'string' },
                },
                required: ['category', 'topic', 'summary'],
              },
            },
            events: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: { type: 'string' },
                  description: { type: 'string' },
                  prompt: { type: 'string' },
                },
                required: ['title', 'category', 'description', 'prompt'],
              },
            },
            openingDm: {
              type: 'object',
              properties: {
                characterIndex: { type: 'number' },
                content: { type: 'string' },
              },
              required: ['characterIndex', 'content'],
            },
          },
          required: ['name', 'tagline', 'setting', 'genre', 'characters', 'posts', 'trends', 'events'],
        },
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    res.json(parsed);
  } catch (err) {
    console.error('[/api/world/generate]', err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Castline server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
