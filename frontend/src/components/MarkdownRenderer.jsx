import React from 'react';

function renderInline(text) {
  // Split on inline code `...` and bold **...**
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[13px] border border-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const MarkdownRenderer = React.memo(({ content }) => {
  if (!content) return null;

  // Split out fenced code blocks ```lang ... ```
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline > -1 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline > -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <pre
              key={segIdx}
              className="rounded-lg bg-slate-900 text-slate-100 p-3.5 overflow-x-auto text-xs font-mono leading-relaxed border border-slate-800"
            >
              {lang && (
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5 select-none">
                  {lang}
                </div>
              )}
              <code>{code.trimEnd()}</code>
            </pre>
          );
        }

        const lines = segment.split('\n');
        const blocks = [];
        let listItems = [];
        let listType = null; // 'ul' | 'ol'

        const flushList = (keyPrefix) => {
          if (listItems.length === 0) return;
          if (listType === 'ol') {
            blocks.push(
              <ol
                key={`${keyPrefix}-ol-${blocks.length}`}
                className="list-decimal pl-5 space-y-1 text-slate-700"
              >
                {listItems.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ol>
            );
          } else {
            blocks.push(
              <ul
                key={`${keyPrefix}-ul-${blocks.length}`}
                className="list-disc pl-5 space-y-1 text-slate-700"
              >
                {listItems.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          }
          listItems = [];
          listType = null;
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(`${segIdx}-${lineIdx}`);
            return;
          }

          const ulMatch = line.match(/^[-*•]\s+(.*)$/);
          const olMatch = line.match(/^\d+\.\s+(.*)$/);

          if (ulMatch) {
            if (listType === 'ol') flushList(`${segIdx}-${lineIdx}`);
            listType = 'ul';
            listItems.push(ulMatch[1]);
            return;
          }
          if (olMatch) {
            if (listType === 'ul') flushList(`${segIdx}-${lineIdx}`);
            listType = 'ol';
            listItems.push(olMatch[1]);
            return;
          }

          flushList(`${segIdx}-${lineIdx}`);

          const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
          if (headingMatch) {
            blocks.push(
              <h4
                key={`${segIdx}-h-${lineIdx}`}
                className="font-semibold text-slate-900 pt-1"
              >
                {renderInline(headingMatch[2])}
              </h4>
            );
            return;
          }

          blocks.push(
            <p key={`${segIdx}-p-${lineIdx}`} className="text-slate-700">
              {renderInline(line)}
            </p>
          );
        });

        flushList(`${segIdx}-end`);
        return <React.Fragment key={segIdx}>{blocks}</React.Fragment>;
      })}
    </div>
  );
});

export default MarkdownRenderer;
