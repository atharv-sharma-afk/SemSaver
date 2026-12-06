import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API_BASE } from '../api';
import MarkdownRenderer from './MarkdownRenderer';

const InlineSources = React.memo(({ sources, onOpenSidePanel }) => {
  const [open, setOpen] = useState(false);
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-200/80">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <span className="material-symbols-outlined text-base text-blue-600">
            library_books
          </span>
          <span>Sources / Retrieved Chunks ({sources.length})</span>
          <span className="material-symbols-outlined text-base text-slate-400">
            {open ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSidePanel(sources)}
          className="text-[11px] font-medium text-blue-600 hover:text-blue-700"
        >
          Open panel →
        </button>
      </div>

      {open && (
        <div className="mt-2.5 space-y-2">
          {sources.map((src, idx) => {
            const num = src.chunk_num ?? idx + 1;
            const scorePct =
              typeof src.score === 'number'
                ? `${Math.round(src.score * 100)}%`
                : null;
            return (
              <div
                key={`${num}-${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-blue-700">
                    [{num}] {src.title || 'Document'}
                    {src.page ? ` · Page ${src.page}` : ''}
                  </span>
                  {scorePct && (
                    <span className="text-slate-500">Similarity {scorePct}</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {src.content}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

const CompletedMessage = React.memo(({ msg, onOpenSidePanel }) => {
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-blue-600 text-white px-4 py-3 text-sm leading-relaxed">
          {msg.text}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="assistant-message" className="flex flex-col items-start">
      <div className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <MarkdownRenderer content={msg.text} />
        <InlineSources
          sources={msg.sources}
          onOpenSidePanel={onOpenSidePanel}
        />
      </div>
    </div>
  );
});

const MessageList = React.memo(({ messages, onOpenSidePanel }) => {
  return (
    <>
      {messages.map((msg) => (
        <CompletedMessage
          key={msg.id}
          msg={msg}
          onOpenSidePanel={onOpenSidePanel}
        />
      ))}
    </>
  );
});

const StreamingBubble = React.memo(({ text, isWaitingFirstToken }) => {
  return (
    <div
      data-testid="streaming-message"
      className="flex flex-col items-start"
    >
      <div className="w-full min-h-[132px] rounded-2xl border border-slate-200 bg-white px-5 py-4">
        {isWaitingFirstToken ? (
          <div className="space-y-2.5" aria-label="Generating response">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <span>Searching documents and generating answer...</span>
            </div>
            <div className="h-3 bg-slate-100 rounded w-5/6 animate-pulse" />
            <div className="h-3 bg-slate-100 rounded w-4/6 animate-pulse" />
            <div className="h-3 bg-slate-100 rounded w-3/6 animate-pulse" />
          </div>
        ) : (
          <div className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
            {text}
          </div>
        )}
      </div>
    </div>
  );
});

const ChatInput = React.memo(({ isStreaming, onSubmit }) => {
  const [inputText, setInputText] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isStreaming) return;
    setInputText('');
    onSubmit(trimmed);
  };

  return (
    <div className="shrink-0 border-t border-slate-200 bg-white px-6 py-4">
      <form onSubmit={handleFormSubmit} className="max-w-3xl mx-auto flex gap-2.5">
        <input
          data-testid="chat-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isStreaming}
          placeholder="Ask a question about your uploaded documents..."
          className="flex-1 h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors disabled:opacity-60"
        />
        <button
          data-testid="send-button"
          type="submit"
          disabled={!inputText.trim() || isStreaming}
          className="h-11 px-4 rounded-xl bg-blue-600 text-white text-sm font-medium inline-flex items-center gap-1.5 hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <span>{isStreaming ? 'Answering...' : 'Send'}</span>
          <span className="material-symbols-outlined text-base">send</span>
        </button>
      </form>
    </div>
  );
});

const ChatPanel = ({ onSourcesReady, onOpenSidePanel }) => {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaitingFirstToken, setIsWaitingFirstToken] = useState(false);
  const [streamingText, setStreamingText] = useState('');

  const scrollContainerRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const tokenBufferRef = useRef('');
  const accumulatedRef = useRef('');
  const flushTimerRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distance < 80;
  }, []);

  const scrollIfNearBottom = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  // Flush buffered tokens every ~50ms via requestAnimationFrame to prevent flicker
  const startFlushLoop = useCallback(() => {
    if (flushTimerRef.current) return;
    flushTimerRef.current = setInterval(() => {
      if (!tokenBufferRef.current) return;
      const chunk = tokenBufferRef.current;
      tokenBufferRef.current = '';
      accumulatedRef.current += chunk;
      const nextText = accumulatedRef.current;
      window.requestAnimationFrame(() => {
        setIsWaitingFirstToken(false);
        setStreamingText(nextText);
        scrollIfNearBottom();
      });
    }, 50);
  }, [scrollIfNearBottom]);

  const stopFlushLoop = useCallback(() => {
    if (flushTimerRef.current) {
      clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopFlushLoop();
  }, [stopFlushLoop]);

  const handleSend = useCallback(
    async (text) => {
      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
      };
      const recentHistory = messagesRef.current.slice(-4).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, userMsg]);
      isNearBottomRef.current = true;
      tokenBufferRef.current = '';
      accumulatedRef.current = '';
      setStreamingText('');
      setIsWaitingFirstToken(true);
      setIsStreaming(true);

      let meta = { sources: [], confidence: 0, graph_path: [] };
      let finalAnswer = '';

      startFlushLoop();

      try {
        const res = await fetch(`${API_BASE}/chat/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: text, history: recentHistory }),
        });

        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });

          const events = sseBuffer.split('\n\n');
          sseBuffer = events.pop() || '';

          for (const evt of events) {
            const line = evt.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;

            try {
              const payload = JSON.parse(jsonStr);
              if (payload.type === 'meta') {
                meta = {
                  sources: payload.sources || [],
                  confidence: payload.confidence ?? 0,
                  graph_path: payload.graph_path || [],
                };
                if (onSourcesReady && meta.sources.length > 0) {
                  onSourcesReady(meta.sources);
                }
              } else if (payload.type === 'token' && payload.text) {
                tokenBufferRef.current += payload.text;
              } else if (payload.type === 'done') {
                finalAnswer = payload.answer || '';
              }
            } catch {
              // Ignore malformed partial frame
            }
          }
        }
      } catch (err) {
        finalAnswer = 'Error connecting to AI engine. Please try again.';
      } finally {
        stopFlushLoop();
        const remaining = tokenBufferRef.current;
        tokenBufferRef.current = '';
        const completedText = (
          finalAnswer ||
          accumulatedRef.current + remaining ||
          "I couldn't find this in the uploaded document."
        ).trim();

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: completedText,
            sources: meta.sources,
            confidence: meta.confidence,
            graph_path: meta.graph_path,
          },
        ]);
        setStreamingText('');
        setIsWaitingFirstToken(false);
        setIsStreaming(false);
        window.requestAnimationFrame(scrollIfNearBottom);
      }
    },
    [onSourcesReady, scrollIfNearBottom, startFlushLoop, stopFlushLoop]
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        data-testid="chat-scroll-area"
        className="flex-1 overflow-y-auto px-6 py-6 streaming-container"
      >
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.length === 0 && !isStreaming ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center mt-8">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <span className="material-symbols-outlined text-xl">
                  description
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Ask your documents
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Upload a PDF, slide deck, or text file on the left, then ask a question. Answers are grounded strictly in your retrieved chunks.
              </p>
            </div>
          ) : (
            <MessageList
              messages={messages}
              onOpenSidePanel={onOpenSidePanel}
            />
          )}

          {isStreaming && (
            <StreamingBubble
              text={streamingText}
              isWaitingFirstToken={isWaitingFirstToken}
            />
          )}
        </div>
      </div>

      <ChatInput isStreaming={isStreaming} onSubmit={handleSend} />
    </div>
  );
};

export default ChatPanel;
