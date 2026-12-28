import { useCallback, useEffect, useRef, useState } from 'react';
import { getBrowserIcon, GLOBE_ICON_DATA_URI } from '@/lib/browserIcons';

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

  const getFavicon = (name: string) => getBrowserIcon(name);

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
          className="w-4 h-4 object-contain shrink-0"
          onError={(e) => {
            e.currentTarget.src = GLOBE_ICON_DATA_URI;
            e.currentTarget.onerror = null;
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
                  e.currentTarget.src = GLOBE_ICON_DATA_URI;
                  e.currentTarget.onerror = null;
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