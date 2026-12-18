export interface AmbientAccount {
  id: string;
  name: string;
  handle: string;
  initials: string;
  accent: string;
  avatarUrl: string;
  verified: boolean;
  kind: 'fan' | 'press' | 'stan' | 'commentator';
  vibe: string;
}

// High-resolution 35mm editorial bot profile photos generated for the feed
const BOT_PHOTOS = {
  sunsetClouds: '/src/assets/images/bot_pfp_sunset_clouds_1797626725474.jpg',
  cityRain: '/src/assets/images/bot_pfp_city_rain_1797626724688.jpg',
  vinylHeadphones: '/src/assets/images/bot_pfp_vinyl_headphones_1797626725682.jpg',
  matchaRings: '/src/assets/images/bot_pfp_matcha_rings_1797626727208.jpg',
  whiteCat: '/src/assets/images/bot_pfp_white_cat_1797626726706.jpg',
  silverDigicam: '/src/assets/images/bot_pfp_silver_digicam_1797626727439.jpg',
};

// Minimalist editorial SVG data-URI avatars for cohesive aesthetic bot PFPs
function svgPfp(bg1: string, bg2: string, artwork: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/>${artwork}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const ART_PFP = {
  famedrop: svgPfp(
    '#0e3a4d',
    '#0891b2',
    `<rect x="18" y="24" width="84" height="72" rx="14" fill="none" stroke="#e0f2fe" stroke-opacity="0.35" stroke-width="2"/><text x="60" y="57" text-anchor="middle" fill="#f0f9ff" font-family="system-ui,sans-serif" font-weight="800" font-size="18" letter-spacing="1.5">FAME</text><text x="60" y="77" text-anchor="middle" fill="#bae6fd" font-family="system-ui,sans-serif" font-weight="700" font-size="17" letter-spacing="1.8">DROP</text>`
  ),
  gmz: svgPfp(
    '#991b1b',
    '#dc2626',
    `<rect x="14" y="34" width="92" height="52" rx="8" fill="#fef2f2" fill-opacity="0.14" stroke="#fecaca" stroke-opacity="0.45" stroke-width="2"/><text x="60" y="68" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="900" font-size="29" letter-spacing="2">GMZ</text>`
  ),
  chartwatch: svgPfp(
    '#1e1b4b',
    '#4338ca',
    `<path d="M22 80 L42 62 L58 70 L78 40 L98 48" fill="none" stroke="#c7d2fe" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="78" cy="40" r="6" fill="#eef2ff"/><line x1="22" y1="90" x2="98" y2="90" stroke="#a5b4fc" stroke-opacity="0.45" stroke-width="2"/>`
  ),
  vocallinecrisis: svgPfp(
    '#1e293b',
    '#3b5998',
    `<path d="M22 60 Q32 34 42 60 T62 60 T82 60 T100 60" fill="none" stroke="#dbeafe" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="60" r="40" fill="none" stroke="#bfdbfe" stroke-opacity="0.25" stroke-width="2"/>`
  ),
  lightstick: svgPfp(
    '#2e1065',
    '#6d28d9',
    `<circle cx="60" cy="42" r="18" fill="#f5f3ff" fill-opacity="0.9"/><circle cx="60" cy="42" r="28" fill="#ddd6fe" fill-opacity="0.18"/><rect x="55" y="58" width="10" height="36" rx="5" fill="#e9d5ff"/>`
  ),
  softie_hours: svgPfp(
    '#d6cfc7',
    '#8c8279',
    `<path d="M40 72 C40 50 80 50 80 72 Z" fill="#f5f2ed" fill-opacity="0.82"/><circle cx="60" cy="40" r="14" fill="#f5f2ed" fill-opacity="0.72"/><circle cx="48" cy="30" r="5" fill="#f5f2ed" fill-opacity="0.65"/><circle cx="72" cy="30" r="5" fill="#f5f2ed" fill-opacity="0.65"/>`
  ),
  lua_visuals: svgPfp(
    '#3f242c',
    '#a35c6e',
    `<path d="M68 28 A28 28 0 1 0 92 72 A22 22 0 1 1 68 28 Z" fill="#fdeef2" fill-opacity="0.92"/><circle cx="80" cy="36" r="2.5" fill="#fdeef2"/><circle cx="88" cy="48" r="1.8" fill="#fdeef2"/>`
  ),
  vocal_void: svgPfp(
    '#14161a',
    '#363b47',
    `<circle cx="60" cy="60" r="34" fill="none" stroke="#cbd5e1" stroke-opacity="0.55" stroke-width="2"/><circle cx="60" cy="60" r="20" fill="none" stroke="#cbd5e1" stroke-opacity="0.35" stroke-width="1.5"/><circle cx="60" cy="60" r="6" fill="#e2e8f0"/>`
  ),
  neon_nectar: svgPfp(
    '#78350f',
    '#d97706',
    `<circle cx="60" cy="60" r="28" fill="#fef3c7" fill-opacity="0.22"/><path d="M60 28 C68 48 80 52 92 60 C72 68 68 80 60 92 C52 72 40 68 28 60 C48 52 52 40 60 28 Z" fill="#fde68a" fill-opacity="0.9"/>`
  ),
  main_era_archive: svgPfp(
    '#1f3a32',
    '#4d7c6f',
    `<rect x="26" y="28" width="68" height="64" rx="4" fill="#ecfdf5" fill-opacity="0.16" stroke="#d1fae5" stroke-opacity="0.7" stroke-width="2"/><rect x="34" y="36" width="52" height="36" rx="2" fill="#a7f3d0" fill-opacity="0.35"/><line x1="36" y1="81" x2="68" y2="81" stroke="#d1fae5" stroke-width="2.5" stroke-linecap="round"/>`
  ),
  tea_and_pixels: svgPfp(
    '#502337',
    '#b85d7e',
    `<rect x="34" y="46" width="44" height="34" rx="10" fill="#fce7f3" fill-opacity="0.88"/><path d="M78 52 C92 52 92 70 78 70" fill="none" stroke="#fce7f3" stroke-width="4.5" stroke-linecap="round"/><path d="M46 37 Q44 30 48 25 M58 37 Q56 29 60 24" fill="none" stroke="#fbcfe8" stroke-width="2.5" stroke-linecap="round"/>`
  ),
  afterhours_feed: svgPfp(
    '#132b31',
    '#2a5f6b',
    `<rect x="24" y="38" width="72" height="44" rx="8" fill="#0d1e22" fill-opacity="0.55" stroke="#99f6e4" stroke-opacity="0.5" stroke-width="2"/><text x="60" y="67" text-anchor="middle" fill="#ccfbf1" font-family="ui-monospace,monospace" font-weight="600" font-size="19" letter-spacing="1.5">03:14</text>`
  ),
  mothlight_zip: svgPfp(
    '#2c2738',
    '#675e7d',
    `<path d="M60 60 C42 36 22 44 28 62 C34 76 50 70 60 60 Z M60 60 C78 36 98 44 92 62 C86 76 70 70 60 60 Z" fill="#ede9fe" fill-opacity="0.78"/><line x1="60" y1="42" x2="60" y2="80" stroke="#ddd6fe" stroke-width="3" stroke-linecap="round"/>`
  ),
  angelicstatic: svgPfp(
    '#cbd5e1',
    '#64748b',
    `<ellipse cx="60" cy="40" rx="26" ry="7" fill="none" stroke="#f8fafc" stroke-width="3.5"/><path d="M60 54 L63 63 L72 66 L63 69 L60 78 L57 69 L48 66 L57 63 Z" fill="#f8fafc"/>`
  ),
  cherryontrack: svgPfp(
    '#4c1d24',
    '#9f3a47',
    `<path d="M62 28 Q54 50 44 68 M62 28 Q70 48 76 68" fill="none" stroke="#fda4af" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="74" r="12" fill="#fb7185"/><circle cx="76" cy="74" r="12" fill="#f43f5e"/><circle cx="40" cy="70" r="3" fill="#ffe4e6" fill-opacity="0.75"/><circle cx="72" cy="70" r="3" fill="#ffe4e6" fill-opacity="0.75"/>`
  ),
  cloud9fancam: svgPfp(
    '#475c7a',
    '#9ab3d1',
    `<path d="M28 74 H88 A14 14 0 0 0 86 46 A20 20 0 0 0 48 42 A15 15 0 0 0 28 74 Z" fill="#f1f5f9" fill-opacity="0.88"/><circle cx="84" cy="34" r="6" fill="#fef3c7" fill-opacity="0.8"/>`
  ),
  polaroid_sigh: svgPfp(
    '#5e4f46',
    '#9e8b7d',
    `<g transform="rotate(-7 60 60)"><rect x="30" y="24" width="60" height="72" rx="3" fill="#faf6f1"/><rect x="36" y="30" width="48" height="44" fill="#c7b5a6"/><circle cx="52" cy="48" r="7" fill="#f5ede4" fill-opacity="0.85"/><path d="M36 74 L56 54 L84 74 Z" fill="#8b7667" fill-opacity="0.6"/></g>`
  ),
  strawberries_mp3: svgPfp(
    '#663344',
    '#c97c8c',
    `<rect x="26" y="38" width="68" height="46" rx="7" fill="#fdf2f8" fill-opacity="0.18" stroke="#fce7f3" stroke-opacity="0.75" stroke-width="2.5"/><circle cx="46" cy="60" r="10" fill="none" stroke="#fce7f3" stroke-width="3"/><circle cx="74" cy="60" r="10" fill="none" stroke="#fce7f3" stroke-width="3"/><line x1="56" y1="60" x2="64" y2="60" stroke="#fce7f3" stroke-width="2.5"/>`
  ),
  kisserofclouds: svgPfp(
    '#7c6c84',
    '#c8b6cf',
    `<path d="M60 32 C60 44 68 50 80 50 C68 50 60 56 60 68 C60 56 52 50 40 50 C52 50 60 44 60 32 Z" fill="#fff7fb" fill-opacity="0.92"/><circle cx="38" cy="78" r="3" fill="#fff7fb" fill-opacity="0.7"/><circle cx="84" cy="72" r="2.5" fill="#fff7fb" fill-opacity="0.7"/><path d="M26 90 Q60 68 94 90" fill="none" stroke="#f5ebf8" stroke-opacity="0.5" stroke-width="2.5"/>`
  ),
  linenandstatic: svgPfp(
    '#dfd8ce',
    '#b8ae9f',
    `<circle cx="60" cy="60" r="26" fill="none" stroke="#4a433b" stroke-opacity="0.55" stroke-width="1.8"/><line x1="28" y1="60" x2="92" y2="60" stroke="#4a433b" stroke-opacity="0.4" stroke-width="1.5"/><line x1="60" y1="28" x2="60" y2="92" stroke="#4a433b" stroke-opacity="0.4" stroke-width="1.5"/><circle cx="60" cy="60" r="5" fill="#4a433b" fill-opacity="0.7"/>`
  ),
};

export const AMBIENT_ACCOUNTS: AmbientAccount[] = [
  // Verified insider / press bots
  {
    id: 'press_famedrop',
    name: 'Fame Drop',
    handle: 'famedrop',
    initials: 'FD',
    accent: 'bg-cyan-600',
    avatarUrl: ART_PFP.famedrop,
    verified: true,
    kind: 'press',
    vibe: 'Verified pop-culture & industry insider breaking exclusive rumors, contract news, and sighting headlines.',
  },
  {
    id: 'press_gmz',
    name: 'GMZ',
    handle: 'gmz',
    initials: 'GMZ',
    accent: 'bg-red-600',
    avatarUrl: ART_PFP.gmz,
    verified: true,
    kind: 'press',
    vibe: 'Chaotic tabloid & gossip outlet posting spotted-together scoops and dramatic leaks.',
  },
  {
    id: 'press_chartwatch',
    name: 'Chart Watch',
    handle: 'chartwatch',
    initials: 'CW',
    accent: 'bg-indigo-600',
    avatarUrl: ART_PFP.chartwatch,
    verified: true,
    kind: 'press',
    vibe: 'Tracks viral trends, follower spikes, streams, tickets, and fandom milestones.',
  },

  // Aesthetic film-photo fan/stan interaction bots
  {
    id: 'fan_velvet_hour',
    name: 'velvet hour',
    handle: 'velvet_hour',
    initials: 'VH',
    accent: 'bg-rose-700',
    avatarUrl: BOT_PHOTOS.sunsetClouds,
    verified: false,
    kind: 'stan',
    vibe: 'Dreamy twilight stan typing soft lowercase reactions, hyping moments that feel cinematic ("this feels like a car ride at 1am").',
  },
  {
    id: 'fan_rainonmywindow',
    name: 'rainonmywindow',
    handle: 'rainonmywindow',
    initials: 'RW',
    accent: 'bg-slate-700',
    avatarUrl: BOT_PHOTOS.cityRain,
    verified: false,
    kind: 'commentator',
    vibe: 'Moody late-night observer dropping wry poetic one-liners and quiet side-eye under dramatic posts.',
  },
  {
    id: 'fan_b_side_vinyl',
    name: 'b_side.vinyl',
    handle: 'b_side_vinyl',
    initials: 'BV',
    accent: 'bg-zinc-800',
    avatarUrl: BOT_PHOTOS.vinylHeadphones,
    verified: false,
    kind: 'stan',
    vibe: 'Music-nerd stan obsessed with bridges, mixing details, headphones, and unreleased demo snippets.',
  },
  {
    id: 'fan_matcha_at_2am',
    name: 'matcha_at_2am',
    handle: 'matcha_at_2am',
    initials: 'M2',
    accent: 'bg-emerald-800',
    avatarUrl: BOT_PHOTOS.matchaRings,
    verified: false,
    kind: 'fan',
    vibe: 'Cafe-core mutual giving playful ratings, complimenting outfits, and lightly teasing messy cast members.',
  },
  {
    id: 'fan_mochi_on_mute',
    name: 'mochi.on.mute',
    handle: 'mochi_on_mute',
    initials: 'MM',
    accent: 'bg-stone-600',
    avatarUrl: BOT_PHOTOS.whiteCat,
    verified: false,
    kind: 'fan',
    vibe: 'Cozy sleepy lurker who pops in with soft funny replies ("curling up to read these comments").',
  },
  {
    id: 'fan_silverdigicam',
    name: 'silverdigicam',
    handle: 'silverdigicam',
    initials: 'SD',
    accent: 'bg-neutral-600',
    avatarUrl: BOT_PHOTOS.silverDigicam,
    verified: false,
    kind: 'stan',
    vibe: 'Y2K flash-photo archivist obsessed with visual eras, lighting, candids, and aesthetic receipts.',
  },

  // Aesthetic editorial SVG-avatar fan/stan interaction bots
  {
    id: 'fan_mothlight_zip',
    name: 'mothlight.zip',
    handle: 'mothlight_zip',
    initials: 'MZ',
    accent: 'bg-violet-800',
    avatarUrl: ART_PFP.mothlight_zip,
    verified: false,
    kind: 'stan',
    vibe: 'Overthinks every cryptic line and caption like it is an album tracklist clue; quiet lowercase wit.',
  },
  {
    id: 'fan_angelicstatic',
    name: 'angelicstatic',
    handle: 'angelicstatic',
    initials: 'AS',
    accent: 'bg-slate-600',
    avatarUrl: ART_PFP.angelicstatic,
    verified: false,
    kind: 'commentator',
    vibe: 'Chronically online hype & panic bot ("oh we are SO back", "delete this before PR wakes up").',
  },
  {
    id: 'fan_cherryontrack',
    name: 'cherryontrack',
    handle: 'cherryontrack',
    initials: 'CT',
    accent: 'bg-rose-800',
    avatarUrl: ART_PFP.cherryontrack,
    verified: false,
    kind: 'fan',
    vibe: 'Playful coquette mutual who swoons over banter, flirty replies, and tiny backstage moments.',
  },
  {
    id: 'fan_cloud9fancam',
    name: 'cloud9fancam',
    handle: 'cloud9fancam',
    initials: 'C9',
    accent: 'bg-sky-700',
    avatarUrl: ART_PFP.cloud9fancam,
    verified: false,
    kind: 'stan',
    vibe: 'Lives for 4K edits, slow-mo clips, and pretending every post is a teaser trailer.',
  },
  {
    id: 'fan_polaroid_sigh',
    name: 'polaroid.sigh',
    handle: 'polaroid_sigh',
    initials: 'PS',
    accent: 'bg-amber-800',
    avatarUrl: ART_PFP.polaroid_sigh,
    verified: false,
    kind: 'fan',
    vibe: 'Nostalgic soft-launch spotter cheering on friendships, chemistry, and throwbacks.',
  },
  {
    id: 'fan_strawberries_mp3',
    name: 'strawberries.mp3',
    handle: 'strawberries_mp3',
    initials: 'SM',
    accent: 'bg-pink-800',
    avatarUrl: ART_PFP.strawberries_mp3,
    verified: false,
    kind: 'stan',
    vibe: 'Sweet chaotic reply bot rooting for the user and teasing rivals who act unbothered.',
  },
  {
    id: 'fan_kisserofclouds',
    name: 'kisserofclouds',
    handle: 'kisserofclouds',
    initials: 'KC',
    accent: 'bg-purple-700',
    avatarUrl: ART_PFP.kisserofclouds,
    verified: false,
    kind: 'fan',
    vibe: 'Gentle romanticist typing aesthetic lowercase fragments under soft posts and shipping moments.',
  },
  {
    id: 'fan_linenandstatic',
    name: 'linenandstatic',
    handle: 'linenandstatic',
    initials: 'LS',
    accent: 'bg-stone-500',
    avatarUrl: ART_PFP.linenandstatic,
    verified: false,
    kind: 'commentator',
    vibe: 'Dry minimalist critic making deadpan observations about staging, vibes, and PR timing.',
  },

  // Classic recurring stan accounts
  {
    id: 'fan_vocallinecrisis',
    name: 'vocallinecrisis',
    handle: 'vocallinecrisis',
    initials: 'VC',
    accent: 'bg-blue-700',
    avatarUrl: ART_PFP.vocallinecrisis,
    verified: false,
    kind: 'stan',
    vibe: 'Obsessed with concept shifts, budget theories, vocal bridges, and dramatic era lore; types lowercase.',
  },
  {
    id: 'fan_lightstick',
    name: 'lightstick_collector',
    handle: 'lightstick_collector',
    initials: 'LC',
    accent: 'bg-purple-700',
    avatarUrl: ART_PFP.lightstick,
    verified: false,
    kind: 'fan',
    vibe: 'Constantly complains about ticket prices, stays home streaming 4K fancams in bed, uses occasional ALL CAPS.',
  },
  {
    id: 'fan_softie_hours',
    name: 'softie_hours',
    handle: 'softie_hours',
    initials: 'SH',
    accent: 'bg-zinc-600',
    avatarUrl: ART_PFP.softie_hours,
    verified: false,
    kind: 'fan',
    vibe: 'Dry sarcastic humor, roasts staff decisions and chaotic cast posts in short lowercase one-liners.',
  },
  {
    id: 'fan_lua_visuals',
    name: 'lua_visuals',
    handle: 'lua_visuals',
    initials: 'LV',
    accent: 'bg-rose-600',
    avatarUrl: ART_PFP.lua_visuals,
    verified: false,
    kind: 'stan',
    vibe: 'Notice-everything editor & visual stan; drops witty @handle clapbacks like "imagine being the...".',
  },
  {
    id: 'fan_vocal_void',
    name: 'vocal_void',
    handle: 'vocal_void',
    initials: 'VV',
    accent: 'bg-slate-700',
    avatarUrl: ART_PFP.vocal_void,
    verified: false,
    kind: 'fan',
    vibe: 'Deadpan 4-word reaction account ("not the purple LEDs", "here we go again").',
  },
  {
    id: 'fan_neon_nectar',
    name: 'neon_nectar',
    handle: 'neon_nectar',
    initials: 'NN',
    accent: 'bg-amber-600',
    avatarUrl: ART_PFP.neon_nectar,
    verified: false,
    kind: 'stan',
    vibe: 'Lives for running jokes, shipping chaos, and calling out cast members when they repeat themselves.',
  },
  {
    id: 'fan_maincharacterera',
    name: 'main_era_archive',
    handle: 'main_era_archive',
    initials: 'MA',
    accent: 'bg-emerald-700',
    avatarUrl: ART_PFP.main_era_archive,
    verified: false,
    kind: 'fan',
    vibe: 'Archives receipts, screenshots, and late-night timeline sightings; hyping the user and favorite ships.',
  },
  {
    id: 'fan_tea_and_pixels',
    name: 'tea_and_pixels',
    handle: 'tea_and_pixels',
    initials: 'TP',
    accent: 'bg-pink-700',
    avatarUrl: ART_PFP.tea_and_pixels,
    verified: false,
    kind: 'commentator',
    vibe: 'Playful hype account and chaotic reply-guy who quotes iconic moments ("actually iconic").',
  },
  {
    id: 'fan_late_night_stan',
    name: 'afterhours_feed',
    handle: 'afterhours_feed',
    initials: 'AF',
    accent: 'bg-teal-700',
    avatarUrl: ART_PFP.afterhours_feed,
    verified: false,
    kind: 'fan',
    vibe: 'Always awake at 3am reacting to suspicious posts, subtweets, and studio updates.',
  },
];

function normalizeKey(value: string): string {
  return value.replace(/^@/, '').toLowerCase().trim().replace(/[.]/g, '_');
}

const AMBIENT_BY_HANDLE = new Map<string, AmbientAccount>();
AMBIENT_ACCOUNTS.forEach((acc) => {
  AMBIENT_BY_HANDLE.set(acc.handle.toLowerCase(), acc);
  AMBIENT_BY_HANDLE.set(acc.name.toLowerCase(), acc);
  AMBIENT_BY_HANDLE.set(normalizeKey(acc.handle), acc);
  AMBIENT_BY_HANDLE.set(normalizeKey(acc.name), acc);
});

export const INTERACTION_BOTS: AmbientAccount[] = AMBIENT_ACCOUNTS.filter(
  (acc) => acc.kind !== 'press'
);

export function findAmbientAccount(name?: string, handle?: string): AmbientAccount | undefined {
  const rawH = (handle || '').replace(/^@/, '').toLowerCase().trim();
  const rawN = (name || '').toLowerCase().trim();
  return (
    (rawH && (AMBIENT_BY_HANDLE.get(rawH) || AMBIENT_BY_HANDLE.get(normalizeKey(rawH)))) ||
    (rawN && (AMBIENT_BY_HANDLE.get(rawN) || AMBIENT_BY_HANDLE.get(normalizeKey(rawN)))) ||
    undefined
  );
}
