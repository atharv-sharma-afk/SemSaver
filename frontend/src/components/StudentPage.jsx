import React, { useState, useEffect, useRef } from 'react';

const SourcesSection = ({ sources }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="mt-6 bg-white/[0.04] border border-white/10 rounded-2xl p-5 shadow-inner transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06]">
      <div 
        className="flex items-center justify-between cursor-pointer group"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 group-hover:bg-primary/20 transition-colors">
            <span className="material-symbols-outlined text-[16px] text-primary/90">menu_book</span>
          </div>
          <span className="font-label-caps text-xs tracking-widest text-white font-bold drop-shadow-sm">Citations &amp; Sources</span>
        </div>
        <span className={`material-symbols-outlined text-white/50 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>expand_more</span>
      </div>

      <div className={`transition-all duration-500 overflow-hidden ${isExpanded ? 'max-h-[2000px] opacity-100 mt-6' : 'max-h-0 opacity-0 mt-0'}`}>
        {!sources || sources.length === 0 ? (
          <div className="p-4 rounded-xl border border-white/5 bg-black/20 flex items-center gap-3">
            <span className="material-symbols-outlined text-white/30 text-lg">info</span>
            <p className="text-white/50 text-sm font-medium">No sources available for this response</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sources.map((src, i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-black/40 hover:border-primary/30 transition-all duration-300 group/item">
                <span className="material-symbols-outlined text-primary/50 text-xl mt-0.5 group-hover/item:text-primary transition-colors">description</span>
                <div className="flex flex-col gap-1.5 flex-1">
                  <h4 className="text-white/90 font-semibold text-sm drop-shadow-sm leading-tight">
                    {src.title ? `[${src.title}${src.page ? ` — Slide ${src.page}` : ''}]` : 'Source unavailable'}
                  </h4>
                  <p className="text-white/50 text-xs leading-relaxed line-clamp-2 mt-1">
                    {src.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StudentPage = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello! I'm your SemSaver assistant. How can I help you today?",
      confidence: 1.0,
      sources: []
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingText]);

  const simulateStreaming = async (fullText, messageObj) => {
    setIsTyping(true);
    setStreamingText('');
    
    const words = fullText.split(' ');
    let currentText = '';
    
    for (let i = 0; i < words.length; i++) {
      currentText += (i === 0 ? '' : ' ') + words[i];
      setStreamingText(currentText);
      const delay = Math.max(20, 100 - (words.length / 5));
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    setMessages(prev => [...prev, { ...messageObj, text: fullText }]);
    setStreamingText('');
    setIsTyping(false);
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isTyping) return;
    
    const text = inputText;
    setInputText('');
    setMessages(prev => [...prev, { role: 'user', text }]);

    try {
      setIsTyping(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const response = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      const data = await response.json();
      
      const aiResponse = {
        role: 'assistant',
        text: data.answer,
        sources: data.sources || [],
        confidence: data.confidence || 0
      };

      await simulateStreaming(data.answer, aiResponse);
    } catch (error) {
      console.error('Chat Error:', error);
      const msg = error.name === 'AbortError'
        ? "Request timed out after 30s."
        : "Error connecting to the AI engine.";
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: `⚠️ ${msg}`,
        confidence: 0,
        sources: []
      }]);
      setIsTyping(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen relative flex flex-col items-center z-10 w-full">
      <div className="w-full max-w-4xl flex-1 px-8 py-24 flex flex-col gap-12 overflow-y-auto pb-48">
        {messages.map((msg, idx) => (
          msg.role === 'user' ? (
            <div key={idx} className="flex flex-col items-end w-full group animate-slide-up-fade">
              <div className="bg-white/5 border border-white/10 rounded-3xl rounded-tr-sm max-w-[80%] shadow-[0_8px_30px_rgba(0,0,0,0.3)] backdrop-blur-2xl transition-transform hover:-translate-y-0.5 duration-300 px-8 py-6">
                <p className="font-body-md text-white/95 leading-relaxed font-medium">{msg.text}</p>
              </div>
            </div>
          ) : (
            <div key={idx} className="flex flex-col items-start w-full animate-slide-up-fade">
              <div className="flex items-center gap-4 mb-4 ml-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center shadow-[0_0_10px_rgba(166,200,255,0.2)]">
                  <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                </div>
                <span className="font-label-caps text-primary tracking-widest uppercase text-[10px] opacity-80">SemSaver Intelligence</span>
              </div>
              <div className="w-full gradient-border-card rounded-3xl p-10 shadow-[0_16px_40px_rgba(0,0,0,0.4)] backdrop-blur-3xl">
                <div className="prose prose-invert max-w-none">
                  <p className="font-body-lg text-white/90 leading-loose font-light tracking-wide">
                    {msg.text}
                  </p>
                </div>
                {idx > 0 && (
                  <div className="mt-10 pt-8 border-t border-white/5 flex flex-col gap-6">
                    <div className="flex items-center justify-between gap-6 px-2">
                      <div className="flex items-center gap-2 text-primary/80">
                        <span className="material-symbols-outlined text-sm">verified_user</span>
                        <span className="font-label-caps text-[11px]">Confidence Level</span>
                      </div>
                      <div className="flex-1 h-1.5 bg-black/40 rounded-full overflow-hidden shadow-inner">
                        <div className="h-full bg-gradient-to-r from-primary/80 to-secondary/80 shadow-[0_0_12px_rgba(166,200,255,0.6)] rounded-full" style={{ width: `${Math.round(msg.confidence * 100)}%` }}></div>
                      </div>
                      <span className="font-label-caps text-primary text-[11px]">{Math.round(msg.confidence * 100)}%</span>
                    </div>
                    <SourcesSection sources={msg.sources} />
                  </div>
                )}
              </div>
            </div>
          )
        ))}
        
        {streamingText && (
          <div className="flex flex-col items-start w-full animate-slide-up-fade">
            <div className="flex items-center gap-4 mb-4 ml-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center shadow-[0_0_10px_rgba(166,200,255,0.2)]">
                <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
              </div>
              <span className="font-label-caps text-primary tracking-widest uppercase text-[10px] opacity-80">SemSaver Intelligence</span>
            </div>
            <div className="w-full gradient-border-card rounded-3xl p-10 shadow-[0_16px_40px_rgba(0,0,0,0.4)] backdrop-blur-3xl">
              <div className="prose prose-invert max-w-none">
                <p className="font-body-lg text-white/90 leading-loose font-light tracking-wide blinking-cursor">
                  {streamingText}
                </p>
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <div className="fixed bottom-0 md:left-72 left-0 right-0 p-8 flex justify-center bg-gradient-to-t from-[#05070a] via-[#05070a]/80 to-transparent z-40 pointer-events-none">
        <form onSubmit={handleSend} className="w-full max-w-3xl relative group pointer-events-auto animate-slide-up-fade" style={{ animationDelay: '0.7s' }}>
          <div className="relative rounded-full transition-all duration-500 focus-within:shadow-[0_0_60px_rgba(166,200,255,0.25)]">
            <input 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isTyping}
              className="w-full bg-slate-900/40 border border-white/10 rounded-full py-6 pl-10 pr-20 text-white placeholder:text-outline/50 focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300 shadow-[0_8px_40px_rgba(0,0,0,0.5)] backdrop-blur-[60px] outline-none" 
              placeholder="Ask a follow-up question..." 
              type="text" 
            />
            <button 
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className={`absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-gradient-to-r from-primary to-secondary text-background flex items-center justify-center transition-all duration-300 ${!inputText.trim() || isTyping ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-[0_0_30px_rgba(166,200,255,0.6)] hover:scale-110 active:scale-90'}`}
            >
              <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentPage;
