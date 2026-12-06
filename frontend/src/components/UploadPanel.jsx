import React, { useState, useRef } from 'react';
import { API_BASE } from '../api';

const UploadPanel = React.memo(
  ({ documents, selectedDocId, onSelectDocument, onUploadSuccess }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [currentFileName, setCurrentFileName] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const fileInputRef = useRef(null);

    const handleUpload = async (file) => {
      if (!file || isUploading) return;
      setIsUploading(true);
      setCurrentFileName(file.name);
      setUploadProgress(15);
      setErrorMsg('');

      const formData = new FormData();
      formData.append('files', file);

      const interval = setInterval(() => {
        setUploadProgress((prev) => (prev >= 88 ? 88 : prev + 8));
      }, 220);

      try {
        const response = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          body: formData,
        });
        clearInterval(interval);

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.detail || 'Upload failed');
        }

        const summary = data.summaries?.[0] || {};
        if (summary.error) {
          throw new Error(summary.error);
        }

        setUploadProgress(100);

        const docEntry = {
          id: summary.file || `${Date.now()}-${file.name}`,
          name: summary.original_file || file.name,
          source_file: summary.file || file.name,
          size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
          pages: summary.pages ?? 0,
          chunks: summary.chunks ?? 0,
          keywords: summary.keywords ?? 0,
          chunk_size: summary.chunk_size ?? 600,
          chunk_overlap: summary.chunk_overlap ?? 100,
          chunk_previews: summary.chunk_previews || [],
        };

        if (onUploadSuccess) {
          onUploadSuccess(docEntry);
        }
      } catch (error) {
        clearInterval(interval);
        setErrorMsg(error.message || 'Upload failed.');
      } finally {
        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }, 350);
      }
    };

    const onDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) handleUpload(f);
    };

    return (
      <div className="flex flex-col h-full overflow-hidden">
        {/* Upload Header & Dropzone */}
        <div className="p-4 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Documents
            </h2>
            <span className="text-xs text-slate-400">
              {documents.length} {documents.length === 1 ? 'file' : 'files'}
            </span>
          </div>

          <div
            data-testid="upload-dropzone"
            onDrop={onDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`relative rounded-xl border border-dashed p-5 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              data-testid="file-input"
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt,.pptx,.ppt"
              onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
            />

            <span className="material-symbols-outlined text-2xl text-blue-600 mb-1.5 block">
              upload_file
            </span>
            <p className="text-xs font-medium text-slate-800">
              Drop file or <span className="text-blue-600">browse</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              PDF, PPTX, DOCX, TXT
            </p>

            {isUploading && (
              <div className="absolute inset-0 rounded-xl bg-white/95 flex flex-col items-center justify-center p-4 gap-2">
                <p className="text-xs font-medium text-slate-800 truncate max-w-full">
                  {currentFileName}
                </p>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="text-[11px] text-blue-600 font-medium">
                  {uploadProgress < 100 ? 'Chunking & indexing...' : 'Indexed'}
                </span>
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Document List */}
        <div
          data-testid="document-list"
          className="flex-1 overflow-y-auto p-3 space-y-2"
        >
          {documents.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <p className="text-xs font-medium text-slate-500">
                No documents uploaded yet
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Upload a PDF or slide deck to start asking questions.
              </p>
            </div>
          ) : (
            documents.map((doc) => {
              const isSelected = doc.id === selectedDocId;
              return (
                <div
                  key={doc.id}
                  data-testid="document-item"
                  className={`rounded-xl border p-3 transition-colors ${
                    isSelected
                      ? 'border-blue-300 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-lg text-blue-600 shrink-0 mt-0.5">
                      description
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-xs font-medium text-slate-900 truncate"
                        title={doc.name}
                      >
                        {doc.name}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {doc.pages ? `${doc.pages} pages · ` : ''}
                        {doc.chunks ?? 0} chunks
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                      Indexed
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectDocument(doc)}
                      className="text-[11px] font-medium text-blue-600 hover:text-blue-700"
                    >
                      View chunks →
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }
);

export default UploadPanel;
