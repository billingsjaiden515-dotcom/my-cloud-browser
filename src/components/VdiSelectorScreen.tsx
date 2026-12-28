import React, { useEffect, useState } from 'react';

interface CloakProps {
  customTitle: string;
  setCustomTitle: (v: string) => void;
  customFavicon: string;
  setCustomFavicon: (v: string) => void;
  CLOAK_PRESETS: { label: string; title: string; favicon: string }[];
  applyPreset: (p: { label: string; title: string; favicon: string }) => void;
}

interface Props {
  onBack: () => void;
  onPickOs: (os: { id: string; name: string }) => void;
  cloakProps: CloakProps;
}

const OS_LIST = [
  { id: 'mint', name: 'Linux Mint Cinnamon', subtitle: 'Full desktop • Cinnamon', logo: 'https://www.google.com/s2/favicons?domain=linuxmint.com&sz=128', preview: '/os-previews/mint.png', wallpaper: 'linear-gradient(135deg,#0b3d2e,#1a7a5a,#0f2a1f)' },
  { id: 'zorin', name: 'Zorin OS', subtitle: 'Full desktop • GNOME-based', logo: 'https://www.google.com/s2/favicons?domain=zorinos.com&sz=128', preview: '/os-previews/zorin.png', wallpaper: 'linear-gradient(135deg,#0a1a4d,#1e40af,#0f172a)' },
  { id: 'ubuntu', name: 'Ubuntu', subtitle: 'Full desktop • GNOME', logo: 'https://www.google.com/s2/favicons?domain=ubuntu.com&sz=128', preview: '/os-previews/ubuntu.png', wallpaper: 'linear-gradient(135deg,#5a1e0a,#c2410c,#7c2d12)' },
  { id: 'bazzite', name: 'Bazzite', subtitle: 'Full desktop • Fedora Atomic', logo: 'https://www.google.com/s2/favicons?domain=bazzite.gg&sz=128', preview: '/os-previews/bazzite.png', wallpaper: 'linear-gradient(135deg,#3b0a5a,#9333ea,#1e1b4b)' },
  { id: 'fedora', name: 'Fedora Workstation', subtitle: 'Full desktop • GNOME', logo: 'https://www.google.com/s2/favicons?domain=fedoraproject.org&sz=128', preview: '/os-previews/fedora.png', wallpaper: 'linear-gradient(135deg,#0a1a4d,#1e40af,#0f172a)' },
  { id: 'popos', name: 'Pop!_OS', subtitle: 'Full desktop • COSMIC', logo: 'https://www.google.com/s2/favicons?domain=system76.com&sz=128', preview: '/os-previews/popos.png', wallpaper: 'linear-gradient(135deg,#0b3d2e,#1a7a5a,#0f2a1f)' },
  { id: 'cachyos', name: 'CachyOS', subtitle: 'Full desktop • Optimized Arch', logo: 'https://www.google.com/s2/favicons?domain=cachyos.org&sz=128', preview: '/os-previews/cachyos.png', wallpaper: 'linear-gradient(135deg,#3b0a5a,#9333ea,#1e1b4b)' },
  { id: 'garuda', name: 'Garuda Linux', subtitle: 'Full desktop • Cyberpunk KDE', logo: 'https://www.google.com/s2/favicons?domain=garudalinux.org&sz=128', preview: '/os-previews/garuda.png', wallpaper: 'linear-gradient(135deg,#5a1e0a,#c2410c,#7c2d12)' },
  { id: 'nobara', name: 'Nobara', subtitle: 'Full desktop • Gaming Fedora', logo: 'https://www.google.com/s2/favicons?domain=nobaraproject.org&sz=128', preview: '/os-previews/nobara.png', wallpaper: 'linear-gradient(135deg,#4a0a1a,#be123c,#1e1b4b)' },
  { id: 'kali', name: 'Kali Linux', subtitle: 'Full desktop • Security', logo: 'https://www.google.com/s2/favicons?domain=kali.org&sz=128', preview: '/os-previews/kali.png', wallpaper: 'linear-gradient(135deg,#0f172a,#0ea5e9,#111827)' },
];

