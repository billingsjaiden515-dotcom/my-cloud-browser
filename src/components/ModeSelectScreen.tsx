import React, { useState, useEffect } from 'react';

interface Props {
  onPickRbi: () => void;
  onPickVdi: () => void;
}

const PHRASES = [
  "How Are We Browsing Today?",
  "Who's Browsing Today?",
  "Choose Your Mode.",
  "What's The Move?",
  "Pick Your Experience.",
];

export default function ModeSelectScreen({ onPickRbi, onPickVdi }: Props) {
  function getGreeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'Good Morning';
    if (h >= 12 && h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  const [phraseIdx, setPhraseIdx] = useState(() => Math.floor(Math.random() * PHRASES.length));
  const [greeting, setGreeting] = useState(() => getGreeting());
  const [greetingIdx] = useState<number>(() => {
    const prev = sessionStorage.getItem('cloudbrowser_greeting_variant');
    const next = prev === '1' ? 0 : 1;
    sessionStorage.setItem('cloudbrowser_greeting_variant', String(next));
    return next;
  });
  const [name, setName] = useState<string | null>(() => localStorage.getItem('cloudbrowser_name'));
  const [draftName, setDraftName] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [reducedMotion, setReducedMotion] = useState(
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => {
      setPhraseIdx((idx) => (idx + 1) % PHRASES.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener ? mql.addEventListener('change', handler) : mql.addListener(handler);
    return () => {
      mql.removeEventListener ? mql.removeEventListener('change', handler) : mql.removeListener(handler);
    };
  }, []);

  const phrase = PHRASES[phraseIdx];
  const isReduced = reducedMotion;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    localStorage.setItem('cloudbrowser_name', trimmed);
    setName(trimmed);
  };

  const handleChangeName = () => {
    localStorage.removeItem('cloudbrowser_name');
    setName(null);
    setDraftName('');
  };

  if (!name) {
    return (
      <div
        className="w-full min-h-screen flex flex-col items-center justify-center text-center"
        style={{ background: 'var(--bg)', color: 'var(--text)' }}
      >
        <div className="max-w-md w-full mx-auto rounded-2xl border p-8">
          <h2 className="text-2xl md:text-3xl font-semibold text-white">Welcome</h2>
          <p className="text-white/80">What should we call you?</p>
          <form onSubmit={handleSubmit} className="mt-6">
            <input
              type="text"
              value={draftName}
              onChange={e => setDraftName(e.target.value)}
              placeholder="Your name"
              autoFocus
              maxLength={24}
              className="w-full bg-surface-2 border rounded-lg text-white px-3 py-2"
              style={{ borderColor: 'var(--border)', color: '#ffffff' }}
            />
            <button
              type="submit"
              disabled={draftName.trim() === ''}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-white px-4 py-2 transition-colors mt-3"
            >
              Continue
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full min-h-screen flex flex-col items-center justify-center text-center"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Live clock (top-right) */}
      <div className="fixed top-4 right-6 z-30 text-right pointer-events-none select-none">
        <div className="text-3xl md:text-4xl font-semibold text-white tabular-nums">{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true })}</div>
        <div className="text-sm md:text-base text-white/75 mt-1">{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div>
      </div>

      <div className="min-h-2.6em flex flex-col items-center gap-8">
        {/* Greeting block (single alternating line) */}
        <div style={{ minHeight: '2.6em' }} className="flex items-center justify-center mb-4">
          <h2
            key={`${greetingIdx}-${name}`}
            className="text-2xl md:text-3xl font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
            style={{ animation: 'greetingIn 900ms cubic-bezier(0.22, 1, 0.36, 1) both' }}
          >
            {greetingIdx === 0 ? `${greeting} ${name}` : `Welcome Back ${name}`}
          </h2>
        </div>

        {/* Rotating phrase heading */}
        <h1 key={phraseIdx} className="text-4xl font-bold tracking-tight">
          {isReduced ? (
            phrase
          ) : (
            <span style={{ display: 'inline-block' }}>
              {phrase.split('').map((char, i) => {
                if (char === ' ') return ' ';
                return (
                  <span
                    key={i}
                    style={{
                      animation: `letterIn 700ms cubic-bezier(0.22, 1, 0.36, 1) both`,
                      animationDelay: `${i * 40}ms`,
                    }}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          )}
        </h1>

        {/* Footer links (bottom-right corner) */}
        <div
          className="fixed bottom-4 right-6 z-20 flex items-center gap-3 text-[11px] text-white/25 transition-colors hover:text-white/70"
        >
          <button
            onClick={handleChangeName}
            className="hover:underline underline-offset-2"
          >
            Not you? Change name
          </button>
        </div>

        {/* Cards row */}
        <div className="flex gap-6 justify-center flex-wrap">
          <div
            className="flex flex-col rounded-2xl border p-8 cursor-pointer group hover:scale-[1.02] transition-transform duration-300 ease-out border-white/10 hover:border-purple-400/50 shadow-[0_0_24px_rgba(147,51,234,0.35)] hover:shadow-[0_0_40px_rgba(147,51,234,0.55)]"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7,#4f46e5)' }}
            onClick={onPickVdi}
          >
            <div className="text-4xl mb-3">🖥️</div>
            <h2 className="text-xl font-semibold mb-1 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">VDI Mode</h2>
            <p className="text-white/80 text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] mb-2">(Virtual Desktop Isolation)</p>
            <p
              className="text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
            >
              Full unfiltered desktop • apps + browsing
            </p>
          </div>
          <div
            className="flex flex-col rounded-2xl border p-8 cursor-pointer group hover:scale-[1.02] transition-transform duration-300 ease-out border-white/10 hover:border-blue-400/50 shadow-[0_0_24px_rgba(14,165,233,0.35)] hover:shadow-[0_0_40px_rgba(14,165,233,0.55)]"
            style={{ background: 'linear-gradient(135deg,#0ea5e9,#3b82f6,#1e40af)' }}
            onClick={onPickRbi}
          >
            <div className="text-4xl mb-3">🌐</div>
            <h2 className="text-xl font-semibold mb-1 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">RBI Mode</h2>
            <p className="text-white/80 text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] mb-2">(Remote Browser Isolation)</p>
            <p
              className="text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
            >
              Isolated browser • 13 browsers • fast
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
