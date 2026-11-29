import {
  DEFAULT_SETTINGS,
  buildChatCompletionsUrl,
  buildTranslationMessages,
  parseSseLine,
} from '../shared/defaults.js';
import { detectDirection, isXHost } from '../shared/lang.js';

const CONTEXT_MENU_ID = 'xfluent-semantic-translate';

/**
 * Load settings merged with defaults.
 * @returns {Promise<typeof DEFAULT_SETTINGS>}
 */
async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...stored };
}

/**
 * Check if URL points to a local model server (Ollama / LM Studio / vLLM).
 * @param {string} url
 * @returns {boolean}
 */
function isLocalEndpoint(url) {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    );
  } catch {
    return false;
  }
}

/**
 * Map HTTP / network errors to clear, actionable Chinese hints.
 * @param {number} status
 * @param {string} rawBody
 * @param {string} endpoint
 * @returns {string}
 */
function formatApiError(status, rawBody, endpoint) {
  let detail = '';
  try {
    const parsed = JSON.parse(rawBody);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = rawBody?.slice(0, 180) || '';
  }

  if (status === 401) {
    return `API Key 无效或未授权 (401)${detail ? `：${detail}` : ''}`;
  }
  if (status === 402) {
    return `账户余额不足 (402)${detail ? `：${detail}` : ''}`;
  }
  if (status === 404) {
    return `接口地址或模型名称不存在 (404)，请检查 Base URL (${endpoint}) 和模型名${detail ? `：${detail}` : ''}`;
  }
  if (status === 429) {
    return `请求过于频繁或超出配额 (429)${detail ? `：${detail}` : ''}`;
  }
  if (status >= 500) {
    return `大模型服务端暂时异常 (${status})，请稍后重试${detail ? `：${detail}` : ''}`;
  }
  return `请求失败 (${status})${detail ? `：${detail}` : ''}`;
}

/**
 * Build standard OpenAI-compatible request headers.
 * @param {string} apiKey
 * @param {string} endpoint
 */
function buildHeaders(apiKey, endpoint) {
  const headers = {
    'Content-Type': 'application/json',
  };
  const key = String(apiKey || '').trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  } else if (isLocalEndpoint(endpoint)) {
    headers.Authorization = 'Bearer ollama';
  }
  if (endpoint.includes('openrouter.ai')) {
    headers['HTTP-Referer'] = 'https://x.com';
    headers['X-Title'] = 'XFluent Semantic Translator';
  }
  return headers;
}

/**
 * Initialize context menu and default settings on install / update.
 */
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  const merged = { ...DEFAULT_SETTINGS, ...existing };
  await chrome.storage.local.set(merged);

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: 'XFluent 语义翻译 “%s”',
      contexts: ['selection'],
    });
  });
});

/**
 * Right-click context menu handler.
 */
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !tab?.id) return;
  chrome.tabs
    .sendMessage(tab.id, {
      action: 'trigger-translate',
      text: info.selectionText || '',
      source: 'context-menu',
    })
    .catch(() => {
      // Content script may not be injected on chrome:// pages
    });
});

/**
 * Keyboard shortcut command (Alt+T) handler.
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'translate-selection') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  chrome.tabs
    .sendMessage(tab.id, {
      action: 'trigger-translate',
      source: 'shortcut',
    })
    .catch(() => {});
});

/**
 * One-shot messages (settings page test connection, open options, etc.).
 */
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;

  if (msg.action === 'open-options') {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }

  if (msg.action === 'get-settings') {
    getSettings().then((settings) => sendResponse({ ok: true, settings }));
    return true;
  }

  if (msg.action === 'test-connection') {
    handleTestConnection(msg.config)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || '连接测试失败' }));
    return true;
  }

  return false;
});

/**
 * Test user-supplied LLM API configuration with a quick real semantic translation.
 */
