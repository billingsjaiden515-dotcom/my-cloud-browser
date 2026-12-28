import React from 'react';

interface Props {
  osName?: string;
  onBack: () => void;
}

export default function VdiLoadingScreen({ osName, onBack }: Props) {
  return (
    <div
      className="fixed inset-0 z-40 w-full h-screen overflow-y-auto flex items-center justify-center p-6"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <div
        className="rounded-2xl border p-10 text-center max-w-md"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="text-4xl mb-4">🖥️</div>
        <h2 className="text-xl font-semibold mb-2">{osName || 'Desktop'} — coming soon</h2>
        <p className="text-sm text-muted mb-6">
          This OS will launch after VPS upgrade + Selkies streaming is wired up.
        </p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-lg border cursor-pointer hover:bg-white/10 transition-colors"
          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
        >
          Back
        </button>
      </div>
    </div>
  );
}
