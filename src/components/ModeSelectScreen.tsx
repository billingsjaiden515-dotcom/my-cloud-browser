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

  return (
    <div
      className="w-full min-h-screen flex flex-col items-center justify-center text-center"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <div className="min-h-2.6em flex flex-col items-center gap-8">
        {/* Greeting block */}
        <div className="flex flex-col items-center gap-1 mb-4">
          <h2 className="text-2xl md:text-3xl font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            {greeting} Jaiden
          </h2>
          <p className="text-base md:text-lg text-white/80">Welcome Back Jaiden</p>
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
