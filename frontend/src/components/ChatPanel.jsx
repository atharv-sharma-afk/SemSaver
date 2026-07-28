import React, { useState, useEffect, useRef } from 'react';

// â”€â”€ Sources collapsible â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SourcesSection = ({ sources }) => {
  const [open, setOpen] = useState(false);
  if (!sources || sources.length === 0) return null;
  return (
    <div className="mt-5 border-t border-white/5 pt-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-white/50 hover:text-white/80 transition-colors text-xs font-semibold tracking-widest uppercase"
      >
        <span className="material-symbols-outlined text-sm text-primary/60">menu_book</span>
        Citations & Sources
        <span className={`material-symbols-outlined text-sm transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>expand_more</span>
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-2">
          {sources.map((src, i) => (
            <div key={i} className="flex gap-3 p-3 rounded-xl bg-black/20 border border-white/5 hover:border-primary/20 transition-all duration-200">
              <span className="material-symbols-outlined text-primary/40 text-base mt-0.5 shrink-0">description</span>
              <div className="min-w-0">
                <p className="text-white/80 text-xs font-semibold leading-tight truncate">
                  {src.title ? `${src.title}${src.page ? ` â€” p.${src.page}` : ''}` : 'Source'}
                </p>
                <p className="text-white/40 text-xs leading-relaxed mt-1 line-clamp-2">{src.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// â”€â”€ Graph Path pill list â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const GraphPath = ({ path }) => {
  if (!path || path.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-1.5">
      <span className="material-symbols-outlined text-secondary/60 text-sm">account_tree</span>
      {path.map((node, i) => (
        <React.Fragment key={i}>
          <span className="px-2 py-0.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary/80 text-[10px] font-semibold">
            {node}
          </span>
          {i < path.length - 1 && <span className="text-white/20 text-xs">â†’</span>}
        </React.Fragment>
      ))}
    </div>
  );
};

// â”€â”€ Main ChatPanel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const ChatPanel = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello! Upload your course materials and ask me anything â€” I'll answer strictly from your documents.",
      confidence: 1.0,
      sources: [],
      graph_path: [],
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  const simulateStreaming = async (fullText, msgObj) => {
    setStreamingText('');
    const words = fullText.split(' ');
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      cur += (i === 0 ? '' : ' ') + words[i];
      setStreamingText(cur);
      const delay = Math.max(18, 90 - words.length / 6);
      await new Promise(r => setTimeout(r, delay));
    }
    setMessages(prev => [...prev, { ...msgObj, text: fullText }]);
    setStreamingText('');
    setIsTyping(false);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || isTyping) return;
    const text = inputText.trim();
    setInputText('');
    setMessages(prev => [...prev, { role: 'user', text }]);

    try {
      setIsTyping(true);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      const res = await fetch('http://localhost:8001/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      await simulateStreaming(data.answer, {
        role: 'assistant',
        text: '',
        sources: data.sources || [],
        confidence: data.confidence ?? 0,
        graph_path: data.graph_path || [],
      });
    } catch (err) {
      const msg = err.name === 'AbortError' ? 'Request timed out.' : 'Error connecting to AI engine.';
      setMessages(prev => [...prev, { role: 'assistant', text: `âš ï¸ ${msg}`, confidence: 0, sources: [], graph_path: [] }]);
      setIsTyping(false);
    }
  };

  const AssistantBubble = ({ msg, streaming = false }) => (
    <div className="flex flex-col items-start w-full animate-slide-up-fade">
      <div className="flex items-center gap-2 mb-3 ml-1">
        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
        </div>
        <span className="text-primary/70 text-[10px] font-semibold tracking-widest uppercase">SemSaver Intelligence</span>
      </div>
      <div className="gradient-border-card rounded-2xl p-6 w-full shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-3xl">
        <p className={`text-white/90 leading-loose text-sm font-light ${streaming ? 'blinking-cursor' : ''}`}>
          {streaming ? streaming : msg.text}
        </p>
        {!streaming && msg.role === 'assistant' && (
          <>
            {/* Confidence bar */}
            {typeof msg.confidence === 'number' && (
              <div className="mt-5 pt-4 border-t border-white/5 flex items-center gap-3">
                <span className="material-symbols-outlined text-primary/60 text-sm">verified_user</span>
                <span className="text-white/40 text-[10px] font-semibold tracking-widest uppercase shrink-0">Confidence</span>
                <div className="flex-1 h-1 bg-black/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary/80 to-secondary/80 rounded-full"
                    style={{ width: `${Math.round(msg.confidence * 100)}%` }}
                  />
                </div>
                <span className="text-primary text-[10px] font-bold shrink-0">{Math.round(msg.confidence * 100)}%</span>
              </div>
            )}
            <GraphPath path={msg.graph_path} />
            <SourcesSection sources={msg.sources} />
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="shrink-0 pb-4 border-b border-white/5">
        <span className="text-[10px] font-semibold tracking-[0.2em] text-primary/70 uppercase block mb-1">Section 02</span>
        <h2 className="text-2xl font-bold text-white tracking-tight">Research Chat</h2>
        <p className="text-white/40 text-sm mt-1">Ask questions about your uploaded materials</p>
      </div>

      {/* Message thread */}
      <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-8 pr-1">
        {messages.map((msg, i) =>
          msg.role === 'user' ? (
            <div key={i} className="flex justify-end animate-slide-up-fade">
              <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tr-sm max-w-[85%] px-5 py-4 backdrop-blur-xl">
                <p className="text-white/90 text-sm font-medium leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ) : (
            <AssistantBubble key={i} msg={msg} />
          )
        )}

        {/* Streaming bubble */}
        {streamingText && <AssistantBubble msg={{}} streaming={streamingText} />}

        {/* Thinking indicator */}
        {isTyping && !streamingText && (
          <div className="flex items-center gap-2 ml-1">
            <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            </div>
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 pt-4 border-t border-white/5">
        <form onSubmit={handleSend} className="relative">
          <input
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            disabled={isTyping}
            placeholder="Ask anything about your course materialsâ€¦"
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-5 pr-16 text-white placeholder:text-white/25 focus:ring-1 focus:ring-primary/50 focus:border-primary/40 outline-none transition-all duration-300 text-sm"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className={`absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary text-background flex items-center justify-center transition-all duration-200 ${
              !inputText.trim() || isTyping ? 'opacity-30 cursor-not-allowed' : 'hover:scale-110 hover:shadow-[0_0_20px_rgba(166,200,255,0.5)] active:scale-95'
            }`}
          >
            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatPanel;
