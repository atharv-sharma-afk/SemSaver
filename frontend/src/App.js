import React, { useState } from 'react';
import UploadPanel from './components/UploadPanel';
import ChatPanel from './components/ChatPanel';
import StatsPanel from './components/StatsPanel';

function App() {
  // Used to trigger StatsPanel refresh after an upload completes
  const [uploadKey, setUploadKey] = useState(0);

  return (
    <div className="min-h-screen bg-background text-on-background relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] rounded-full bg-secondary/5 blur-[100px]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen max-w-[1400px] mx-auto px-6 lg:px-10 py-8">

        {/* ── Top Header ─────────────────────────────────────────────────── */}
        <header className="flex items-center justify-between mb-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/80 to-secondary/80 flex items-center justify-center shadow-[0_0_20px_rgba(166,200,255,0.3)]">
              <span className="material-symbols-outlined text-background text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>terminal</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-white">SemSaver</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-white/50 text-xs font-semibold">AI Pipeline Active</span>
          </div>
        </header>

        {/* ── Main Two-Column Layout ──────────────────────────────────────── */}
        <main className="flex-1 grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-8 min-h-0">

          {/* Left column — Upload */}
          <aside className="glass-panel rounded-3xl p-7 flex flex-col overflow-y-auto max-h-[80vh] xl:max-h-none">
            <UploadPanel onUploadComplete={() => setUploadKey(k => k + 1)} />
          </aside>

          {/* Right column — Chat */}
          <section className="glass-panel rounded-3xl p-7 flex flex-col overflow-hidden max-h-[80vh] xl:max-h-none">
            <ChatPanel />
          </section>

        </main>

        {/* ── Bottom Stats Panel ──────────────────────────────────────────── */}
        <footer className="shrink-0 mt-8">
          <StatsPanel refreshKey={uploadKey} />
        </footer>

      </div>
    </div>
  );
}

export default App;
