'use client';

import React, { useState } from 'react';
import { Copy, Check, Eye, Code2 } from 'lucide-react';

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);
  const langLower = (language || '').toLowerCase();
  const isPreviewable = langLower === 'html' || langLower === 'svg';
  const [tab, setTab] = useState(isPreviewable ? 'preview' : 'code');

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const buildSrcDoc = () => {
    if (langLower === 'svg') {
      return `<!DOCTYPE html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#ffffff;font-family:system-ui,sans-serif;">${code}</body></html>`;
    }
    return code;
  };

  return (
    <div className="my-3 rounded-2xl overflow-hidden border-2 border-[#2a3d32] bg-[#101813] text-[#eef5ef]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#17231c] border-b border-[#25362c] text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span className="uppercase tracking-wider text-[#89e219] font-bold">
            {language || 'code'}
          </span>

          {isPreviewable && (
            <div className="flex items-center gap-1 bg-black/30 p-0.5 rounded-lg ml-1">
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md transition ${
                  tab === 'preview' ? 'bg-[#58cc02] text-white font-bold' : 'text-gray-300 hover:text-white'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('code')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md transition ${
                  tab === 'code' ? 'bg-white/20 text-white font-bold' : 'text-gray-300 hover:text-white'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Code</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
        >
          {copied ? <Check className="w-3 h-3 text-[#58cc02]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {isPreviewable && tab === 'preview' ? (
        <div className="bg-white">
          <iframe
            title="Live Artifact Preview"
            sandbox="allow-scripts"
            srcDoc={buildSrcDoc()}
            className="w-full h-72 border-0"
          />
        </div>
      ) : (
        <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}

function renderInline(text) {
  const tokens = text.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-duo-blueDark dark:text-duo-blue underline font-semibold hover:opacity-80"
        >
          {linkMatch[1]}
        </a>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-surface-muted-light dark:bg-surface-muted-dark border border-border-subtle-light dark:border-border-subtle-dark font-mono text-[12px] text-duo-greenDark dark:text-duo-green"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-bold text-ink-primary-light dark:text-ink-primary-dark">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderTextBlock(block, blockIdx) {
  const lines = block.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('-')) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (r) =>
        r
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());
      const headers = parseRow(tableLines[0]);
      const rows = tableLines.slice(2).map(parseRow);
      elements.push(
        <div key={`tbl-${blockIdx}-${i}`} className="my-3 overflow-x-auto rounded-xl border-2 border-border-subtle-light dark:border-border-subtle-dark">
          <table className="w-full text-xs text-left">
            <thead className="bg-surface-muted-light dark:bg-surface-muted-dark font-display font-extrabold">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 border-b border-border-subtle-light dark:border-border-subtle-dark">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle-light dark:divide-border-subtle-dark">
              {rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${blockIdx}-${i}`} className="font-display font-extrabold text-sm mt-3 mb-1 text-ink-primary-light dark:text-ink-primary-dark">
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${blockIdx}-${i}`} className="font-display font-black text-base mt-3.5 mb-1.5 text-ink-primary-light dark:text-ink-primary-dark">
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${blockIdx}-${i}`} className="font-display font-black text-lg mt-4 mb-2 text-ink-primary-light dark:text-ink-primary-dark">
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${blockIdx}-${i}`}
          className="my-2 pl-3 py-1 border-l-4 border-duo-green bg-duo-greenTint/40 dark:bg-duo-greenTintDark/40 rounded-r-xl text-xs italic text-ink-secondary-light dark:text-ink-secondary-dark"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <ul key={`ul-${blockIdx}-${i}`} className="my-2 space-y-1.5 pl-4 list-disc marker:text-duo-green">
          {items.map((item, li) => (
            <li key={li} className="text-sm leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${blockIdx}-${i}`} className="my-2 space-y-1.5 pl-5 list-decimal marker:font-bold marker:text-duo-greenDark dark:marker:text-duo-green">
          {items.map((item, li) => (
            <li key={li} className="text-sm leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    elements.push(
      <p key={`p-${blockIdx}-${i}`} className="text-sm leading-relaxed my-1.5">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return elements;
}

export default function MarkdownMessage({ content = '' }) {
  const segments = content.split(/(```[\w-]*\n[\s\S]*?```)/g);

  return (
    <div className="space-y-1 text-ink-primary-light dark:text-ink-primary-dark break-words">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const firstNewline = seg.indexOf('\n');
          const language = firstNewline !== -1 ? seg.slice(3, firstNewline).trim() : '';
          const code = firstNewline !== -1 ? seg.slice(firstNewline + 1, -3) : seg.slice(3, -3);
          return <CodeBlock key={idx} language={language} code={code.replace(/\n$/, '')} />;
        }
        return <div key={idx}>{renderTextBlock(seg, idx)}</div>;
      })}
    </div>
  );
}
