(() => {
  // Prevent duplicate injection
  if (window.__XFLUENT_CONTENT_INITIALIZED__) return;
  window.__XFLUENT_CONTENT_INITIALIZED__ = true;

  const STYLES = [
    { id: 'natural', label: '地道' },
    { id: 'x_native', label: 'X网感' },
    { id: 'precise', label: '专业' },
  ];

  const DEFAULT_LOCAL_SETTINGS = {
    enabled: true,
    triggerMode: 'icon', // 'icon' | 'auto' | 'shortcut'
    style: 'natural',
    xContextEnhancement: true,
    disabledHosts: [],
    minSelectionLength: 1,
    maxSelectionLength: 4000,
  };

  let settings = { ...DEFAULT_LOCAL_SETTINGS };
  let hostEl = null;
  let shadow = null;
  let triggerBtn = null;
  let cardEl = null;

  // Current active state
  let currentSelection = null; // { text, rect, tweetContext, authorHandle }
  let currentPort = null;
  let currentTextOutput = '';
  let currentDirection = null; // 'zh-to-en' | 'en-to-zh'
  let currentStyle = 'natural';
  let currentExplainOnly = false;
  let isStreaming = false;
  let selectionTimer = null;
  let lastMousePos = { x: 0, y: 0 };
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  let cardPinnedPosition = false;

  // ---------- Helpers ----------

  function isXHostname(hostname) {
    const h = String(hostname || '').toLowerCase();
    return h === 'x.com' || h.endsWith('.x.com') || h === 'twitter.com' || h.endsWith('.twitter.com');
  }

  function isSiteDisabled() {
    if (!settings.enabled) return true;
    const host = window.location.hostname.toLowerCase();
    const list = Array.isArray(settings.disabledHosts) ? settings.disabledHosts : [];
    return list.some((h) => String(h || '').toLowerCase() === host);
  }

  function detectPageTheme() {
    try {
      const bg = getComputedStyle(document.body || document.documentElement).backgroundColor;
      const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (m) {
        const a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (a > 0.1) {
          const r = parseInt(m[1], 10);
          const g = parseInt(m[2], 10);
          const b = parseInt(m[3], 10);
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (luma < 28) return 'lightsout'; // X pure black / deep dark
          if (luma < 120) return 'dim'; // X dim dark blue-gray
          return 'light';
        }
      }
    } catch {
      // ignore
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'lightsout'
      : 'light';
  }

  /**
   * Extract surrounding tweet context & author handle when selecting inside X (Twitter).
   * Handles regular tweets and quoted tweets cleanly.
   */
  function extractXContext(selection) {
    if (!isXHostname(window.location.hostname)) {
      return { tweetContext: '', authorHandle: '' };
    }
    try {
      const anchor = selection?.anchorNode;
      const el = anchor?.nodeType === Node.ELEMENT_NODE ? anchor : anchor?.parentElement;
      if (!el) return { tweetContext: '', authorHandle: '' };

      // Closest tweetText block (handles quoted tweets accurately)
      const directTweetText = el.closest('[data-testid="tweetText"]');
      const article = el.closest('article[data-testid="tweet"]');

      let tweetContext = '';
      if (directTweetText) {
        tweetContext = (directTweetText.innerText || '').trim();
      } else if (article) {
        const textNode = article.querySelector('[data-testid="tweetText"]');
        if (textNode) {
          tweetContext = (textNode.innerText || '').trim();
        }
      }

      let authorHandle = '';
      if (article) {
        const userNameBlock = article.querySelector('[data-testid="User-Name"]');
        if (userNameBlock) {
          const match = (userNameBlock.innerText || '').match(/@[A-Za-z0-9_]+/);
          if (match) authorHandle = match[0];
        }
      }

      return { tweetContext, authorHandle };
    } catch {
      return { tweetContext: '', authorHandle: '' };
    }
  }

  /**
   * Find the outermost contiguous contenteditable root containing a node.
   */
  function findEditableRoot(node) {
    let el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    if (!el || !el.isContentEditable) return null;
    while (el.parentElement && el.parentElement.isContentEditable) {
      el = el.parentElement;
    }
    return el;
  }

  /**
   * Safe zero-dependency Markdown renderer (HTML-escapes first, handles CJK bold/code/lists/callouts).
   */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderInlineMarkdown(raw) {
    const escaped = escapeHtml(raw);
    const codeSlots = [];

    let text = escaped.replace(/`([^`\n]+)`/g, (_m, code) => {
      const idx = codeSlots.length;
      codeSlots.push(`<code class="xf-md-code">${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    text = text.replace(/\*\*\s*([^\n*](?:[^\n*]*?[^\n*\s])?)\s*\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(?<!\*)\*([^\s*\n](?:[^\n*]*?[^\s*\n])?)\*(?!\*)/g, '<em>$1</em>');
    text = text.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeSlots[Number(idx)] || '');

    return text;
  }

  function renderSafeMarkdown(markdown) {
    const normalized = String(markdown || '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return '';

    const lines = normalized.split('\n');
    const blocks = [];
    let i = 0;

    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (!trimmed) {
        i += 1;
        continue;
      }

      if (trimmed.startsWith('```')) {
        const codeLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) i += 1;
        blocks.push(`<pre class="xf-md-pre"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        continue;
      }

      const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
      if (headingMatch) {
        blocks.push(`<div class="xf-md-h">${renderInlineMarkdown(headingMatch[1])}</div>`);
        i += 1;
        continue;
      }

      const boldTitleMatch = trimmed.match(/^\*\*\s*([^\n*]+?)\s*\*\*$/);
      if (boldTitleMatch && lines.length > 1) {
        blocks.push(`<div class="xf-md-h">${renderInlineMarkdown(boldTitleMatch[1])}</div>`);
        i += 1;
        continue;
      }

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

      if (/^[-*•]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
          items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*•]\s+/, ''))}</li>`);
          i += 1;
        }
        blocks.push(`<ul class="xf-md-list">${items.join('')}</ul>`);
        continue;
      }

      if (/^\d+[.)]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
          items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+[.)]\s+/, ''))}</li>`);
          i += 1;
        }
        blocks.push(`<ol class="xf-md-list">${items.join('')}</ol>`);
        continue;
      }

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

  /**
   * Strip optional trailing slang/context note before inserting replacement text.
   */
  function stripSlangNote(text) {
    return String(text || '')
      .replace(/\n{1,2}💡\s*语境(?:注|补充)[：:][\s\S]*$/u, '')
      .trim();
  }

  /**
   * Preserve accidental leading/trailing whitespace from original selection.
   */
  function preserveSurroundingWhitespace(rawSelected, replacement) {
    const raw = String(rawSelected || '');
    const lead = (raw.match(/^\s+/) || [''])[0];
    const trail = (raw.match(/\s+$/) || [''])[0];
    return lead + String(replacement || '').trim() + trail;
  }

  /**
   * Replace the captured selection in an input/textarea, contenteditable (incl. X Draft.js composer),
   * or read-only webpage node.
   * @returns {boolean} true if replacement succeeded
   */
  function replaceSelectionTarget(target, rawReplacement) {
    if (!target) return false;
    const cleaned = stripSlangNote(rawReplacement);
    if (!cleaned) return false;
    const replacement = preserveSurroundingWhitespace(target.rawText, cleaned);

    try {
      // 1. Native <textarea> or <input>
      if (target.kind === 'input' && target.element && target.element.isConnected) {
        const el = target.element;
        if (el.disabled || el.readOnly) return false;

        let { start, end } = target;
        // Verify bounds still match original selection; if shifted, try active selection
        if (el.value.slice(start, end) !== target.rawText) {
          if (
            typeof el.selectionStart === 'number' &&
            typeof el.selectionEnd === 'number' &&
            el.selectionEnd > el.selectionStart
          ) {
            start = el.selectionStart;
            end = el.selectionEnd;
          } else {
            return false;
          }
        }

        el.focus({ preventScroll: true });
        el.setSelectionRange(start, end);

        const beforeVal = el.value;
        let execOk = false;
        try {
          execOk = document.execCommand('insertText', false, replacement);
        } catch {
          execOk = false;
        }

        if (!execOk || el.value === beforeVal) {
          const proto =
            el.tagName === 'TEXTAREA'
              ? window.HTMLTextAreaElement.prototype
              : window.HTMLInputElement.prototype;
          const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
          const nextVal = beforeVal.slice(0, start) + replacement + beforeVal.slice(end);
          if (nativeSetter) {
            nativeSetter.call(el, nextVal);
          } else {
            el.value = nextVal;
          }
          const caret = start + replacement.length;
          el.setSelectionRange(caret, caret);
          el.dispatchEvent(
            new InputEvent('input', {
              bubbles: true,
              cancelable: false,
              inputType: 'insertText',
              data: replacement,
            })
          );
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return true;
      }

      // 2. ContentEditable editors (X.com Draft.js composer, Lexical, ProseMirror, Gmail, etc.)
      if (target.kind === 'contenteditable' && target.root && target.root.isConnected) {
        const root = target.root;
        root.focus({ preventScroll: true });

        const sel = window.getSelection();
        if (!sel) return false;

        // Check whether live selection is already inside root and matches; otherwise restore saved Range
        const liveInRoot =
          sel.rangeCount > 0 &&
          root.contains(sel.anchorNode) &&
          sel.toString() === target.rawText;

        if (!liveInRoot) {
          if (
            !target.range ||
            !target.range.startContainer?.isConnected ||
            !target.range.endContainer?.isConnected
          ) {
            return false;
          }
          sel.removeAllRanges();
          sel.addRange(target.range.cloneRange());
        }

        const beforeInnerText = root.innerText;

        // Strategy A: Synthetic ClipboardEvent('paste') — cleanly handled by Draft.js on X.com,
        // Slate, Lexical, etc., updating React state, undo stack, and X's character counter ring.
        let handledByPaste = false;
        try {
          const dt = new DataTransfer();
          dt.setData('text/plain', replacement);
          const pasteEvt = new ClipboardEvent('paste', {
            bubbles: true,
            cancelable: true,
            clipboardData: dt,
          });
          const dispatchTarget =
            (sel.anchorNode?.nodeType === Node.ELEMENT_NODE
              ? sel.anchorNode
              : sel.anchorNode?.parentElement) || root;
          dispatchTarget.dispatchEvent(pasteEvt);
          if (pasteEvt.defaultPrevented) {
            handledByPaste = true;
          }
        } catch {
          handledByPaste = false;
        }

        if (handledByPaste) {
          return true;
        }

        // Strategy B: Standard document.execCommand('insertText') for native contenteditable
        let execOk = false;
        try {
          execOk = document.execCommand('insertText', false, replacement);
        } catch {
          execOk = false;
        }

        if (execOk && root.innerText !== beforeInnerText) {
          return true;
        }

        // Strategy C: Direct Range fallback + synthetic input event
        if (sel.rangeCount > 0) {
          const liveRange = sel.getRangeAt(0);
          liveRange.deleteContents();
          const textNode = document.createTextNode(replacement);
          liveRange.insertNode(textNode);
          liveRange.setStartAfter(textNode);
          liveRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(liveRange);
          root.dispatchEvent(
            new InputEvent('input', {
              bubbles: true,
              cancelable: false,
              inputType: 'insertText',
              data: replacement,
            })
          );
          return true;
        }
        return false;
      }

      // 3. Read-only webpage text (React-safe text node mutation when single text node)
      if (target.kind === 'readonly' && target.range) {
        const range = target.range;
        if (!range.startContainer?.isConnected || !range.endContainer?.isConnected) {
          return false;
        }
        if (
          range.startContainer === range.endContainer &&
          range.startContainer.nodeType === Node.TEXT_NODE
        ) {
          const node = range.startContainer;
          const expectedLen = range.endOffset - range.startOffset;
          if (expectedLen >= 0 && range.startOffset + expectedLen <= node.data.length) {
            node.replaceData(range.startOffset, expectedLen, replacement);
            window.getSelection()?.removeAllRanges();
            return true;
          }
        }
        const clone = range.cloneRange();
        clone.deleteContents();
        clone.insertNode(document.createTextNode(replacement));
        window.getSelection()?.removeAllRanges();
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Capture current selection text, viewport bounding rect, and replacement target.
   */
  function captureSelection(fallbackText = '') {
    const sel = window.getSelection();
    const active = document.activeElement;
    let rawText = '';
    let text = '';
    let target = null;

    // Prioritize native <textarea> / <input> selections so we capture exact indices
    if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
      const type = (active.type || '').toLowerCase();
      if (type !== 'password') {
        const start = active.selectionStart;
        const end = active.selectionEnd;
        if (typeof start === 'number' && typeof end === 'number' && end > start) {
          rawText = active.value.slice(start, end);
          text = rawText.trim();
          if (text) {
            target = {
              kind: 'input',
              element: active,
              start,
              end,
              rawText,
            };
          }
        }
      }
    }

    if (!text && sel && sel.rangeCount > 0) {
      rawText = sel.toString();
      text = rawText.trim();
      if (text) {
        const range = sel.getRangeAt(0);
        const editableRoot =
          findEditableRoot(range.commonAncestorContainer) || findEditableRoot(sel.anchorNode);
        if (editableRoot) {
          target = {
            kind: 'contenteditable',
            root: editableRoot,
            range: range.cloneRange(),
            rawText,
          };
        } else {
          target = {
            kind: 'readonly',
            range: range.cloneRange(),
            rawText,
          };
        }
      }
    }

    if (!text && fallbackText) {
      rawText = String(fallbackText);
      text = rawText.trim();
    }

    if (!text) return null;

    // Ignore pure whitespace or single punctuation
    if (!/[\p{L}\p{N}]/u.test(text)) return null;

    let rect = null;
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const clientRects = range.getClientRects();
      const bounding = range.getBoundingClientRect();
      if (bounding && (bounding.width > 0 || bounding.height > 0)) {
        const lastLine = clientRects.length > 0 ? clientRects[clientRects.length - 1] : bounding;
        rect = {
          left: bounding.left,
          right: bounding.right,
          top: bounding.top,
          bottom: bounding.bottom,
          endX: lastLine.right,
          endY: lastLine.bottom,
          width: bounding.width,
          height: bounding.height,
        };
      }
    }

    if (!rect && target?.kind === 'input' && target.element) {
      const elRect = target.element.getBoundingClientRect();
      const x = lastMousePos.x || Math.round(elRect.left + Math.min(elRect.width / 2, 160));
      const y = lastMousePos.y || Math.round(elRect.top + 24);
      rect = {
        left: x,
        right: x,
        top: y,
        bottom: y + 18,
        endX: x,
        endY: y + 18,
        width: 0,
        height: 18,
      };
    }

    if (!rect) {
      const x = lastMousePos.x || Math.round(window.innerWidth / 2);
      const y = lastMousePos.y || Math.round(window.innerHeight / 3);
      rect = {
        left: x,
        right: x,
        top: y,
        bottom: y + 18,
        endX: x,
        endY: y + 18,
        width: 0,
        height: 18,
      };
    }

    const { tweetContext, authorHandle } = extractXContext(sel);
    return { text, rawText, rect, tweetContext, authorHandle, target };
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ---------- Shadow DOM UI Creation ----------

  function ensureUI() {
    if (hostEl && document.documentElement.contains(hostEl)) return;

    hostEl = document.createElement('div');
    hostEl.id = 'xfluent-translator-root';
    hostEl.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; pointer-events: none;';
    shadow = hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = getStylesheet();
    shadow.appendChild(styleEl);

    // Floating Trigger Button
    triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.className = 'xf-trigger xf-hidden';
    triggerBtn.title = 'XFluent 语义翻译 (Alt+T)';
    triggerBtn.setAttribute('aria-label', 'XFluent 语义翻译');
    triggerBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
        <path d="M5.5 18.2L16.5 7.2" stroke="#1D9BF0" stroke-width="2.35" stroke-linecap="round"/>
        <path d="M5.5 5.8L18.5 18.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M18 3.2C18.2 5.1 18.9 5.8 20.8 6C18.9 6.2 18.2 6.9 18 8.8C17.8 6.9 17.1 6.2 15.2 6C17.1 5.8 17.8 5.1 18 3.2Z" fill="#38BDF8"/>
      </svg>
    `;
    // Prevent losing page selection on mousedown
    triggerBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (currentSelection) {
        startTranslation(currentSelection, { explainOnly: false });
      }
    });
    shadow.appendChild(triggerBtn);

    // Translation Card
    cardEl = document.createElement('div');
    cardEl.className = 'xf-card xf-hidden';
    cardEl.setAttribute('role', 'dialog');
    cardEl.setAttribute('aria-label', 'XFluent 语义翻译');
    cardEl.innerHTML = `
      <div class="xf-header" data-drag-handle="true">
        <div class="xf-header-left">
          <span class="xf-brand-dot" aria-hidden="true"></span>
          <button type="button" class="xf-pill xf-dir-btn" title="点击切换翻译方向">
            <span class="xf-dir-label">识别语种中…</span>
            <svg class="xf-dir-swap-icon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <span class="xf-badge xf-x-badge xf-hidden" title="已自动读取所在推文语境，消除指代与俚语歧义">X 语境</span>
        </div>
        <div class="xf-header-right">
          <button type="button" class="xf-pill xf-style-btn" title="点击切换翻译风格（地道 / X网感 / 专业）">地道</button>
          <button type="button" class="xf-icon-btn xf-close-btn" title="关闭 (Esc)" aria-label="关闭">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="xf-source-wrap xf-hidden">
        <div class="xf-source-text"></div>
      </div>

      <div class="xf-body">
        <div class="xf-result" aria-live="polite"></div>
        <div class="xf-error xf-hidden">
          <div class="xf-error-msg"></div>
          <button type="button" class="xf-config-btn xf-hidden">前往配置 API</button>
        </div>
      </div>

      <div class="xf-footer">
        <div class="xf-actions">
          <button type="button" class="xf-action-btn xf-replace-btn" title="用译文替换原文" disabled>
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 3l4 4-4 4M3 11V9a4 4 0 014-4h14M7 21l-4-4 4-4M21 13v2a4 4 0 01-4 4H3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="xf-replace-label">替换</span>
          </button>
          <button type="button" class="xf-action-btn xf-copy-btn" title="复制译文">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="11" height="11" rx="2"/>
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
            </svg>
            <span class="xf-copy-label">复制</span>
          </button>
          <button type="button" class="xf-action-btn xf-explain-btn" title="深度解读这段话的梗、俚语和潜台词">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>解读语境</span>
          </button>
          <button type="button" class="xf-action-btn xf-retry-btn" title="重新语义翻译">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 0115.36-6.36L21 8M21 3v5h-5M21 12a9 9 0 01-15.36 6.36L3 16M3 21v-5h5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>重译</span>
          </button>
        </div>
        <div class="xf-footer-meta">
          <span class="xf-model-tag"></span>
          <button type="button" class="xf-icon-btn xf-settings-btn" title="打开 XFluent 设置" aria-label="设置">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    // Wire card events — keep editor selection intact unless user selects text inside card
    cardEl.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (!e.target.closest('.xf-result, .xf-source-text')) {
        e.preventDefault();
      }
    });

    const header = cardEl.querySelector('.xf-header');
    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      cardPinnedPosition = true;
      const rect = cardEl.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
      header.classList.add('xf-dragging');
      e.preventDefault();
    });

    cardEl.querySelector('.xf-close-btn').addEventListener('click', () => hideAll());

    cardEl.querySelector('.xf-dir-btn').addEventListener('click', () => {
      if (!currentSelection) return;
      const nextDir = currentExplainOnly
        ? currentDirection
        : currentDirection === 'zh-to-en'
          ? 'en-to-zh'
          : 'zh-to-en';
      startTranslation(currentSelection, {
        forceDirection: nextDir,
        styleOverride: currentStyle,
        explainOnly: false,
      });
    });

    cardEl.querySelector('.xf-style-btn').addEventListener('click', () => {
      if (!currentSelection) return;
      const idx = STYLES.findIndex((s) => s.id === currentStyle);
      const next = STYLES[(idx + 1) % STYLES.length];
      currentStyle = next.id;
      updateStyleButtonLabel();
      startTranslation(currentSelection, {
        forceDirection: currentDirection,
        styleOverride: currentStyle,
        explainOnly: false,
      });
    });

    const replaceBtn = cardEl.querySelector('.xf-replace-btn');
    // Preserve editor focus & selection until click runs
    replaceBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    replaceBtn.addEventListener('click', async () => {
      if (isStreaming || !currentTextOutput || !currentSelection?.target || currentExplainOnly) return;
      const label = cardEl.querySelector('.xf-replace-label');
      const ok = replaceSelectionTarget(currentSelection.target, currentTextOutput);
      if (ok) {
        label.textContent = '已替换';
        replaceBtn.classList.add('xf-success');
        replaceBtn.disabled = true;
        const isEditable =
          currentSelection.target.kind === 'input' ||
          currentSelection.target.kind === 'contenteditable';
        setTimeout(() => {
          hideAll();
        }, isEditable ? 420 : 800);
      } else {
        // Graceful fallback: copy clean translation so user never loses it
        const clean = stripSlangNote(currentTextOutput);
        try {
          await navigator.clipboard.writeText(clean);
        } catch {
          // ignore
        }
        label.textContent = '选区已变，已复制';
        setTimeout(() => {
          if (label) label.textContent = '替换';
        }, 1800);
      }
    });

    cardEl.querySelector('.xf-copy-btn').addEventListener('click', async () => {
      if (!currentTextOutput) return;
      try {
        await navigator.clipboard.writeText(currentTextOutput);
        const label = cardEl.querySelector('.xf-copy-label');
        label.textContent = '已复制';
        cardEl.querySelector('.xf-copy-btn').classList.add('xf-success');
        setTimeout(() => {
          if (label) label.textContent = '复制';
          cardEl?.querySelector('.xf-copy-btn')?.classList.remove('xf-success');
        }, 1600);
      } catch {
        // Fallback copy
        const ta = document.createElement('textarea');
        ta.value = currentTextOutput;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
    });

    cardEl.querySelector('.xf-explain-btn').addEventListener('click', () => {
      if (!currentSelection) return;
      startTranslation(currentSelection, {
        forceDirection: currentDirection,
        styleOverride: currentStyle,
        explainOnly: true,
      });
    });

    cardEl.querySelector('.xf-retry-btn').addEventListener('click', () => {
      if (!currentSelection) return;
      startTranslation(currentSelection, {
        forceDirection: currentDirection,
        styleOverride: currentStyle,
        explainOnly: currentExplainOnly,
      });
    });

    const openOpts = () => {
      chrome.runtime.sendMessage({ action: 'open-options' }).catch(() => {});
    };
    cardEl.querySelector('.xf-settings-btn').addEventListener('click', openOpts);
    cardEl.querySelector('.xf-config-btn').addEventListener('click', openOpts);

    shadow.appendChild(cardEl);
    document.documentElement.appendChild(hostEl);
  }

  function applyTheme() {
    if (!hostEl) return;
    const theme = detectPageTheme();
    hostEl.setAttribute('data-theme', theme);
    if (triggerBtn) triggerBtn.setAttribute('data-theme', theme);
    if (cardEl) cardEl.setAttribute('data-theme', theme);
  }

  function updateStyleButtonLabel() {
    if (!cardEl) return;
    const btn = cardEl.querySelector('.xf-style-btn');
    const found = STYLES.find((s) => s.id === currentStyle) || STYLES[0];
    btn.textContent = found.label;
  }

  function showTriggerIcon(rect) {
    ensureUI();
    applyTheme();
    hideCard();

    const size = 32;
    const margin = 10;
    const left = clamp(rect.endX + 6, margin, window.innerWidth - size - margin);
    let top = rect.endY + 6;
    if (top + size + margin > window.innerHeight) {
      top = clamp(rect.top - size - 6, margin, window.innerHeight - size - margin);
    }

    triggerBtn.style.left = `${Math.round(left)}px`;
    triggerBtn.style.top = `${Math.round(top)}px`;
    triggerBtn.classList.remove('xf-hidden');
  }

  function hideTriggerIcon() {
    if (triggerBtn) triggerBtn.classList.add('xf-hidden');
  }

  function positionCard(rect) {
    if (!cardEl || cardPinnedPosition) return;
    const margin = 12;
    const cardW = Math.min(432, window.innerWidth - margin * 2);
    const estH = cardEl.offsetHeight || 220;

    let left = rect.left;
    if (left + cardW + margin > window.innerWidth) {
      left = window.innerWidth - cardW - margin;
    }
    left = Math.max(margin, left);

    let top = rect.bottom + 10;
    if (top + estH + margin > window.innerHeight) {
      const aboveTop = rect.top - estH - 10;
      if (aboveTop >= margin) {
        top = aboveTop;
      } else {
        top = Math.max(margin, window.innerHeight - estH - margin);
      }
    }

    cardEl.style.left = `${Math.round(left)}px`;
    cardEl.style.top = `${Math.round(top)}px`;
  }

  function adjustCardIntoViewport() {
    if (!cardEl || cardEl.classList.contains('xf-hidden') || cardPinnedPosition) return;
    const margin = 12;
    const r = cardEl.getBoundingClientRect();
    let left = r.left;
    let top = r.top;

    if (r.right > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - r.width - margin);
    }
    if (r.bottom > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - r.height - margin);
    }
    cardEl.style.left = `${Math.round(left)}px`;
    cardEl.style.top = `${Math.round(top)}px`;
  }

  function cancelActivePort() {
    if (currentPort) {
      try {
        currentPort.postMessage({ action: 'cancel' });
        currentPort.disconnect();
      } catch {
        // ignore
      }
      currentPort = null;
    }
    isStreaming = false;
  }

  function hideCard() {
    cancelActivePort();
    cardPinnedPosition = false;
    if (cardEl) cardEl.classList.add('xf-hidden');
  }

  function hideAll() {
    hideTriggerIcon();
    hideCard();
  }

  function updateReplaceButtonState() {
    if (!cardEl) return;
    const replaceBtn = cardEl.querySelector('.xf-replace-btn');
    const replaceLabel = cardEl.querySelector('.xf-replace-label');
    if (!replaceBtn || !replaceLabel) return;

    const target = currentSelection?.target;
    const isEditable = target && (target.kind === 'input' || target.kind === 'contenteditable');
    const canShow = Boolean(target) && !currentExplainOnly;
    const canClick = canShow && !isStreaming && Boolean(stripSlangNote(currentTextOutput));

    replaceBtn.classList.toggle('xf-hidden', !canShow);
    replaceBtn.classList.toggle('xf-primary-action', Boolean(isEditable && canClick));
    replaceBtn.classList.remove('xf-success');
    replaceBtn.disabled = !canClick;
    replaceLabel.textContent = '替换';
    replaceBtn.title = isEditable ? '用译文直接替换输入框中的原文' : '用译文替换当前选中的网页文本';
  }

  // ---------- Streaming Translation Flow ----------

  function startTranslation(selData, opts = {}) {
    ensureUI();
    applyTheme();
    hideTriggerIcon();
    cancelActivePort();

    currentSelection = selData;
    currentTextOutput = '';
    currentStyle = opts.styleOverride || settings.style || 'natural';
    currentExplainOnly = Boolean(opts.explainOnly);
    isStreaming = true;

    updateStyleButtonLabel();
    updateReplaceButtonState();

    const dirBtn = cardEl.querySelector('.xf-dir-btn');
    const dirLabel = cardEl.querySelector('.xf-dir-label');
    const dirSwapIcon = cardEl.querySelector('.xf-dir-swap-icon');
    const xBadge = cardEl.querySelector('.xf-x-badge');
    const sourceWrap = cardEl.querySelector('.xf-source-wrap');
    const sourceText = cardEl.querySelector('.xf-source-text');
    const resultEl = cardEl.querySelector('.xf-result');
    const errorEl = cardEl.querySelector('.xf-error');
    const errorMsgEl = cardEl.querySelector('.xf-error-msg');
    const configBtn = cardEl.querySelector('.xf-config-btn');
    const modelTag = cardEl.querySelector('.xf-model-tag');
    const explainBtn = cardEl.querySelector('.xf-explain-btn');

    dirLabel.textContent = currentExplainOnly ? '语境与梗解读' : '语义理解中…';
    dirBtn.title = currentExplainOnly ? '点击返回语义翻译' : '点击切换翻译方向';
    dirSwapIcon.classList.toggle('xf-hidden', currentExplainOnly);
    xBadge.classList.add('xf-hidden');
    explainBtn.classList.toggle('xf-active', currentExplainOnly);

    // Show compact original preview
    sourceText.textContent = selData.text;
    sourceWrap.classList.remove('xf-hidden');

    errorEl.classList.add('xf-hidden');
    configBtn.classList.add('xf-hidden');
    modelTag.textContent = '';

    resultEl.classList.remove('xf-hidden');
    resultEl.classList.add('xf-streaming');
    resultEl.innerHTML = `<span class="xf-loading"><span class="xf-dot"></span><span class="xf-dot"></span><span class="xf-dot"></span></span>`;

    cardEl.classList.remove('xf-hidden');
    positionCard(selData.rect);

    try {
      const port = chrome.runtime.connect({ name: 'xfluent-translate' });
      currentPort = port;

      port.onMessage.addListener((msg) => {
        if (port !== currentPort || !msg) return;

        if (msg.type === 'meta') {
          currentDirection = msg.direction;
          if (msg.explainOnly) {
            dirLabel.textContent = '语境与梗解读';
          } else {
            dirLabel.textContent = `${msg.sourceLang} → ${msg.targetLang}`;
          }
          xBadge.classList.toggle('xf-hidden', !msg.hasContext);
          if (msg.model) {
            modelTag.textContent = msg.model.split('/').pop();
            modelTag.title = `当前模型：${msg.model}`;
          }
          return;
        }

        if (msg.type === 'delta') {
          currentTextOutput += msg.text || '';
          resultEl.innerHTML = renderSafeMarkdown(currentTextOutput);
          adjustCardIntoViewport();
          return;
        }

        if (msg.type === 'done') {
          isStreaming = false;
          resultEl.classList.remove('xf-streaming');
          if (currentTextOutput) {
            resultEl.innerHTML = renderSafeMarkdown(currentTextOutput);
          }
          updateReplaceButtonState();
          adjustCardIntoViewport();
          return;
        }

        if (msg.type === 'error') {
          isStreaming = false;
          resultEl.classList.remove('xf-streaming');
          updateReplaceButtonState();
          if (!currentTextOutput) {
            resultEl.classList.add('xf-hidden');
          }
          errorMsgEl.textContent = msg.message || '翻译请求失败，请检查配置。';
          const needsConfig =
            msg.code === 'MISSING_API_KEY' ||
            msg.code === 'INVALID_API_KEY' ||
            msg.code === 'MISSING_CONFIG';
          configBtn.classList.toggle('xf-hidden', !needsConfig);
          errorEl.classList.remove('xf-hidden');
          adjustCardIntoViewport();
        }
      });

      port.onDisconnect.addListener(() => {
        if (port === currentPort) {
          currentPort = null;
          if (isStreaming) {
            isStreaming = false;
            resultEl.classList.remove('xf-streaming');
            updateReplaceButtonState();
            if (!currentTextOutput && errorEl.classList.contains('xf-hidden')) {
              errorMsgEl.textContent = '连接已断开，请重试或刷新页面。';
              errorEl.classList.remove('xf-hidden');
              resultEl.classList.add('xf-hidden');
            }
          }
        }
      });

      port.postMessage({
        action: 'translate',
        text: selData.text,
        hostname: window.location.hostname,
        tweetContext: selData.tweetContext,
        authorHandle: selData.authorHandle,
        forceDirection: opts.forceDirection || null,
        styleOverride: currentStyle,
        explainOnly: currentExplainOnly,
      });
    } catch (err) {
      isStreaming = false;
      resultEl.classList.remove('xf-streaming');
      resultEl.classList.add('xf-hidden');
      errorMsgEl.textContent = `插件连接异常（如刚刚更新了插件，请刷新当前页面）：${err?.message || ''}`;
      errorEl.classList.remove('xf-hidden');
    }
  }

  // ---------- Event Listeners ----------

  function isEventInsideUI(e) {
    if (!hostEl) return false;
    const path = e.composedPath ? e.composedPath() : [];
    return path.includes(hostEl);
  }

  document.addEventListener(
    'mousemove',
    (e) => {
      if (isDragging && cardEl) {
        const margin = 8;
        const r = cardEl.getBoundingClientRect();
        const nextLeft = clamp(e.clientX - dragOffset.x, margin, window.innerWidth - r.width - margin);
        const nextTop = clamp(e.clientY - dragOffset.y, margin, window.innerHeight - r.height - margin);
        cardEl.style.left = `${Math.round(nextLeft)}px`;
        cardEl.style.top = `${Math.round(nextTop)}px`;
      }
    },
    true
  );

  document.addEventListener(
    'mouseup',
    (e) => {
      if (isDragging) {
        isDragging = false;
        cardEl?.querySelector('.xf-header')?.classList.remove('xf-dragging');
        return;
      }

      if (e.button !== 0) return;
      if (isEventInsideUI(e)) return;

      lastMousePos = { x: e.clientX, y: e.clientY };

      if (isSiteDisabled()) {
        hideAll();
        return;
      }

      clearTimeout(selectionTimer);
      selectionTimer = setTimeout(() => {
        const selData = captureSelection();
        if (!selData) {
          hideTriggerIcon();
          return;
        }

        const minLen = Number(settings.minSelectionLength) || 1;
        if (selData.text.length < minLen) {
          hideTriggerIcon();
          return;
        }

        currentSelection = selData;

        if (settings.triggerMode === 'auto') {
          cardPinnedPosition = false;
          startTranslation(selData, { explainOnly: false });
        } else if (settings.triggerMode === 'icon') {
          showTriggerIcon(selData.rect);
        }
        // 'shortcut' mode stays quiet until Alt+T or context menu
      }, settings.triggerMode === 'auto' ? 160 : 40);
    },
    true
  );

  document.addEventListener(
    'mousedown',
    (e) => {
      if (isEventInsideUI(e)) return;
      // Hide floating icon & card when clicking elsewhere on the page
      hideAll();
    },
    true
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        hideAll();
        return;
      }
      // In-page Alt+T fallback (in case Chrome command binding conflicts)
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 't' || e.key === 'T')) {
        const selData = captureSelection();
        if (selData) {
          e.preventDefault();
          cardPinnedPosition = false;
          startTranslation(selData, { explainOnly: false });
        }
      }
    },
    true
  );

  // Listen for context menu / Chrome shortcut triggers from service worker
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.action !== 'trigger-translate') return;
    const selData = captureSelection(msg.text || '');
    if (selData) {
      cardPinnedPosition = false;
      startTranslation(selData, { explainOnly: false });
    }
  });

  // Sync settings from storage
  function loadSettings() {
    chrome.storage.local
      .get(Object.keys(DEFAULT_LOCAL_SETTINGS))
      .then((stored) => {
        settings = { ...DEFAULT_LOCAL_SETTINGS, ...stored };
        currentStyle = settings.style || 'natural';
      })
      .catch(() => {});
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [k, v] of Object.entries(changes)) {
      if (k in DEFAULT_LOCAL_SETTINGS) {
        settings[k] = v.newValue;
      }
    }
    if (changes.style?.newValue) {
      currentStyle = changes.style.newValue;
      updateStyleButtonLabel();
    }
    if (isSiteDisabled()) {
      hideAll();
    }
  });

  loadSettings();

  // ---------- Shadow DOM Stylesheet ----------

  function getStylesheet() {
    return `
      :host {
        all: initial;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
      }

      * {
        box-sizing: border-box;
      }

      .xf-hidden {
        display: none !important;
      }

      /* Theme variables */
      .xf-trigger,
      .xf-card {
        --xf-bg: rgba(255, 255, 255, 0.96);
        --xf-bg-subtle: rgba(243, 246, 250, 0.9);
        --xf-border: rgba(15, 23, 42, 0.12);
        --xf-text: #0f1419;
        --xf-text-muted: #536471;
        --xf-accent: #1d9bf0;
        --xf-accent-soft: rgba(29, 155, 240, 0.12);
        --xf-hover: rgba(15, 20, 25, 0.06);
        --xf-shadow: 0 12px 34px rgba(15, 20, 25, 0.16), 0 2px 8px rgba(15, 20, 25, 0.08);
        --xf-danger-bg: rgba(244, 33, 46, 0.09);
        --xf-danger-text: #d91c29;
        --xf-success: #00ba7c;
      }

      .xf-trigger[data-theme="dim"],
      .xf-card[data-theme="dim"] {
        --xf-bg: rgba(21, 32, 43, 0.96);
        --xf-bg-subtle: rgba(30, 44, 58, 0.88);
        --xf-border: rgba(139, 152, 165, 0.24);
        --xf-text: #f7f9f9;
        --xf-text-muted: #8b98a5;
        --xf-accent: #1d9bf0;
        --xf-accent-soft: rgba(29, 155, 240, 0.18);
        --xf-hover: rgba(247, 249, 249, 0.09);
        --xf-shadow: 0 14px 40px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.05);
        --xf-danger-bg: rgba(244, 33, 46, 0.16);
        --xf-danger-text: #ff6b74;
      }

      .xf-trigger[data-theme="lightsout"],
      .xf-card[data-theme="lightsout"] {
        --xf-bg: rgba(12, 14, 18, 0.96);
        --xf-bg-subtle: rgba(24, 28, 34, 0.92);
        --xf-border: rgba(255, 255, 255, 0.14);
        --xf-text: #e7e9ea;
        --xf-text-muted: #71767b;
        --xf-accent: #1d9bf0;
        --xf-accent-soft: rgba(29, 155, 240, 0.18);
        --xf-hover: rgba(231, 233, 234, 0.09);
        --xf-shadow: 0 16px 46px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.06);
        --xf-danger-bg: rgba(244, 33, 46, 0.16);
        --xf-danger-text: #ff6b74;
      }

      /* Floating trigger button */
      .xf-trigger {
        position: fixed;
        pointer-events: auto;
        width: 32px;
        height: 32px;
        padding: 0;
        border-radius: 10px;
        border: 1px solid var(--xf-border);
        background: var(--xf-bg);
        color: var(--xf-text);
        box-shadow: var(--xf-shadow);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
        animation: xf-pop 0.14s cubic-bezier(0.2, 0.9, 0.3, 1.15);
      }

      .xf-trigger:hover {
        transform: translateY(-1px) scale(1.06);
        border-color: var(--xf-accent);
      }

      .xf-trigger:active {
        transform: scale(0.96);
      }

      /* Translation card */
      .xf-card {
        position: fixed;
        pointer-events: auto;
        width: 432px;
        max-width: calc(100vw - 24px);
        max-height: min(72vh, 520px);
        display: flex;
        flex-direction: column;
        border-radius: 16px;
        border: 1px solid var(--xf-border);
        background: var(--xf-bg);
        color: var(--xf-text);
        box-shadow: var(--xf-shadow);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        overflow: hidden;
        animation: xf-fade-up 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
      }

      .xf-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border-bottom: 1px solid var(--xf-border);
        cursor: grab;
        user-select: none;
      }

      .xf-header.xf-dragging {
        cursor: grabbing;
      }

      .xf-header-left,
      .xf-header-right {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .xf-brand-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--xf-accent);
        box-shadow: 0 0 8px rgba(29, 155, 240, 0.65);
        flex-shrink: 0;
      }

      .xf-pill {
        appearance: none;
        border: 1px solid var(--xf-border);
        background: var(--xf-bg-subtle);
        color: var(--xf-text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 3px 9px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }

      .xf-pill:hover {
        border-color: var(--xf-accent);
        color: var(--xf-accent);
      }

      .xf-badge {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--xf-accent-soft);
        color: var(--xf-accent);
        white-space: nowrap;
      }

      .xf-icon-btn {
        appearance: none;
        border: none;
        background: transparent;
        color: var(--xf-text-muted);
        width: 26px;
        height: 26px;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease;
      }

      .xf-icon-btn:hover {
        background: var(--xf-hover);
        color: var(--xf-text);
      }

      .xf-source-wrap {
        padding: 8px 14px;
        background: var(--xf-bg-subtle);
        border-bottom: 1px solid var(--xf-border);
      }

      .xf-source-text {
        font-size: 12.5px;
        line-height: 1.45;
        color: var(--xf-text-muted);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        word-break: break-word;
      }

      .xf-body {
        padding: 13px 14px;
        overflow-y: auto;
        flex: 1 1 auto;
        min-height: 62px;
        scrollbar-width: thin;
        scrollbar-color: var(--xf-border) transparent;
      }

      .xf-body::-webkit-scrollbar {
        width: 6px;
      }

      .xf-body::-webkit-scrollbar-track {
        background: transparent;
      }

      .xf-body::-webkit-scrollbar-thumb {
        background: var(--xf-border);
        border-radius: 999px;
      }

      .xf-body::-webkit-scrollbar-thumb:hover {
        background: var(--xf-text-muted);
      }

      .xf-result {
        font-size: 14.5px;
        line-height: 1.68;
        color: var(--xf-text);
        white-space: normal;
        word-break: break-word;
        user-select: text;
      }

      .xf-result > :first-child {
        margin-top: 0;
      }

      .xf-result > :last-child {
        margin-bottom: 0;
      }

      .xf-md-h {
        font-size: 13.5px;
        font-weight: 700;
        color: var(--xf-text);
        margin: 12px 0 5px;
        letter-spacing: -0.01em;
      }

      .xf-md-p {
        margin: 0 0 8px;
      }

      .xf-md-list {
        margin: 4px 0 10px;
        padding-left: 18px;
      }

      .xf-md-list li {
        margin-bottom: 6px;
      }

      .xf-md-list li:last-child {
        margin-bottom: 0;
      }

      .xf-result strong {
        font-weight: 700;
        color: var(--xf-text);
      }

      .xf-result em {
        font-style: italic;
      }

      .xf-md-code {
        font-family: ui-monospace, SFMono-Regular, Consolas, "SF Mono", monospace;
        font-size: 0.87em;
        padding: 1px 5px;
        border-radius: 5px;
        background: var(--xf-bg-subtle);
        border: 1px solid var(--xf-border);
        color: var(--xf-accent);
      }

      .xf-md-pre {
        margin: 8px 0;
        padding: 9px 11px;
        border-radius: 9px;
        background: var(--xf-bg-subtle);
        border: 1px solid var(--xf-border);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12.5px;
        line-height: 1.55;
        white-space: pre-wrap;
        overflow-x: auto;
      }

      .xf-md-quote {
        margin: 8px 0;
        padding: 4px 0 4px 11px;
        border-left: 3px solid var(--xf-accent);
        color: var(--xf-text-muted);
      }

      .xf-md-callout {
        margin-top: 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: var(--xf-accent-soft);
        font-size: 13px;
        line-height: 1.6;
        color: var(--xf-text);
      }

      .xf-result.xf-streaming > :last-child:not(.xf-loading)::after {
        content: "";
        display: inline-block;
        width: 2px;
        height: 1em;
        margin-left: 3px;
        vertical-align: -0.14em;
        background: var(--xf-accent);
        animation: xf-blink 0.9s infinite;
      }

      .xf-loading {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 0;
      }

      .xf-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--xf-accent);
        opacity: 0.4;
        animation: xf-bounce 1.1s infinite ease-in-out;
      }
      .xf-dot:nth-child(2) { animation-delay: 0.16s; }
      .xf-dot:nth-child(3) { animation-delay: 0.32s; }

      .xf-error {
        background: var(--xf-danger-bg);
        color: var(--xf-danger-text);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 13px;
        line-height: 1.5;
        display: flex;
        flex-direction: column;
        gap: 8px;
        align-items: flex-start;
      }

      .xf-config-btn {
        appearance: none;
        border: none;
        background: var(--xf-accent);
        color: #fff;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        padding: 5px 12px;
        border-radius: 999px;
        cursor: pointer;
        transition: opacity 0.14s ease;
      }

      .xf-config-btn:hover {
        opacity: 0.9;
      }

      .xf-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 10px;
        border-top: 1px solid var(--xf-border);
        background: var(--xf-bg-subtle);
      }

      .xf-actions,
      .xf-footer-meta {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .xf-action-btn {
        appearance: none;
        border: none;
        background: transparent;
        color: var(--xf-text-muted);
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 7px;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease;
      }

      .xf-action-btn:hover:not(:disabled) {
        background: var(--xf-hover);
        color: var(--xf-text);
      }

      .xf-action-btn:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }

      .xf-action-btn.xf-primary-action {
        background: var(--xf-accent-soft);
        color: var(--xf-accent);
        font-weight: 600;
      }

      .xf-action-btn.xf-primary-action:hover:not(:disabled) {
        background: var(--xf-accent);
        color: #ffffff;
      }

      .xf-action-btn.xf-active {
        background: var(--xf-accent-soft);
        color: var(--xf-accent);
      }

      .xf-action-btn.xf-success {
        background: transparent;
        color: var(--xf-success);
        opacity: 1;
      }

      .xf-model-tag {
        font-size: 11px;
        color: var(--xf-text-muted);
        max-width: 96px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        opacity: 0.85;
      }

      @keyframes xf-pop {
        from { opacity: 0; transform: scale(0.75); }
        to { opacity: 1; transform: scale(1); }
      }

      @keyframes xf-fade-up {
        from { opacity: 0; transform: translateY(5px) scale(0.985); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      @keyframes xf-blink {
        0%, 50% { opacity: 1; }
        51%, 100% { opacity: 0; }
      }

      @keyframes xf-bounce {
        0%, 80%, 100% { transform: scale(0.75); opacity: 0.35; }
        40% { transform: scale(1.1); opacity: 1; }
      }
    `;
  }
})();
