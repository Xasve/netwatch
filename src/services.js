/** @typedef {import('./core/types.js').Service} Service */

// To add a service, append an entry below and run `npm test`: the registry test checks it.
// - kind 'statuspage': `api` is the service's Statuspage `/api/v2/status.json` URL.
// - kind 'probe': there is no Statuspage API, so NetWatch only checks that `probeUrl`
//   answers. Such a service shows "Reachable" at best, never "Operational".
// - `link` is where the card sends people. When it is the service's homepage rather
//   than a status page, set `linkLabel: 'link.officialSite'` (a message key in
//   src/i18n/messages.js; the default is 'link.statusPage').

/** @type {Service[]} */
export const GAMES = [
  {
    id: 'epic-games-fortnite',
    name: 'Epic Games / Fortnite',
    category: 'Gaming',
    kind: 'statuspage',
    api: 'https://status.epicgames.com/api/v2/status.json',
    link: 'https://status.epicgames.com',
  },
  {
    id: 'riot-games-lol-valorant',
    name: 'Riot Games / LoL / Valorant',
    category: 'Gaming',
    kind: 'probe',
    probeUrl: 'https://status.riotgames.com',
    link: 'https://status.riotgames.com',
  },
  {
    id: 'playstation-network',
    name: 'PlayStation Network',
    category: 'Gaming',
    kind: 'probe',
    probeUrl: 'https://status.playstation.com',
    link: 'https://status.playstation.com',
  },
  {
    id: 'xbox-live',
    name: 'Xbox Live',
    category: 'Gaming',
    kind: 'probe',
    probeUrl: 'https://xnotify.xboxlive.com/servicestatusv6/home',
    link: 'https://support.xbox.com/en-US/xbox-live-status',
  },
  {
    id: 'steam',
    name: 'Steam',
    category: 'Gaming',
    kind: 'probe',
    probeUrl: 'https://steamcommunity.com',
    link: 'https://steamstatus.org',
  },
  {
    id: 'blizzard-battle-net',
    name: 'Blizzard / Battle.net',
    category: 'Gaming',
    kind: 'probe',
    probeUrl: 'https://us.battle.net',
    link: 'https://us.battle.net/support/en/article/76459',
  },
];

