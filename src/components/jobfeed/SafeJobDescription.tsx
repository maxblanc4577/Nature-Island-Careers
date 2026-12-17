import React from 'react';
import { sanitizeApplyUrl, sanitizeJobHtml } from '../../utils/jobfeedSanitizer';

interface SafeNode {
  tag: string;
  href?: string;
  children: Array<SafeNode | string>;
}

/**
 * Pure React parser for sanitized HTML snippets so untrusted feed descriptions
 * are rendered into real React elements without ever calling dangerouslySetInnerHTML.
 */
function parseSanitizedNodes(sanitizedHtml: string): Array<SafeNode | string> {
  const tokens = sanitizedHtml.split(/(<[^>]+>)/g).filter((t) => t.length > 0);
  const rootChildren: Array<SafeNode | string> = [];
  const stack: SafeNode[] = [{ tag: 'root', children: rootChildren }];

  const decodeEntities = (txt: string) =>
    txt
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');

  for (const token of tokens) {
    if (!token.startsWith('<')) {
      stack[stack.length - 1].children.push(decodeEntities(token));
      continue;
    }

    const closeMatch = token.match(/^<\s*\/\s*([a-zA-Z0-9]+)\s*>$/);
    if (closeMatch) {
      const closeTag = closeMatch[1].toLowerCase();
      if (stack.length > 1 && stack[stack.length - 1].tag === closeTag) {
        stack.pop();
      }
      continue;
    }

    const openMatch = token.match(/^<\s*([a-zA-Z0-9]+)([^>]*)\/?\s*>$/);
    if (!openMatch) continue;
    const tag = openMatch[1].toLowerCase();
    const attrs = openMatch[2] || '';

    if (tag === 'br') {
      stack[stack.length - 1].children.push({ tag: 'br', children: [] });
      continue;
    }

    const node: SafeNode = { tag, children: [] };
    if (tag === 'a') {
      const hrefMatch = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const safe = sanitizeApplyUrl(hrefMatch?.[1] || hrefMatch?.[2] || '');
      if (safe) node.href = safe;
    }
    stack[stack.length - 1].children.push(node);
    if (!token.endsWith('/>')) {
      stack.push(node);
    }
  }

  return rootChildren;
}

function renderNodes(nodes: Array<SafeNode | string>, keyPrefix: string): React.ReactNode[] {
  return nodes.map((item, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (typeof item === 'string') return item;
    const children = renderNodes(item.children, key);

    switch (item.tag) {
      case 'p':
        return (
          <p key={key} className="mb-2 last:mb-0 leading-relaxed">
            {children}
          </p>
        );
      case 'br':
        return <br key={key} />;
      case 'ul':
        return (
          <ul key={key} className="list-disc pl-5 mb-2 space-y-1">
            {children}
          </ul>
        );
      case 'ol':
        return (
          <ol key={key} className="list-decimal pl-5 mb-2 space-y-1">
            {children}
          </ol>
        );
      case 'li':
        return <li key={key}>{children}</li>;
      case 'b':
      case 'strong':
        return (
          <strong key={key} className="font-semibold">
            {children}
          </strong>
        );
      case 'i':
      case 'em':
        return (
          <em key={key} className="italic">
            {children}
          </em>
        );
      case 'u':
        return (
          <u key={key} className="underline">
            {children}
          </u>
        );
      case 'h2':
      case 'h3':
      case 'h4':
        return (
          <h4 key={key} className="font-bold text-slate-900 dark:text-slate-100 mt-2 mb-1">
            {children}
          </h4>
        );
      case 'code':
        return (
          <code
            key={key}
            className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-xs"
          >
            {children}
          </code>
        );
      case 'a':
        if (item.href && /^https?:\/\//i.test(item.href)) {
          return (
            <a
              key={key}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-700 dark:text-blue-400 underline hover:opacity-80"
            >
              {children}
            </a>
          );
        }
        return <span key={key}>{children}</span>;
      default:
        return <span key={key}>{children}</span>;
    }
  });
}

export const SafeJobDescription: React.FC<{ html: string; className?: string }> = ({
  html,
  className = 'text-sm text-slate-700 dark:text-slate-300',
}) => {
  const sanitized = sanitizeJobHtml(html);
  if (!sanitized) {
    return (
      <p className="text-xs italic text-slate-500 dark:text-slate-400">
        No detailed description provided by source.
      </p>
    );
  }
  const nodes = parseSanitizedNodes(sanitized);
  return <div className={className}>{renderNodes(nodes, 'desc')}</div>;
};
