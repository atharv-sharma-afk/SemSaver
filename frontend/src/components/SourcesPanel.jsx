import React, { useState, useEffect } from 'react';

const ChunkCard = React.memo(({ src, defaultOpen = false }) => {
  const [expanded, setExpanded] = useState(defaultOpen);
  const chunkNum = src.chunk_num ?? '?';
  const scorePct =
    typeof src.score === 'number' ? `${Math.round(src.score * 100)}%` : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold shrink-0">
            [{chunkNum}]
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-800 truncate">
              {src.title || 'Uploaded Document'}
            </p>
            <p className="text-[11px] text-slate-500">
              {src.page ? `Page ${src.page}` : 'Section —'}
              {scorePct ? ` · Similarity ${scorePct}` : ''}
            </p>
          </div>
        </div>
        <span className="material-symbols-outlined text-slate-400 text-base shrink-0">
          {expanded ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3 pt-1 border-t border-slate-200/80 bg-white">
          <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-wrap">
            {src.content || 'No chunk text available.'}
          </p>
        </div>
      )}
    </div>
  );
});

const SourcesPanel = React.memo(({ isOpen, sources = [], onClose }) => {
  const [expandAll, setExpandAll] = useState(true);

  useEffect(() => {
    setExpandAll(true);
  }, [sources]);

  if (!isOpen) return null;

  return (
    <aside
      data-testid="sources-panel"
      className="w-96 shrink-0 border-l border-slate-200 bg-white flex flex-col h-full overflow-hidden"
    >
      <div className="h-14 shrink-0 px-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Sources / Retrieved Chunks
          </h2>
          <p className="text-[11px] text-slate-500">
            {sources.length} {sources.length === 1 ? 'chunk' : 'chunks'} retrieved
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Collapse Sources panel"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sources.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
            <span className="material-symbols-outlined text-2xl text-slate-300 mb-2 block">
              article
            </span>
            <p className="text-xs font-medium text-slate-500">
              No retrieved chunks yet
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Ask a question or click Sources on an answer to inspect retrieved context.
            </p>
          </div>
        ) : (
          sources.map((src, idx) => (
            <ChunkCard
              key={`${src.chunk_num ?? idx}-${src.page ?? ''}-${expandAll}`}
              src={{ ...src, chunk_num: src.chunk_num ?? idx + 1 }}
              defaultOpen={expandAll ? idx < 3 : false}
            />
          ))
        )}
      </div>
    </aside>
  );
});

export default SourcesPanel;
