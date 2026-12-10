import { execSync } from 'child_process';
import { existsSync } from 'fs';

export interface BrowserInfo {
  name: string;
  executablePath: string;
  available: boolean;
  displayName: string;
}

/**
 * Browsers built on Chromium/Blink, which speak CDP and accept Chromium's
 * command-line flags. Everything NOT in this set is treated as a WebDriver
 * BiDi browser: no CDP flags, no CDP network events, its own window class.
 *
 * This is deliberately a property of the BROWSER, not "is it Chromium
 * specifically". Brave, Vivaldi and Opera GX are all Chromium-based, so they
 * take the identical launch path and get the identical diagnostics and
 * geometry measurement as Chromium -- only the binary differs. Gating those
 * three behaviours on `=== 'chromium'` instead would have silently given
 * every future Chromium-based browser a BiDi-shaped, CDP-less session.
 */
export const CHROMIUM_FAMILY = new Set(['chromium', 'brave', 'vivaldi', 'opera', 'opera_gx', 'edge', 'helium', 'google-chrome']);

export function isChromiumFamily(browserType: string): boolean {
  return CHROMIUM_FAMILY.has(browserType);
}

const BROWSER_PATHS: Record<string, string[]> = {
  chromium: [
    '/nix/store',  // checked dynamically below
    // macOS paths
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    // Linux paths
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium',
  ],
  edge: [
    // Debian/Ubuntu Microsoft edge repo: /usr/bin/microsoft-edge
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
    '/snap/bin/microsoft-edge',
  ],
  helium: [
    '/usr/bin/helium',
    '/usr/bin/helium-browser',
  ],
  firefox: [
    '/Applications/Firefox.app/Contents/MacOS/firefox',
    '/usr/bin/firefox',
    '/usr/bin/firefox-esr',
    '/snap/bin/firefox',
  ],
  librewolf: [
    '/Applications/LibreWolf.app/Contents/MacOS/librewolf',
    // Debian/Ubuntu librewolf package: /usr/bin/librewolf wrapper ->
    // /usr/lib/librewolf/librewolf inner binary.
    '/usr/bin/librewolf',
    '/usr/lib/librewolf/librewolf',
  ],
  zen: [
    '/Applications/Zen.app/Contents/MacOS/zen',
    // Official tarball install (no apt repo); vps-restart.sh installs the
    // tarball to /opt/zen so the binary lands at /opt/zen/zen.
    '/opt/zen/zen',
    // Per-user official install.sh run as root.
    '/root/.tarball-installations/zen/zen',
  ],
  floorp: [
    '/Applications/Floorp.app/Contents/MacOS/floorp',
    // Official PPA package `floorp`: /usr/bin/floorp wrapper ->
    // /usr/lib/floorp/floorp inner binary.
    '/usr/bin/floorp',
    '/usr/lib/floorp/floorp',
  ],
  midori: [
    '/Applications/Midori.app/Contents/MacOS/midori',
    // Official GitHub release .deb (Astian's apt repo, repo.astian.org, no
    // longer resolves): unpacks the full Gecko tree under /opt/midori with
    // /usr/bin/midori as a symlink -> /opt/midori/midori.
    '/usr/bin/midori',
    '/opt/midori/midori',
  ],
  waterfox: [
    '/Applications/Waterfox.app/Contents/MacOS/waterfox',
    // Official Debian 13 .deb linked from waterfox.com/download (built in
    // Waterfox's own OBS repo): /usr/bin/waterfox wrapper ->
    // /usr/lib/waterfox/waterfox inner binary.
    '/usr/bin/waterfox',
    '/usr/lib/waterfox/waterfox',
  ],
  brave: [
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/brave-browser',
    '/usr/bin/brave',
    '/opt/brave.com/brave/brave',
  ],
vivaldi: [
    '/Applications/Vivaldi.app/Contents/MacOS/Vivaldi',
    '/usr/bin/vivaldi-stable',
    '/usr/bin/vivaldi',
    '/opt/vivaldi/vivaldi',
  ],
  opera: [
    '/Applications/Opera.app/Contents/MacOS/Opera',
    // Debian's opera-stable package installs /usr/bin/opera-stable; /usr/bin/opera
    // is the usual name for other builds and for the macOS app bundle.
    '/usr/bin/opera',
    '/usr/bin/opera-stable',
    '/opt/opera/opera',
  ],
};

function findInNixStore(binary: string): string | null {
  try {
    const result = execSync(`find /nix/store -maxdepth 3 -name "${binary}" -type f 2>/dev/null | head -1`, {
      timeout: 5000,
      encoding: 'utf8',
    }).trim();
    return result || null;
  } catch {
    return null;
  }
}

function findExecutable(name: string): string | null {
  try {
    const result = execSync(`which ${name} 2>/dev/null || command -v ${name} 2>/dev/null`, {
      timeout: 3000,
      encoding: 'utf8',
    }).trim();
    return result || null;
  } catch {
    return null;
  }
}

let chromiumPathCache: string | null = null;

