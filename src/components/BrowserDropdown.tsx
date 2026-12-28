import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserItem {
  name: string;
  displayName: string;
  available?: boolean;
  icon?: string;
}

interface BrowserDropdownProps {
  browsers: BrowserItem[];
  selected: string;
  onSelect: (name: string) => void;
}

const FAVICON_DOMAINS: Record<string, string> = {
  chromium: 'chromium.org',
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

// Real Chrome logo URL (Wikimedia) for google-chrome; never the Google "G".
const CHROME_LOGO_URL = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Google_Chrome_icon_%28February_2022%29.svg/128px-Google_Chrome_icon_%28February_2022%29.svg.png';
const CHROME_FALLBACK_URL = 'https://www.gstatic.com/images/branding/product/1x/chrome_64dp.png';

const GLOBE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="2" x2="12" y2="22"/><path d="M4.93 4.93l14.14 14.14"/><path d="M2 12h20"/><path d="M4.93 19.07l14.14-14.14"/></svg>`;

export function BrowserDropdown({ browsers, selected, onSelect }: BrowserDropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setHighlightedIndex(-1);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (buttonRef.current && !buttonRef.current.contains(e.target as Node) &&
          panelRef.current && !panelRef.current.contains(e.target as Node)) {
        close();
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [close]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setHighlightedIndex((i) => { const next = i + 1; return next < browsers.length ? next : i; }); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlightedIndex((i) => { const prev = i - 1; return prev >= 0 ? prev : i; }); }
      else if (e.key === 'Enter') { e.preventDefault(); const item = browsers[highlightedIndex]; if (item && item.available !== false) { onSelect(item.name); close(); } }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, browsers, highlightedIndex, onSelect, close]);

  const getFavicon = (name: string) => {
    // google-chrome uses a real Chrome logo (not the Google "G" favicon)
    if (name === 'google-chrome') return CHROME_LOGO_URL;
    const domain = FAVICON_DOMAINS[name];
    if (!domain) return GLOBE_SVG;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  };

  const isSelected = (name: string) => name === selected;

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex items-center gap-2 rounded-lg border px-2 h-8 transition-colors cursor-pointer shrink-0"
        style={{
          background: 'var(--surface-2)',
          borderColor: 'var(--border)',
          color: 'var(--text)',
        }}
      >
        <img
          src={getFavicon(selected)}
          alt={selected}
          width="16"
          height="16"
          className="shrink-0 rounded"
          onError={(e) => {
            const el = e.target as HTMLImageElement;
            el.src = `data:image/svg+xml;utf8,${encodeURIComponent(GLOBE_SVG)}`;
          }}
        />
        <span className="text-xs truncate" style={{ maxWidth: '120px' }}>
          {browsers.find((b) => b.name === selected)?.displayName || selected}
        </span>
        <span className={`text-[10px] transition-transform ${open ? 'rotate-180' : ''}`} style={{ color: 'var(--muted)' }}>
          ▾
        </span>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="listbox"
          aria-label="Browser selection"
          className="absolute right-0 top-full mt-2 w-60 z-[60] max-h-[70vh] overflow-y-auto rounded-xl border p-1 shadow-xl flex flex-col"
          style={{
            background: 'rgba(15, 23, 42, 0.95)',
            borderColor: 'var(--border)',
            backdropFilter: 'blur(12px)',
            color: 'var(--text)',
          }}
        >
          {browsers.map((browser, idx) => {
            const sel = isSelected(browser.name);
            const disabled = browser.available === false;
            const isHighlighted = highlightedIndex === idx;
            return (
              <button
                key={browser.name}
                role="option"
                aria-selected={sel}
                aria-disabled={disabled}
                onClick={(e) => { e.stopPropagation(); if (disabled) return; onSelect(browser.name); close(); }}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onMouseLeave={() => setHighlightedIndex(-1)}
                disabled={disabled}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer w-full text-left"
                style={{
                  background: isHighlighted ? 'var(--primary)' : 'transparent',
                  color: isHighlighted ? 'var(--primary-text)' : disabled ? 'var(--muted)' : 'var(--text)',
                  opacity: disabled ? 0.4 : 1,
                }}
              >
                <img src={getFavicon(browser.name)} alt="" width="16" height="16" className="shrink-0 rounded" onError={(e) => {
                  const el = e.target as HTMLImageElement;
                  if (browser.name === 'google-chrome' && el.src !== CHROME_FALLBACK_URL) {
                    el.src = CHROME_FALLBACK_URL;
                  } else {
                    el.src = `data:image/svg+xml;utf8,${encodeURIComponent(GLOBE_SVG)}`;
                  }
                }} />
                <span className="flex-1 truncate">{browser.displayName}</span>
                {!disabled && sel && <span className="text-[10px] text-primary">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BrowserLogo({ name, size = 16 }: { name: string; size?: number }) {
  const defaultSrc =
    name === 'edge'
      ? 'https://favicon.run/favicon?domain=explore.microsoft.com&sz=32'
      : name === 'vivaldi' || name === 'opera'
        ? `/icons/${name}.png`
        : `/favicon-${name}.svg`;
  const [src, setSrc] = useState(defaultSrc);

  useEffect(() => { setSrc(defaultSrc); }, [name, defaultSrc]);

  return (
    <img src={src} alt={name} width={size} height={size} className="shrink-0" onError={() => { if (name === 'edge' || src.endsWith('.png')) { const el = document.getElementById(`dd-logo-${name}`); if (el) el.style.display = 'none'; } else { setSrc(`/icons/${name}.png`); } }} id={`dd-logo-${name}`} />
  );
}