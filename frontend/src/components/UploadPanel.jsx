import React, { useState, useEffect, useRef } from 'react';

const UploadPanel = ({ onUploadComplete }) => {
  const [files, setFiles] = useState(() => {
    try { return JSON.parse(localStorage.getItem('uploadedFiles') || '[]'); }
    catch { return []; }
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFileName, setCurrentFileName] = useState('');
  const [lastSummary, setLastSummary] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('uploadedFiles', JSON.stringify(files));
  }, [files]);

  const handleUpload = async (file) => {
    setIsUploading(true);
    setCurrentFileName(file.name);
    setUploadProgress(0);
    setLastSummary(null);

    const formData = new FormData();
    formData.append('files', file);

    const interval = setInterval(() => {
      setUploadProgress(prev => (prev >= 90 ? 90 : prev + 8));
    }, 220);

    try {
      const response = await fetch('http://localhost:8001/api/v1/upload', {
        method: 'POST',
        body: formData,
      });
      clearInterval(interval);
      setUploadProgress(100);

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      const summary = data.summaries?.[0] || {};

      const newFile = {
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        status: 'Indexed',
        chunks: summary.chunks_created ?? summary.chunk_count ?? 'â€”',
        concepts: summary.keywords_extracted ?? summary.concepts ?? 'â€”',
        nodes: summary.graph_nodes ?? summary.nodes ?? 'â€”',
      };

      setFiles(prev => [newFile, ...prev]);
      setLastSummary(newFile);
      if (onUploadComplete) onUploadComplete();
    } catch (error) {
      clearInterval(interval);
      console.error('Upload Error:', error);
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 900);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleUpload(f);
  };

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Header */}
      <div>
        <span className="text-[10px] font-semibold tracking-[0.2em] text-primary/70 uppercase block mb-1">Section 01</span>
        <h2 className="text-2xl font-bold text-white tracking-tight">Course Material Upload</h2>
        <p className="text-white/40 text-sm mt-1">PDF, PPTX, DOCX, TXT â€” up to 50 MB</p>
      </div>

      {/* Drop Zone */}
      <div
        className={`relative rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-10 cursor-pointer transition-all duration-300 group ${
          isDragging
            ? 'border-primary bg-primary/10 scale-[1.02]'
            : 'border-white/10 bg-white/[0.03] hover:border-primary/40 hover:bg-white/[0.05]'
        }`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx,.txt,.pptx"
          onChange={(e) => e.target.files[0] && handleUpload(e.target.files[0])}
        />
        <div className={`w-16 h-16 rounded-2xl mb-5 flex items-center justify-center border transition-all duration-300 ${
          isDragging ? 'bg-primary/20 border-primary/50' : 'bg-white/5 border-white/10 group-hover:bg-primary/10 group-hover:border-primary/30'
        }`}>
          <span className="material-symbols-outlined text-4xl text-primary/70 group-hover:text-primary transition-colors">cloud_upload</span>
        </div>
        <p className="text-white/80 font-medium text-sm">Drag & drop or <span className="text-primary">browse</span></p>
        <p className="text-white/30 text-xs mt-1">PDF Â· PPTX Â· DOCX Â· TXT</p>

        {/* Progress */}
        {isUploading && (
          <div className="absolute inset-0 rounded-2xl bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-8">
            <span className="text-white/70 text-sm font-medium truncate max-w-[80%]">{currentFileName}</span>
            <div className="w-full max-w-xs h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-primary text-[10px] font-semibold tracking-widest uppercase">
                {uploadProgress < 100 ? 'Processingâ€¦' : 'Indexed âœ“'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Last Ingestion Summary */}
      {lastSummary && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Chunks Created', value: lastSummary.chunks, icon: 'splitscreen' },
            { label: 'Concepts', value: lastSummary.concepts, icon: 'category' },
            { label: 'Graph Nodes', value: lastSummary.nodes, icon: 'hub' },
          ].map((s) => (
            <div key={s.label} className="glass-panel rounded-xl p-4 flex flex-col gap-1">
              <span className="material-symbols-outlined text-primary/60 text-lg">{s.icon}</span>
              <span className="text-white font-bold text-lg">{s.value}</span>
              <span className="text-white/40 text-[10px] font-semibold uppercase tracking-widest">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* File List */}
      <div className="flex flex-col gap-2 flex-1 overflow-y-auto pr-1">
        {files.length === 0 && !isUploading && (
          <div className="text-center text-white/20 text-sm py-6">No files uploaded yet</div>
        )}
        {files.map((f, i) => (
          <div key={i} className="glass-panel flex items-center gap-4 p-4 rounded-xl hover:bg-white/[0.07] transition-all duration-200 group">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-emerald-400 text-lg">description</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/90 text-sm font-medium truncate group-hover:text-primary transition-colors">{f.name}</p>
              <p className="text-white/30 text-xs">{f.size}</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0">
              <span className="material-symbols-outlined text-emerald-400 text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              <span className="text-emerald-400 text-[10px] font-semibold tracking-widest uppercase">Indexed</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UploadPanel;