/** @type {Service[]} */
export const WEB_SERVICES = [
  // Google
  {
    id: 'google-search',
    name: 'Google Search',
    category: 'Google',
    kind: 'probe',
    probeUrl: 'https://www.google.com',
    link: 'https://www.google.com/appsstatus',
  },
  {
    id: 'google-maps',
    name: 'Google Maps',
    category: 'Google',
    kind: 'probe',
    probeUrl: 'https://maps.googleapis.com',
    link: 'https://www.google.com/appsstatus',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    category: 'Google',
    kind: 'probe',
    probeUrl: 'https://mail.google.com',
    link: 'https://www.google.com/appsstatus',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: 'Google',
    kind: 'probe',
    probeUrl: 'https://www.youtube.com',
    link: 'https://www.youtube.com',
    linkLabel: 'link.officialSite',
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    category: 'Google',
    kind: 'probe',
    probeUrl: 'https://drive.google.com',
    link: 'https://www.google.com/appsstatus',
  },
  // Meta
  {
    id: 'facebook',
    name: 'Facebook',
    category: 'Meta',
    kind: 'probe',
    probeUrl: 'https://www.facebook.com',
    link: 'https://www.facebook.com',
    linkLabel: 'link.officialSite',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    category: 'Meta',
    kind: 'probe',
    probeUrl: 'https://www.instagram.com',
    link: 'https://www.instagram.com',
    linkLabel: 'link.officialSite',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'Meta',
    kind: 'probe',
    probeUrl: 'https://web.whatsapp.com',
    link: 'https://web.whatsapp.com',
    linkLabel: 'link.officialSite',
  },
  // Microsoft
  {
    id: 'microsoft-365',
    name: 'Microsoft 365',
    category: 'Microsoft',
    kind: 'probe',
    probeUrl: 'https://www.office.com',
    link: 'https://status.cloud.microsoft',
  },
  {
    id: 'outlook',
    name: 'Outlook',
    category: 'Microsoft',
    kind: 'probe',
    probeUrl: 'https://outlook.live.com',
    link: 'https://status.cloud.microsoft',
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Microsoft',
    kind: 'statuspage',
    api: 'https://www.githubstatus.com/api/v2/status.json',
    link: 'https://www.githubstatus.com',
  },
  // AI
  {
    id: 'claude-anthropic',
    name: 'Claude (Anthropic)',
    category: 'AI',
    kind: 'statuspage',
    api: 'https://status.claude.com/api/v2/status.json',
    link: 'https://status.claude.com',
  },
  {
    id: 'chatgpt-openai',
    name: 'ChatGPT (OpenAI)',
    category: 'AI',
    kind: 'statuspage',
    api: 'https://status.openai.com/api/v2/status.json',
    link: 'https://status.openai.com',
  },
  {
    id: 'gemini-google',
    name: 'Gemini (Google)',
    category: 'AI',
    kind: 'probe',
    probeUrl: 'https://gemini.google.com',
    link: 'https://www.google.com/appsstatus/dashboard/',
  },
  // Entertainment
  {
    id: 'netflix',
    name: 'Netflix',
    category: 'Entertainment',
    kind: 'probe',
    probeUrl: 'https://www.netflix.com',
    link: 'https://help.netflix.com/en/is-netflix-down',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    category: 'Entertainment',
    kind: 'probe',
    probeUrl: 'https://open.spotify.com',
    link: 'https://status.spotify.com',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    category: 'Entertainment',
    kind: 'probe',
    probeUrl: 'https://www.tiktok.com',
    link: 'https://www.tiktok.com',
    linkLabel: 'link.officialSite',
  },
  // Communication
  {
    id: 'telegram',
    name: 'Telegram',
    category: 'Communication',
    kind: 'probe',
    probeUrl: 'https://web.telegram.org',
    link: 'https://web.telegram.org',
    linkLabel: 'link.officialSite',
  },
  {
    id: 'discord',
    name: 'Discord',
    category: 'Communication',
    kind: 'statuspage',
    api: 'https://discordstatus.com/api/v2/status.json',
    link: 'https://discordstatus.com',
  },
  {
    id: 'x-twitter',
    name: 'X (Twitter)',
    category: 'Communication',
    kind: 'probe',
    // x.com sends `Cross-Origin-Resource-Policy: same-origin`, which blocks the no-cors probe; api.x.com does not.
    probeUrl: 'https://api.x.com/',
    link: 'https://help.x.com/en/using-x/x-is-down',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    category: 'Communication',
    kind: 'statuspage',
    api: 'https://www.redditstatus.com/api/v2/status.json',
    link: 'https://www.redditstatus.com',
  },
  // Cloud
  {
    id: 'aws',
    name: 'AWS',
    category: 'Cloud',
    kind: 'probe',
    probeUrl: 'https://aws.amazon.com',
    link: 'https://health.aws.amazon.com/health/status',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    category: 'Cloud',
    kind: 'statuspage',
    api: 'https://www.cloudflarestatus.com/api/v2/status.json',
    link: 'https://www.cloudflarestatus.com',
  },
];

/** @param {unknown} value */
function isHttps(value) {
  try {
    return new URL(/** @type {string} */ (value)).protocol === 'https:';
  } catch {
    return false;
  }
}

const isFilled = (/** @type {unknown} */ value) => typeof value === 'string' && value.trim() !== '';

/**
 * Checks a registry for mistakes. Returns one `<id>: <problem>` message per problem,
 * or `[]` when the registry is valid.
 * @param {Service[]} services
 * @returns {string[]}
 */
export function validateServices(services) {
  /** @type {string[]} */
  const problems = [];
  const seen = new Set();
  for (const s of services) {
    const report = (/** @type {string} */ problem) => problems.push(`${s.id}: ${problem}`);
    if (!isFilled(s.id)) report('missing id');
    if (!isFilled(s.name)) report('missing name');
    if (!isFilled(s.category)) report('missing category');
    if (s.kind !== 'statuspage' && s.kind !== 'probe') report('kind must be statuspage or probe');
    if (
      s.kind === 'statuspage' &&
      !(isHttps(s.api) && String(s.api).endsWith('/api/v2/status.json'))
    ) {
      report('statuspage service needs an https api ending in /api/v2/status.json');
    }
    if (s.kind === 'probe' && !isHttps(s.probeUrl)) report('probe service needs an https probeUrl');
    if (!isHttps(s.link)) report('link must be an https URL');
    if (seen.has(s.id)) report('duplicate id');
    seen.add(s.id);
  }
  return problems;
}
