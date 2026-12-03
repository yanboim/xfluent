import { DEFAULT_SETTINGS } from '../shared/defaults.js';
import { detectDirection } from '../shared/lang.js';
import { renderSafeMarkdown } from '../shared/markdown.js';

const enabledToggle = document.getElementById('enabledToggle');
const statusBar = document.getElementById('statusBar');
const statusText = document.getElementById('statusText');
const statusAction = document.getElementById('statusAction');
const triggerModeGroup = document.getElementById('triggerModeGroup');
const styleGroup = document.getElementById('styleGroup');
const xContextToggle = document.getElementById('xContextToggle');
const siteMuteRow = document.getElementById('siteMuteRow');
const currentHostLabel = document.getElementById('currentHostLabel');
const siteEnabledToggle = document.getElementById('siteEnabledToggle');
const quickInput = document.getElementById('quickInput');
const quickDirBadge = document.getElementById('quickDirBadge');
const quickTranslateBtn = document.getElementById('quickTranslateBtn');
const quickCopyBtn = document.getElementById('quickCopyBtn');
const quickOutput = document.getElementById('quickOutput');
const openOptionsBtn = document.getElementById('openOptionsBtn');

let currentSettings = { ...DEFAULT_SETTINGS };
let activeHost = '';
let activePort = null;
let quickResultText = '';

function isLocalUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1';
  } catch {
    return false;
  }
}

function setSegmentedValue(container, value) {
  container.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.value === value);
  });
}

function renderStatus() {
  const hasKey = Boolean((currentSettings.apiKey || '').trim());
  const local = isLocalUrl(currentSettings.baseUrl || '');
  const hasModel = Boolean((currentSettings.model || '').trim());

  if ((!hasKey && !local) || !hasModel) {
    statusBar.classList.add('warn');
    statusText.textContent = '尚未完成大模型 API 配置';
    statusAction.textContent = '去配置';
  } else {
    statusBar.classList.remove('warn');
    const shortModel = currentSettings.model.split('/').pop();
    statusText.textContent = `已就绪 · ${shortModel}`;
    statusAction.textContent = '切换模型';
  }
}

async function init() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  currentSettings = { ...DEFAULT_SETTINGS, ...stored };

  enabledToggle.checked = currentSettings.enabled !== false;
  xContextToggle.checked = currentSettings.xContextEnhancement !== false;
  setSegmentedValue(triggerModeGroup, currentSettings.triggerMode || 'icon');
  setSegmentedValue(styleGroup, currentSettings.style || 'natural');
  renderStatus();

  // Detect active tab hostname
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url && /^https?:\/\//i.test(tab.url)) {
      const host = new URL(tab.url).hostname.toLowerCase();
      activeHost = host;
      currentHostLabel.textContent = host;
      const disabled = Array.isArray(currentSettings.disabledHosts) ? currentSettings.disabledHosts : [];
      siteEnabledToggle.checked = !disabled.some((h) => h.toLowerCase() === host);
      siteMuteRow.hidden = false;
    }
  } catch {
    // ignore
  }
}

async function savePatch(patch) {
  currentSettings = { ...currentSettings, ...patch };
  await chrome.storage.local.set(patch);
  renderStatus();
}

enabledToggle.addEventListener('change', () => {
  savePatch({ enabled: enabledToggle.checked });
});

xContextToggle.addEventListener('change', () => {
  savePatch({ xContextEnhancement: xContextToggle.checked });
});

triggerModeGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-value]');
  if (!btn) return;
  const val = btn.dataset.value;
  setSegmentedValue(triggerModeGroup, val);
  savePatch({ triggerMode: val });
});

styleGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-value]');
  if (!btn) return;
  const val = btn.dataset.value;
  setSegmentedValue(styleGroup, val);
  savePatch({ style: val });
});

siteEnabledToggle.addEventListener('change', () => {
  if (!activeHost) return;
  const list = Array.isArray(currentSettings.disabledHosts) ? [...currentSettings.disabledHosts] : [];
  const filtered = list.filter((h) => h.toLowerCase() !== activeHost);
  if (!siteEnabledToggle.checked) {
    filtered.push(activeHost);
  }
  savePatch({ disabledHosts: filtered });
});

const openOptions = () => chrome.runtime.openOptionsPage();
openOptionsBtn.addEventListener('click', openOptions);
statusAction.addEventListener('click', openOptions);

// Quick translate scratchpad
quickInput.addEventListener('input', () => {
  const val = quickInput.value.trim();
  if (!val) {
    quickDirBadge.textContent = '中 ↔ 英';
    return;
  }
  const { sourceLang, targetLang } = detectDirection(val);
  quickDirBadge.textContent = `${sourceLang} → ${targetLang}`;
});

function runQuickTranslate() {
  const text = quickInput.value.trim();
  if (!text) return;

  if (activePort) {
    try {
      activePort.postMessage({ action: 'cancel' });
      activePort.disconnect();
    } catch {
      // ignore
    }
    activePort = null;
  }

  quickResultText = '';
  quickOutput.hidden = false;
  quickOutput.classList.remove('error');
  quickOutput.textContent = '正在语义翻译…';
  quickCopyBtn.hidden = true;
  quickTranslateBtn.disabled = true;

  const port = chrome.runtime.connect({ name: 'xfluent-translate' });
  activePort = port;

  port.onMessage.addListener((msg) => {
    if (port !== activePort) return;
    if (msg.type === 'meta') {
      quickDirBadge.textContent = `${msg.sourceLang} → ${msg.targetLang}`;
    } else if (msg.type === 'delta') {
      quickResultText += msg.text || '';
      quickOutput.innerHTML = renderSafeMarkdown(quickResultText);
      quickCopyBtn.hidden = false;
    } else if (msg.type === 'done') {
      if (quickResultText) {
        quickOutput.innerHTML = renderSafeMarkdown(quickResultText);
      }
      quickTranslateBtn.disabled = false;
      activePort = null;
    } else if (msg.type === 'error') {
      quickTranslateBtn.disabled = false;
      quickOutput.classList.add('error');
      quickOutput.textContent = msg.message || '翻译失败';
      activePort = null;
    }
  });

  port.onDisconnect.addListener(() => {
    if (port === activePort) {
      quickTranslateBtn.disabled = false;
      activePort = null;
    }
  });

  port.postMessage({
    action: 'translate',
    text,
    hostname: 'x.com',
    styleOverride: currentSettings.style || 'natural',
  });
}

quickTranslateBtn.addEventListener('click', runQuickTranslate);
quickInput.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    runQuickTranslate();
  }
});

quickCopyBtn.addEventListener('click', async () => {
  if (!quickResultText) return;
  await navigator.clipboard.writeText(quickResultText);
  quickCopyBtn.textContent = '已复制 ✓';
  setTimeout(() => {
    quickCopyBtn.textContent = '复制译文';
  }, 1500);
});

init();
