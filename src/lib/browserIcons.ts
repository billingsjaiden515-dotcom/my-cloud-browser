/**
 * Inline SVG data-URI icons for browser dropdown and tab favicon.
 * Data URIs never fail to load (no external HTTP request), so the tab favicon
 * and dropdown rows always show a valid icon instead of a broken-image glyph.
 */

// Google Chrome logo (red / yellow / green / blue) — 24x24 viewBox.
const CHROME_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="10" fill="#EA4335"/>
  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#4285F4"/>
  <path d="M12 2c5.52 0 10 4.48 10 10s-4.48 10-10 10c-1.83 0-3.52-.63-5-1.69l-1.42.99c-.62-.6-1.01-1.42-1.01-2.31 0-1.69.34-3.31.94-4.76l-1.42-.99C8.48 7.32 6 9.11 6 12s2.48 4.68 6 4.68c1.83 0 3.52-.63 5-1.69l1.42.99c-.62.6-1.01 1.42-1.01 2.31z" fill="#34A853"/>
  <path d="M12 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" fill="#FBBC05"/>
  <circle cx="12" cy="12" r="2.5" fill="#4285F4"/>
</svg>`.trim();

// Chromium logo (blue swirl) — 24x24 viewBox.
const CHROMIUM_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="10" fill="#4285F4"/>
  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#1A73E8"/>
  <path d="M2 12C2 17.52 6.48 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2C6.48 2 2 6.48 2 12zM12 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" fill="#1A73E8"/>
  <circle cx="12" cy="12" r="2.5" fill="#FFFFFF"/>
</svg>`.trim();

// Simple globe fallback — 24x24 viewBox.
const GLOBE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
  <circle cx="12" cy="12" r="10"/>
  <line x1="12" y1="2" x2="12" y2="22"/>
  <path d="M4.93 4.93l14.14 14.14"/>
  <path d="M2 12h20"/>
  <path d="M4.93 19.07l14.14-14.14"/>
</svg>`.trim();

// Google favicon API domain map for browsers that still use external favicons.
// Chrome and Chromium are excluded: they get inline data URIs (never fail).
const FAVICON_DOMAINS: Record<string, string> = {
  firefox: 'mozilla.org',
  librewolf: 'librewolf.net',
  zen: 'zen-browser.app',
  floorp: 'floorp.app',
  midori: 'astian.org',
  waterfox: 'waterfox.com',
  brave: 'brave.com',
  vivaldi: 'vivaldi.com',
  opera: 'opera.com',
  edge: 'microsoft.com',
  helium: 'helium.computer',
};

export const CHROME_ICON_DATA_URI =
  'data:image/svg+xml;base64,' + btoa(CHROME_SVG);
export const CHROMIUM_ICON_DATA_URI =
  'data:image/svg+xml;base64,' + btoa(CHROMIUM_SVG);
export const GLOBE_ICON_DATA_URI =
  'data:image/svg+xml;base64,' + btoa(GLOBE_SVG);

export function getBrowserIcon(name: string): string {
  if (name === 'google-chrome') return CHROME_ICON_DATA_URI;
  if (name === 'chromium') return CHROMIUM_ICON_DATA_URI;
  const domain = FAVICON_DOMAINS[name];
  if (!domain) return GLOBE_ICON_DATA_URI;
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
}
