import React from 'react';

const IndexingView = React.memo(({ documentInfo, onBackToChat }) => {
  if (!documentInfo) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-sm">
          <span className="material-symbols-outlined text-3xl text-slate-300 mb-2 block">
            splitscreen
          </span>
          <h3 className="text-sm font-semibold text-slate-800">
            No Document Selected
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Upload a document from the sidebar to inspect its pages, chunking stats, and chunk previews.
          </p>
        </div>
      </div>
    );
  }

  const previews = documentInfo.chunk_previews || [];

  return (
    <div
      data-testid="indexing-view"
      className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-blue-600">
              Indexing Summary
            </span>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5 break-all">
              {documentInfo.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onBackToChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
          >
            <span className="material-symbols-outlined text-base">chat</span>
            Ask Questions
          </button>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              File Name
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1 truncate" title={documentInfo.name}>
              {documentInfo.name}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Pages
            </p>
            <p className="text-xl font-semibold text-slate-900 mt-1">
              {documentInfo.pages ?? '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Chunks Created
            </p>
            <p className="text-xl font-semibold text-blue-600 mt-1">
              {documentInfo.chunks ?? '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Size / Overlap
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {documentInfo.chunk_size ?? 600} / {documentInfo.chunk_overlap ?? 100} words
            </p>
          </div>
        </div>

        {/* Chunk Previews */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Chunk Previews
              </h3>
              <p className="text-xs text-slate-500">
                First {previews.length} indexed chunks stored in FAISS &amp; metadata JSON
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
              Indexed
            </span>
          </div>

          {previews.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Chunk preview is available immediately after uploading a document in this session.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {previews.map((chunk) => (
                <div key={chunk.chunk_id || chunk.chunk_index} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        Chunk #{chunk.chunk_index}
                      </span>
                      <span className="text-xs text-slate-500">
                        Page {chunk.page_number}
                      </span>
                      {chunk.word_count && (
                        <span className="text-xs text-slate-400">
                          · {chunk.word_count} words
                        </span>
                      )}
                    </div>
                    {chunk.keywords && chunk.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {chunk.keywords.slice(0, 4).map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-200/80">
                    {chunk.text_preview}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default IndexingView;