async function handleTestConnection(config) {
  const endpoint = buildChatCompletionsUrl(config?.baseUrl);
  const model = String(config?.model || '').trim();
  const apiKey = String(config?.apiKey || '').trim();

  if (!model) {
    return { ok: false, error: '请先填写模型名称（例如 deepseek-chat 或 gpt-4o-mini）' };
  }
  if (!apiKey && !isLocalEndpoint(endpoint)) {
    return { ok: false, error: '请先填写 API Key' };
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const messages = buildTranslationMessages({
      text: 'This feature is lowkey cooked, we need to ship a fix ASAP.',
      direction: 'en-to-zh',
      style: config?.style || 'natural',
      isXSite: true,
    });

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: buildHeaders(apiKey, endpoint),
      body: JSON.stringify({
        model,
        messages,
        temperature: Number.isFinite(Number(config?.temperature)) ? Number(config.temperature) : 0.35,
        stream: false,
        max_tokens: 180,
      }),
      signal: controller.signal,
    });

    const rawText = await resp.text();
    if (!resp.ok) {
      return { ok: false, error: formatApiError(resp.status, rawText, endpoint) };
    }

    const json = JSON.parse(rawText);
    const sample = json?.choices?.[0]?.message?.content?.trim();
    if (!sample) {
      return { ok: false, error: '接口返回成功，但未在 choices[0].message.content 中找到译文内容' };
    }

    return {
      ok: true,
      latencyMs: Date.now() - startedAt,
      sample,
      model: json?.model || model,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, error: '请求超时（20秒），请检查网络或代理设置' };
    }
    return {
      ok: false,
      error: `网络请求失败：${err?.message || String(err)}（如使用本地 Ollama，请确认服务已启动且允许跨域）`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Long-lived port for real-time SSE streaming translation.
 */
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'xfluent-translate') return;

  let activeController = null;
  let disconnected = false;

  const safePost = (payload) => {
    if (disconnected) return;
    try {
      port.postMessage(payload);
    } catch {
      disconnected = true;
    }
  };

  port.onDisconnect.addListener(() => {
    disconnected = true;
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  });

  port.onMessage.addListener(async (msg) => {
    if (!msg) return;

    if (msg.action === 'cancel') {
      if (activeController) {
        activeController.abort();
        activeController = null;
      }
      return;
    }

    if (msg.action !== 'translate') return;

    // Abort any in-flight request on this port before starting a new one
    if (activeController) {
      activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;

    try {
      const settings = await getSettings();
      const text = String(msg.text || '').trim();
      if (!text) {
        safePost({ type: 'error', message: '未选中任何文本' });
        return;
      }

      const maxLen = Number(settings.maxSelectionLength) || 4000;
      const clippedText = text.length > maxLen ? text.slice(0, maxLen) : text;

      let endpoint;
      try {
        endpoint = buildChatCompletionsUrl(settings.baseUrl);
      } catch (e) {
        safePost({ type: 'error', code: 'MISSING_CONFIG', message: e.message });
        return;
      }

      const model = String(settings.model || '').trim();
      if (!model) {
        safePost({ type: 'error', code: 'MISSING_CONFIG', message: '请先在插件设置中填写模型名称' });
        return;
      }

      const apiKey = String(settings.apiKey || '').trim();
      if (!apiKey && !isLocalEndpoint(endpoint)) {
        safePost({
          type: 'error',
          code: 'MISSING_API_KEY',
          message: '尚未配置 API Key，请点击下方按钮前往设置页填入你的大模型密钥。',
        });
        return;
      }

      const detected = detectDirection(clippedText);
      const direction =
        msg.forceDirection === 'zh-to-en' || msg.forceDirection === 'en-to-zh'
          ? msg.forceDirection
          : detected.direction;
      const sourceLang = direction === 'zh-to-en' ? '中文' : 'English';
      const targetLang = direction === 'zh-to-en' ? 'English' : '中文';

      const onX = isXHost(msg.hostname);
      const useXContext = onX && settings.xContextEnhancement !== false;
      const style = msg.styleOverride || settings.style || 'natural';
      const explainOnly = Boolean(msg.explainOnly);
      const explainSlang = Boolean(settings.explainSlang);

      safePost({
        type: 'meta',
        direction,
        sourceLang,
        targetLang,
        model,
        style,
        isXSite: onX,
        hasContext: Boolean(useXContext && msg.tweetContext && msg.tweetContext.trim() !== clippedText),
        explainOnly,
      });

      const messages = buildTranslationMessages({
        text: clippedText,
        direction,
        style,
        isXSite: useXContext,
        tweetContext: useXContext ? msg.tweetContext || '' : '',
        authorHandle: useXContext ? msg.authorHandle || '' : '',
        explainSlang,
        explainOnly,
        customPrompt: settings.customPrompt || '',
      });

      const useStream = settings.stream !== false;
      const temp = Number.isFinite(Number(settings.temperature))
        ? Math.max(0, Math.min(1.5, Number(settings.temperature)))
        : 0.35;

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: buildHeaders(apiKey, endpoint),
        body: JSON.stringify({
          model,
          messages,
          temperature: temp,
          stream: useStream,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const rawErr = await resp.text().catch(() => '');
        safePost({
          type: 'error',
          code: resp.status === 401 ? 'INVALID_API_KEY' : 'API_ERROR',
          message: formatApiError(resp.status, rawErr, endpoint),
        });
        return;
      }

      const contentType = (resp.headers.get('content-type') || '').toLowerCase();

      // Handle non-streaming JSON responses gracefully even if stream:true was requested
      if (!useStream || !resp.body || contentType.includes('application/json')) {
        const json = await resp.json();
        const fullText = json?.choices?.[0]?.message?.content || '';
        if (!fullText) {
          safePost({ type: 'error', message: '模型未返回译文内容，请检查模型配置。' });
          return;
        }
        safePost({ type: 'delta', text: fullText });
        safePost({ type: 'done' });
        return;
      }

      // Stream SSE response chunks
      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let emittedAny = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';

        for (const line of lines) {
          const parsed = parseSseLine(line);
          if (!parsed) continue;
          if (parsed.done) {
            safePost({ type: 'done' });
            return;
          }
          if (parsed.delta) {
            emittedAny = true;
            safePost({ type: 'delta', text: parsed.delta });
          }
        }
      }

      // Flush remaining buffer
      if (buffer.trim()) {
        const parsed = parseSseLine(buffer);
        if (parsed?.delta) {
          emittedAny = true;
          safePost({ type: 'delta', text: parsed.delta });
        }
      }

      if (!emittedAny) {
        safePost({ type: 'error', message: '流式响应已结束，但未收到译文内容。' });
      } else {
        safePost({ type: 'done' });
      }
    } catch (err) {
      if (err?.name === 'AbortError' || disconnected) {
        return;
      }
      safePost({
        type: 'error',
        code: 'NETWORK_ERROR',
        message: `网络请求失败：${err?.message || String(err)}`,
      });
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  });
});
