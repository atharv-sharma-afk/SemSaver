import React, { useState } from 'react';

const ProfessorPage = () => {
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFileName, setCurrentFileName] = useState('');

  const onDrop = (e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      handleUpload(droppedFiles[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files.length > 0) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleUpload = async (file) => {
    setIsUploading(true);
    setCurrentFileName(file.name);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('files', file);

    try {
      const interval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(interval);
      setUploadProgress(100);

      if (!response.ok) throw new Error('Upload failed');
      
      setFiles(prev => [
        { 
          name: file.name, 
          size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`, 
          status: 'Indexed' 
        },
        ...prev
      ]);
    } catch (error) {
      console.error('Upload Error:', error);
      alert('Failed to upload file.');
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 1000);
    }
  };

  return (
    <div className="flex-1 p-6 lg:p-10 pt-24 max-w-7xl mx-auto w-full z-10 relative">
      <div className="text-center space-y-4 mb-16">
        <h2 className="font-headline-lg text-4xl text-transparent bg-clip-text bg-gradient-to-r from-white via-primary to-tertiary tracking-tight drop-shadow-sm font-semibold">Institutional Knowledge Upload</h2>
        <p className="text-on-surface-variant font-body-lg max-w-xl mx-auto">
          Securely index lecture materials, syllabi, and research papers for AI-assisted synthesis.
        </p>
      </div>

      <section className="group mb-16">
        <div 
          className="glass-panel relative rounded-3xl p-16 border border-dashed border-white/20 transition-all duration-500 hover:border-primary/50 hover:bg-white/5 hover:shadow-2xl hover:shadow-primary/10 flex flex-col items-center justify-center text-center cursor-pointer glow-border overflow-hidden hover:-translate-y-1 backdrop-blur-xl"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="w-28 h-28 mb-8 rounded-2xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-500 border border-white/10 group-hover:border-primary/30 shadow-lg group-hover:shadow-primary/20">
            <span className="material-symbols-outlined text-6xl text-primary/70 group-hover:text-primary transition-colors duration-500">cloud_upload</span>
          </div>
          <div className="space-y-3 relative z-10">
            <p className="font-headline-md text-2xl text-white drop-shadow-md">Drag &amp; drop files here</p>
            <p className="text-on-surface-variant font-body-md relative">
              <input 
                type="file" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                onChange={handleFileSelect}
                accept=".pdf,.docx,.txt,.pptx"
              />
              or <span className="text-tertiary hover:text-white hover:underline transition-all cursor-pointer">browse your local archives</span>
            </p>
          </div>
          <div className="mt-10 flex items-center gap-6 text-[11px] font-label-caps text-on-surface-variant tracking-widest uppercase relative z-10">
            <span className="px-2 py-1 rounded bg-white/5 border border-white/5">PDF</span>
            <div className="w-1 h-1 rounded-full bg-white/20"></div>
            <span className="px-2 py-1 rounded bg-white/5 border border-white/5">PPTX</span>
            <div className="w-1 h-1 rounded-full bg-white/20"></div>
            <span className="px-2 py-1 rounded bg-white/5 border border-white/5">DOCX</span>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xs text-on-surface-variant tracking-widest uppercase flex items-center gap-2 font-label-caps">
            <span className="w-2 h-2 rounded-full bg-primary/50"></span>
            Recent Uploads
          </h3>
          <span className="text-[11px] text-on-surface-variant font-body-md bg-white/5 px-3 py-1 rounded-full border border-white/5">{files.length} total files</span>
        </div>
        
        <div className="gap-y-5 flex flex-col">
          {isUploading && (
            <div className="glass-panel flex items-center justify-between p-5 rounded-2xl transition-all duration-300">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner">
                  <span className="material-symbols-outlined text-xl">upload_file</span>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-white">{currentFileName}</h4>
                  <div className="w-32 h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${uploadProgress}%` }}></div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/30 shadow-sm shadow-primary/10">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
                <span className="text-[10px] font-label-caps text-primary uppercase tracking-widest">Processing</span>
              </div>
            </div>
          )}

          {files.map((file, idx) => (
            <div key={idx} className="glass-panel flex items-center justify-between p-5 rounded-2xl transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/20 group hover:shadow-primary/5">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-inner group-hover:bg-emerald-500/20 transition-colors">
                  <span className="material-symbols-outlined text-xl">description</span>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-white group-hover:text-primary transition-colors">{file.name}</h4>
                  <p className="text-[11px] text-on-surface-variant mt-1">{file.size}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-tertiary/10 border border-tertiary/30 shadow-sm shadow-tertiary/10">
                <span className="material-symbols-outlined text-[14px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                <span className="text-[10px] font-label-caps text-tertiary uppercase tracking-widest">Indexed</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default ProfessorPage;
