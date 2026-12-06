import React, { useState, useEffect, useCallback } from 'react';
import { API_BASE } from './api';
import UploadPanel from './components/UploadPanel';
import ChatPanel from './components/ChatPanel';
import SourcesPanel from './components/SourcesPanel';
import IndexingView from './components/IndexingView';

function App() {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'indexing'
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [activeSources, setActiveSources] = useState([]);

  // Sync persisted documents from backend on mount
  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/documents`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted || !data?.documents) return;
        const mapped = data.documents.map((d) => ({
          id: d.source_file,
          name: d.name,
          source_file: d.source_file,
          pages: d.pages,
          chunks: d.chunks,
          chunk_size: d.chunk_size,
          chunk_overlap: d.chunk_overlap,
          chunk_previews: [],
        }));
        setDocuments(mapped);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleUploadSuccess = useCallback((docEntry) => {
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.id !== docEntry.id);
      return [docEntry, ...filtered];
    });
    setSelectedDoc(docEntry);
  }, []);

  const handleSelectDocument = useCallback((doc) => {
    setSelectedDoc(doc);
    setActiveTab('indexing');
  }, []);

  const handleSourcesReady = useCallback((sources) => {
    setActiveSources(sources || []);
  }, []);

  const handleOpenSidePanel = useCallback((sources) => {
    if (sources) setActiveSources(sources);
    setSourcesOpen(true);
  }, []);

  const totalChunks = documents.reduce((acc, d) => acc + (d.chunks || 0), 0);

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Minimal Header */}
      <header className="h-14 shrink-0 border-b border-slate-200 bg-white px-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">auto_stories</span>
            </div>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              SemSaver
            </span>
          </div>

          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              data-testid="tab-chat"
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-white text-slate-900 border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              data-testid="tab-indexing"
              onClick={() => setActiveTab('indexing')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'indexing'
                  ? 'bg-white text-slate-900 border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Indexing
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
            {documents.length} docs · {totalChunks} chunks
          </span>

          <button
            type="button"
            data-testid="toggle-sources-btn"
            onClick={() => setSourcesOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              sourcesOpen
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="material-symbols-outlined text-base">dock_to_left</span>
            <span>Sources ({activeSources.length})</span>
          </button>
        </div>
      </header>

      {/* Main 3-pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-80 shrink-0 border-r border-slate-200 bg-white flex flex-col overflow-hidden">
          <UploadPanel
            documents={documents}
            selectedDocId={selectedDoc?.id}
            onSelectDocument={handleSelectDocument}
            onUploadSuccess={handleUploadSuccess}
          />
        </aside>

        {/* Center Main Area */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {activeTab === 'indexing' ? (
            <IndexingView
              documentInfo={selectedDoc || documents[0] || null}
              onBackToChat={() => setActiveTab('chat')}
            />
          ) : (
            <ChatPanel
              onSourcesReady={handleSourcesReady}
              onOpenSidePanel={handleOpenSidePanel}
            />
          )}
        </main>

        {/* Right Collapsible Sources Panel */}
        <SourcesPanel
          isOpen={sourcesOpen}
          sources={activeSources}
          onClose={() => setSourcesOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