export function getChromiumPath(): string {
  if (chromiumPathCache) return chromiumPathCache;

  // Allow explicit override via env (e.g. Render/Docker installs Chromium elsewhere)
  const envPath = process.env.CHROMIUM_PATH;
  if (envPath && existsSync(envPath)) {
    chromiumPathCache = envPath;
    return envPath;
  }

  // Try 'which' first
  const which = findExecutable('chromium') || findExecutable('chromium-browser') || findExecutable('google-chrome');
  if (which && existsSync(which)) {
    chromiumPathCache = which;
    return which;
  }

  // Try known static paths
  for (const p of BROWSER_PATHS.chromium.slice(1)) {
    if (existsSync(p)) {
      chromiumPathCache = p;
      return p;
    }
  }

  // Search nix store
  const nixPath = findInNixStore('chromium') || findInNixStore('chrome');
  if (nixPath && existsSync(nixPath)) {
    chromiumPathCache = nixPath;
    return nixPath;
  }

  throw new Error('Chromium not found. Please install it via system packages.');
}

export function getBrowserInfo(): BrowserInfo[] {
  const browsers: BrowserInfo[] = [];

  // Chromium (always listed, required to work)
  let chromiumPath: string | null = null;
  try {
    chromiumPath = getChromiumPath();
  } catch {
    chromiumPath = null;
  }
  browsers.push({
    name: 'chromium',
    displayName: 'Chromium',
    executablePath: chromiumPath || '',
    available: !!chromiumPath,
  });

  // Firefox
  const firefoxPath = findExecutable('firefox') || findExecutable('firefox-esr') ||
    BROWSER_PATHS.firefox.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'firefox',
    displayName: 'Mozilla Firefox',
    executablePath: firefoxPath || '',
    available: !!firefoxPath,
  });

  // ── LibreWolf ────────────────────────────────────────────────────────
  // Firefox-based (Gecko). isChromiumFamily() is false for it, so it takes the
  // identical WebDriver BiDi launch path as Firefox: no CDP flags, no CDP
  // network events, Gecko-native -width/-height args, same chromeTop fallback.
  // Only the binary differs. Ships from the LibreWolf apt repo
  // (repo.librewolf.net, single distro-agnostic suite `librewolf`); the
  // `librewolf` package provides the /usr/bin/librewolf wrapper.
  const librewolfPath = findExecutable('librewolf') ||
    BROWSER_PATHS.librewolf.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'librewolf',
    displayName: 'LibreWolf',
    executablePath: librewolfPath || '',
    available: !!librewolfPath,
  });

  // ── Zen ──────────────────────────────────────────────────────────────
  // Firefox-based (Gecko) like LibreWolf, so isChromiumFamily() is false and it
  // takes the identical WebDriver BiDi launch path. Zen ships NO apt repo --
  // only a tarball (or Flathub) -- so the server installs the tarball to
  // /opt/zen and the real binary is /opt/zen/zen (see BROWSER_PATHS.zen).
  const zenPath = findExecutable('zen') ||
    BROWSER_PATHS.zen.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'zen',
    displayName: 'Zen Browser',
    executablePath: zenPath || '',
    available: !!zenPath,
  });

  // ── Floorp ───────────────────────────────────────────────────────────
  // Firefox-based (Gecko) like LibreWolf/Zen, so isChromiumFamily() is false and
  // it takes the identical WebDriver BiDi launch path. Ships from its own PPA
  // (ppa.floorp.app); the `floorp` package provides the /usr/bin/floorp wrapper.
  const floorpPath = findExecutable('floorp') ||
    BROWSER_PATHS.floorp.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'floorp',
    displayName: 'Floorp',
    executablePath: floorpPath || '',
    available: !!floorpPath,
  });

  // ── Midori ────────────────────────────────────────────────────────────
  // Gecko-based (Astian's Firefox fork), so isChromiumFamily() is false and it
  // takes the identical WebDriver BiDi launch path as Firefox/LibreWolf/Zen/
  // Floorp: no CDP flags, no CDP network events, Gecko-native -width/-height
  // args, same chromeTop fallback. Documented limitation it inherits with that
  // path: no about: navigation and a blank new tab (see browser-session.ts).
  // NOT Electron/Chromium -- the Electron-era build was replaced by a
  // Firefox-derived engine (verified: v11.9.1's package.json has zero Electron
  // deps and builds with ./mach over an engine/ Firefox source tree). Install:
  // Astian's documented apt repo (repo.astian.org) no longer resolves --
  // NXDOMAIN from astian.org's authoritative nameserver -- so vps-restart.sh
  // pins the official GitHub release .deb, which symlinks /usr/bin/midori ->
  // /opt/midori/midori.
  const midoriPath = findExecutable('midori') ||
    BROWSER_PATHS.midori.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'midori',
    displayName: 'Midori',
    executablePath: midoriPath || '',
    available: !!midoriPath,
  });

  // ── Waterfox ─────────────────────────────────────────────────────────
  // Gecko-based (a Firefox fork), so isChromiumFamily() is false and it takes
  // the identical WebDriver BiDi launch path as Firefox/LibreWolf/Zen/Floorp/
  // Midori: no CDP flags, no CDP network events, Gecko-native -width/-height
  // args, same chromeTop fallback, and the same automation limits (no about:
  // navigation, blank new tab -- a known limitation, not a bug). Install: the
  // official Debian 13 .deb linked from waterfox.com/download, built in
  // Waterfox's own OBS repo (isv:/BrowserWorks); its declared t64 deps exist
  // on Debian 13+. The package provides the /usr/bin/waterfox wrapper ->
  // /usr/lib/waterfox/waterfox inner binary, both listed in BROWSER_PATHS.
  const waterfoxPath = findExecutable('waterfox') ||
    BROWSER_PATHS.waterfox.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'waterfox',
    displayName: 'Waterfox',
    executablePath: waterfoxPath || '',
    available: !!waterfoxPath,
  });

  // Brave
  const bravePath = findExecutable('brave-browser') || findExecutable('brave') ||
    BROWSER_PATHS.brave.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'brave',
    displayName: 'Brave',
    executablePath: bravePath || '',
    available: !!bravePath,
  });

  // ── Vivaldi ───────────────────────────────────────────────────────────
  // Re-enabled. It was withdrawn in 5c2698f because it reported 0x0 for
  // innerWidth/innerHeight, which skipped measureChromeGeometry()'s
  // measurement block and broke page-click mapping.
  //
  // Two things changed since then:
  //   1. That 0x0 was measured HEADLESS, where no OS window exists. It may not
  //      occur under Xvfb, where Vivaldi would report normally and take the
  //      exact-measurement path.
  //   2. measureChromeGeometry() now has an xdotool fallback for exactly this
  //      case (see CHROME_TOP_FALLBACK in browser-session.ts), so if Vivaldi
  //      does report 0x0 headful, clicks land approximately instead of
  //      silently breaking.
  //
  // Verified when this was withdrawn: Vivaldi launches over CDP with
  // Chromium's flags, page.on('request') fires, browser.on('disconnected')
  // fires on SIGKILL, and chrome://newtab resolves to Vivaldi's own start
  // page (chrome://vivaldi-webui/startpage). It is Chromium-based, so
  // isChromiumFamily() routes it through the identical launch path.
  //
  // Both outcomes are now safe, which is why it can ship: exact if it measures,
  // approximate if it does not, with a WARN line in the log either way.
  const vivaldiPath = findExecutable('vivaldi-stable') || findExecutable('vivaldi') ||
    BROWSER_PATHS.vivaldi.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'vivaldi',
    displayName: 'Vivaldi',
    executablePath: vivaldiPath || '',
    available: !!vivaldiPath,
  });

  // ── Opera (regular; NOT Opera GX) ────────────────────────────────────
  // Chromium-based, so isChromiumFamily() gives it Chromium's launch options,
  // flags, CDP diagnostics and resize path -- only the binary differs. Opera GX
  // is deliberately absent: it has no Linux build, so listing it would only
  // ever render as an unavailable entry. CHROMIUM_FAMILY still lists 'opera_gx'
  // so that if a build ever appears it is routed correctly on first use.
  const operaPath = findExecutable('opera') || findExecutable('opera-stable') ||
    BROWSER_PATHS.opera.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'opera',
    displayName: 'Opera',
    executablePath: operaPath || '',
    available: !!operaPath,
  });

  // ── Microsoft Edge ───────────────────────────────────────────────────
  // Chromium-based, so isChromiumFamily() routes it through Chromium's exact
  // launch flags, CDP diagnostics and resize path -- only the binary differs.
  // Ships from Microsoft's apt repo (packages.microsoft.com/repos/edge); the
  // microsoft-edge-stable package provides the /usr/bin/microsoft-edge
  // wrapper, so either name resolves.
  const edgePath = findExecutable('microsoft-edge') || findExecutable('microsoft-edge-stable') ||
    BROWSER_PATHS.edge.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'edge',
    displayName: 'Microsoft Edge',
    executablePath: edgePath || '',
    available: !!edgePath,
  });

  // ── Google Chrome ────────────────────────────────────────────────────
  // Chromium-based, so isChromiumFamily() routes it through Chromium's exact
  // launch flags, CDP diagnostics and resize path -- only the binary differs.
  // Google Chrome stable is installed at /usr/bin/google-chrome-stable on the VPS.
  const chromePath = findExecutable('google-chrome') || findExecutable('google-chrome-stable') ||
    BROWSER_PATHS.chrome.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'google-chrome',
    displayName: 'Google Chrome',
    executablePath: chromePath || '',
    available: !!chromePath,
  });

  // ── Helium ───────────────────────────────────────────────────────────
  // Chromium-based (privacy-focused Blink browser). Same routing as Edge:
  // isChromiumFamily() supplies Chromium's launch options verbatim.
  const heliumPath = findExecutable('helium') || findExecutable('helium-browser') ||
    BROWSER_PATHS.helium.find(p => existsSync(p)) || null;
  browsers.push({
    name: 'helium',
    displayName: 'Helium',
    executablePath: heliumPath || '',
    available: !!heliumPath,
  });

  return browsers;
}