function VdiSelectorScreen({ onBack, onPickOs, cloakProps }: Props) {
  const { customTitle, setCustomTitle, customFavicon, setCustomFavicon, CLOAK_PRESETS, applyPreset } = cloakProps;

  const [cloakOpen, setCloakOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Escape key returns to mode-select
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onBack]);

  // Fullscreen state tracking
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch {}
  };

  return (
    <div
      className="w-full min-h-screen flex flex-col items-center justify-start px-6 pt-8 pb-16 overflow-y-auto"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Fullscreen toggle (top-right) */}
      <button
        onClick={toggleFullscreen}
        className="fixed top-4 right-4 z-30 w-11 h-11 flex items-center justify-center rounded-xl border transition-colors cursor-pointer"
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
      >
        {isFullscreen ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 3v3a2 2 0 0 1-2 2H3" />
            <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
            <path d="M3 16h3a2 2 0 0 1 2 2v3" />
            <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 3H5a2 2 0 0 0-2 2v3" />
            <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
            <path d="M3 16v3a2 2 0 0 0 2 2h3" />
            <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
          </svg>
        )}
      </button>
      {/* Header row */}
      <div className="w-full max-w-7xl mx-auto mb-8">
        <header className="w-full flex items-center justify-between px-6">
            <button onClick={onBack} className="w-11 h-11 flex items-center justify-center rounded-xl border transition-colors cursor-pointer" title="Back to home" aria-label="Back to home" style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-2xl md:text-3xl font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] flex-1 text-center">Choose Your Desktop.</h1>
            <div className="w-8"></div>
          </header>
        </div>

        {/* OS tile grid: 4 per row on desktop, centered last row */}
        <div className="w-full max-w-7xl mx-auto flex flex-wrap justify-center gap-6">
        {OS_LIST.map((os, index) => (
          <OsTile key={os.id} index={index} os={os} onPickOs={onPickOs} />
        ))}
      </div>

      {/* ─── Tab Cloaking (collapsed by default, shared state) ─── */}
      <div className="w-full max-w-2xl mx-auto mt-8 mb-8">
        <button
          className="flex items-center justify-between w-full px-4 py-2 rounded-xl border cursor-pointer hover:bg-white/5 transition-colors"
          onClick={() => setCloakOpen(!cloakOpen)}
          style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
        >
          <span className="flex items-center gap-2 text-xs font-semibold">🕶 Tab Cloaking</span>
          <span className="text-[10px]">{cloakOpen ? '▲' : '▼'}</span>
        </button>
        {cloakOpen && (
          <div className="p-4 space-y-3 border-t border-border/50">
            {/* Preset pills */}
            <div>
              <div className="text-[10px] mb-2" style={{ color: 'var(--muted)' }}>Presets</div>
              <div className="flex flex-wrap gap-1.5">
                {CLOAK_PRESETS.map(p => (
                  <button
                    key={p.label}
                    onClick={() => applyPreset(p)}
                    title={p.title}
                    className="flex items-center gap-1 px-2 py-1 rounded text-[10px] border cursor-pointer transition-colors"
                    style={{
                      borderColor: 'var(--border)',
                      color: '#e5e7eb',
                      background: customFavicon === p.favicon ? 'rgba(99,102,241,0.2)' : 'transparent',
                    }}
                  >
                    <img src={p.favicon} alt="" className="w-3 h-3 rounded" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Tab Title */}
            <div>
              <div className="text-[10px] mb-1" style={{ color: 'var(--muted)' }}>Custom Tab Title</div>
              <input
                type="text"
                value={customTitle}
                onChange={e => setCustomTitle(e.target.value)}
                placeholder="Cloud Browser"
                className="w-full bg-surface-2 border rounded text-xs outline-none"
                style={{ borderColor: 'var(--border)', color: '#f3f4f6', borderRadius: '0.5rem' }}
              />
            </div>

            {/* Custom Favicon URL */}
            <div>
              <div className="text-[10px] mb-1" style={{ color: 'var(--muted)' }}>Custom Favicon URL</div>
              <input
                type="text"
                value={customFavicon}
                onChange={e => setCustomFavicon(e.target.value)}
                placeholder="https://example.com/favicon.ico"
                className="w-full bg-surface-2 border rounded text-xs outline-none"
                style={{ borderColor: 'var(--border)', color: '#f3f4f6', borderRadius: '0.5rem' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* OsTile defined below */

// Small internal tile component holding its own img-failed state.
function OsTile({ os, index, onPickOs }: { os: typeof OS_LIST[number]; index: number; onPickOs: Props['onPickOs'] }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener ? mql.addEventListener('change', handler) : mql.addListener(handler);
    return () => {
      mql.removeEventListener ? mql.removeEventListener('change', handler) : mql.removeListener(handler);
    };
  }, []);

  const tileStyle = reducedMotion
    ? {}
    : {
        animation: 'tileIn 600ms cubic-bezier(0.22, 1, 0.36, 1) backwards',
        animationDelay: `${index * 90}ms`,
      };

  return (
    <div
      className="group rounded-2xl overflow-hidden border cursor-pointer hover:scale-[1.06] transition-transform duration-300 ease-out border-white/10 hover:border-primary/50 w-[280px] sm:w-[260px] os-tile"
      style={{ background: 'var(--surface-2)', ...tileStyle }}
      onClick={() => onPickOs({ id: os.id, name: os.name })}
    >
      {/* Layer a) preview area ~16:10 */}
      <div className="relative w-full aspect-[16/10] overflow-hidden" style={{ background: os.wallpaper }}>
        {!imgFailed && (
          <img
            src={os.preview}
            alt={os.name}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-[opacity,transform] duration-500 group-hover:scale-110"
            style={{ opacity: imgLoaded ? 1 : 0 }}
          />
        )}
        {imgFailed && (
          <div className="w-full h-full">
            {/* Top bar strip ~8% */}
            <div style={{ height: '8%', background: 'rgba(0,0,0,0.5)' }}></div>
            {/* Bottom dock strip ~10% */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '10%', background: 'rgba(0,0,0,0.4)' }}></div>
            {/* Fake window */}
            <div
              style={{
                position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
                width: '44%', height: '34%', background: 'rgba(255,255,255,0.15)',
                borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <div style={{ height: '14%', background: 'rgba(255,255,255,0.1)', borderTopLeftRadius: '8px', borderTopRightRadius: '8px' }}>
                <div style={{ margin: '4px', fontSize: '10px', color: 'rgba(255,255,255,0.7)' }}>Fake Window</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Layer b) logo + name */}
      <div className="flex items-center gap-2 px-3 py-2">
        <img src={os.logo} alt="" className="w-8 h-8 object-contain rounded" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
        <span className="font-semibold text-white truncate">{os.name}</span>
      </div>

      {/* Layer c) subtitle */}
      <div className="px-3 pb-2">
        <span className="text-slate-400 text-xs">{os.subtitle}</span>
      </div>
    </div>
  );
}

export default VdiSelectorScreen;
