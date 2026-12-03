/**
 * Safe, zero-dependency Markdown renderer tailored for LLM translation & slang explanations.
 * - Always HTML-escapes raw text first (XSS-safe).
 * - Properly handles CJK punctuation and spaces inside **bold** (which strict CommonMark parsers often miss).
 * - Supports headings, standalone bold section titles, bullet/ordered lists, blockquotes,
 *   inline code, italic, fenced code blocks, and 💡 context callouts.
 */

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderInlineMarkdown(raw) {
  const escaped = escapeHtml(raw);
  const codeSlots = [];

  // 1. Protect inline `code` spans first
  let text = escaped.replace(/`([^`\n]+)`/g, (_m, code) => {
    const idx = codeSlots.length;
    codeSlots.push(`<code class="xf-md-code">${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // 2. Bold **...** (handles spaces & CJK/ASCII quotes inside delimiters cleanly)
  text = text.replace(/\*\*\s*([^\n*](?:[^\n*]*?[^\n*\s])?)\s*\*\*/g, '<strong>$1</strong>');

  // 3. Italic *...* (avoid matching stray multiplication spaces)
  text = text.replace(/(?<!\*)\*([^\s*\n](?:[^\n*]*?[^\s*\n])?)\*(?!\*)/g, '<em>$1</em>');

  // 4. Restore protected inline code spans
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => codeSlots[Number(i)] || '');

  return text;
}

/**
 * Render LLM output Markdown into safe semantic HTML.
 * @param {string} markdown
 * @returns {string}
 */
export function renderSafeMarkdown(markdown) {
  const normalized = String(markdown || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';

  const lines = normalized.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block ```
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push(`<pre class="xf-md-pre"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // ATX heading (# / ## / ### / ####)
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(`<div class="xf-md-h">${renderInlineMarkdown(headingMatch[1])}</div>`);
      i += 1;
      continue;
    }

    // Standalone bold title line (e.g. "**一句话概括**" or "**梗与潜台词**")
    const boldTitleMatch = trimmed.match(/^\*\*\s*([^\n*]+?)\s*\*\*$/);
    if (boldTitleMatch && lines.length > 1) {
      blocks.push(`<div class="xf-md-h">${renderInlineMarkdown(boldTitleMatch[1])}</div>`);
      i += 1;
      continue;
    }

    // Context note callout (💡 语境注：... / 💡 语境补充：...)
    if (trimmed.startsWith('💡')) {
      const calloutLines = [trimmed];
      i += 1;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|```|\*\*\s*[^\n*]+?\s*\*\*$)/.test(lines[i].trim())
      ) {
        calloutLines.push(lines[i].trim());
        i += 1;
      }
      blocks.push(
        `<div class="xf-md-callout">${calloutLines.map(renderInlineMarkdown).join('<br>')}</div>`
      );
      continue;
    }

    // Blockquote (> ...)
    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        `<blockquote class="xf-md-quote">${quoteLines.map(renderInlineMarkdown).join('<br>')}</blockquote>`
      );
      continue;
    }

    // Unordered list (- ... / * ... / • ...)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*•]\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push(`<ul class="xf-md-list">${items.join('')}</ul>`);
      continue;
    }

    // Ordered list (1. ... / 1) ...)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+[.)]\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push(`<ol class="xf-md-list">${items.join('')}</ol>`);
      continue;
    }

    // Regular paragraph (merge consecutive plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|```|💡|\*\*\s*[^\n*]+?\s*\*\*$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push(`<p class="xf-md-p">${paraLines.map(renderInlineMarkdown).join('<br>')}</p>`);
  }

  return blocks.join('');
}
