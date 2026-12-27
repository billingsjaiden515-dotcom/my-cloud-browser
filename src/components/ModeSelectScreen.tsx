import React from 'react';

interface Props {
  onPickRbi: () => void;
  onPickVdi: () => void;
}

export default function ModeSelectScreen({ onPickRbi, onPickVdi }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 gap-6 overflow-y-auto"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <h1 className="text-4xl font-bold tracking-tight">Who's browsing?</h1>
      <div className="flex flex-col lg:flex-row gap-6 items-stretch w-full max-w-4xl">
        <div
          className="flex flex-col rounded-2xl border p-8 cursor-pointer group hover:scale-[1.02] transition-transform duration-300 ease-out border-white/10 hover:border-blue-400/50 shadow-[0_0_24px_rgba(14,165,233,0.35)] hover:shadow-[0_0_40px_rgba(14,165,233,0.55)]"
          style={{ background: 'linear-gradient(135deg,#0ea5e9,#3b82f6,#1e40af)' }}
          onClick={onPickRbi}
        >
          <div className="text-4xl mb-3">🌐</div>
          <h2 className="text-xl font-semibold mb-1">Browser Mode</h2>
          <p className="text-sm text-muted">Isolated browser • 13 browsers • fast</p>
        </div>
        <div
          className="flex flex-col rounded-2xl border p-8 cursor-pointer group hover:scale-[1.02] transition-transform duration-300 ease-out border-white/10 hover:border-purple-400/50 shadow-[0_0_24px_rgba(147,51,234,0.35)] hover:shadow-[0_0_40px_rgba(147,51,234,0.55)]"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7,#4f46e5)' }}
          onClick={onPickVdi}
        >
          <div className="text-4xl mb-3">🖥️</div>
          <h2 className="text-xl font-semibold mb-1">Desktop Mode</h2>
          <p className="text-sm text-muted">Full unfiltered desktop • apps + browsing</p>
        </div>
      </div>
    </div>
  );
}
