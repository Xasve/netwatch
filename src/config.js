/** How often the page refreshes every source, in milliseconds. */
export const REFRESH_INTERVAL_MS = 120_000;

/** How long any single request may take before it counts as failed, in milliseconds. */
export const REQUEST_TIMEOUT_MS = 8_000;

/** Cloudflare's Statuspage summary. It sends `Access-Control-Allow-Origin: *`. */
export const CLOUDFLARE_SUMMARY_URL = 'https://www.cloudflarestatus.com/api/v2/summary.json';

/** Cloudflare's official status page, for people. */
export const CLOUDFLARE_STATUS_PAGE = 'https://www.cloudflarestatus.com';
