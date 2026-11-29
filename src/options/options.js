import { DEFAULT_SETTINGS, PROVIDER_PRESETS } from '../shared/defaults.js';

const presetGrid = document.getElementById('presetGrid');
const presetHint = document.getElementById('presetHint');
const baseUrlInput = document.getElementById('baseUrlInput');
const modelInput = document.getElementById('modelInput');
const apiKeyInput = document.getElementById('apiKeyInput');
const toggleKeyBtn = document.getElementById('toggleKeyBtn');
const testConnBtn = document.getElementById('testConnBtn');
const testStatus = document.getElementById('testStatus');
const testPreview = document.getElementById('testPreview');
const testPreviewOut = document.getElementById('testPreviewOut');

const triggerModeSelect = document.getElementById('triggerModeSelect');
const styleSelect = document.getElementById('styleSelect');
const xContextInput = document.getElementById('xContextInput');
const explainSlangInput = document.getElementById('explainSlangInput');
const streamInput = document.getElementById('streamInput');
const temperatureInput = document.getElementById('temperatureInput');
const temperatureValue = document.getElementById('temperatureValue');
const customPromptInput = document.getElementById('customPromptInput');
const disabledHostsInput = document.getElementById('disabledHostsInput');

const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const toast = document.getElementById('toast');

let selectedProvider = DEFAULT_SETTINGS.provider;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function renderPresets() {
  presetGrid.innerHTML = '';
  for (const preset of PROVIDER_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip' + (preset.id === selectedProvider ? ' active' : '');
    btn.textContent = preset.name;
    btn.dataset.id = preset.id;
    btn.addEventListener('click', () => {
      selectedProvider = preset.id;
      if (preset.baseUrl) baseUrlInput.value = preset.baseUrl;
      if (preset.defaultModel) modelInput.value = preset.defaultModel;
      updatePresetHighlight();
    });
    presetGrid.appendChild(btn);
  }
  updatePresetHighlight();
}

function updatePresetHighlight() {
  presetGrid.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.id === selectedProvider);
  });
  const active = PROVIDER_PRESETS.find((p) => p.id === selectedProvider);
  presetHint.textContent = active ? active.hint : '';
}

function populateForm(settings) {
  selectedProvider = settings.provider || DEFAULT_SETTINGS.provider;
  baseUrlInput.value = settings.baseUrl ?? DEFAULT_SETTINGS.baseUrl;
  modelInput.value = settings.model ?? DEFAULT_SETTINGS.model;
  apiKeyInput.value = settings.apiKey ?? '';
  triggerModeSelect.value = settings.triggerMode || 'icon';
  styleSelect.value = settings.style || 'natural';
  xContextInput.checked = settings.xContextEnhancement !== false;
  explainSlangInput.checked = Boolean(settings.explainSlang);
  streamInput.checked = settings.stream !== false;

  const temp = Number.isFinite(Number(settings.temperature))
    ? Number(settings.temperature)
    : DEFAULT_SETTINGS.temperature;
  temperatureInput.value = String(temp);
  temperatureValue.textContent = temp.toFixed(2);

  customPromptInput.value = settings.customPrompt || '';
  const hosts = Array.isArray(settings.disabledHosts) ? settings.disabledHosts : [];
  disabledHostsInput.value = hosts.join('\n');

  renderPresets();
}

function collectForm() {
  const disabledHosts = disabledHostsInput.value
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .filter(Boolean);

  return {
    provider: selectedProvider,
    baseUrl: baseUrlInput.value.trim(),
    model: modelInput.value.trim(),
    apiKey: apiKeyInput.value.trim(),
    triggerMode: triggerModeSelect.value,
    style: styleSelect.value,
    xContextEnhancement: xContextInput.checked,
    explainSlang: explainSlangInput.checked,
    stream: streamInput.checked,
    temperature: parseFloat(temperatureInput.value),
    customPrompt: customPromptInput.value.trim(),
    disabledHosts: [...new Set(disabledHosts)],
  };
}

async function load() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  populateForm({ ...DEFAULT_SETTINGS, ...stored });
}

saveBtn.addEventListener('click', async () => {
  const data = collectForm();
  await chrome.storage.local.set(data);
  showToast('设置已保存，立即生效');
});

resetBtn.addEventListener('click', async () => {
  const currentKey = apiKeyInput.value.trim();
  const next = { ...DEFAULT_SETTINGS, apiKey: currentKey };
  populateForm(next);
  await chrome.storage.local.set(next);
  showToast('已恢复默认设置（保留当前 API Key）');
});

toggleKeyBtn.addEventListener('click', () => {
  const isPwd = apiKeyInput.type === 'password';
  apiKeyInput.type = isPwd ? 'text' : 'password';
  toggleKeyBtn.textContent = isPwd ? '隐藏' : '显示';
});

temperatureInput.addEventListener('input', () => {
  temperatureValue.textContent = parseFloat(temperatureInput.value).toFixed(2);
});

baseUrlInput.addEventListener('input', () => {
  const val = baseUrlInput.value.trim().replace(/\/+$/, '');
  const matched = PROVIDER_PRESETS.find((p) => p.baseUrl && p.baseUrl === val);
  selectedProvider = matched ? matched.id : 'custom';
  updatePresetHighlight();
});

testConnBtn.addEventListener('click', async () => {
  const form = collectForm();
  testConnBtn.disabled = true;
  testStatus.className = 'test-status';
  testStatus.textContent = '正在请求大模型测试语义翻译…';
  testPreview.hidden = true;

  try {
    const res = await chrome.runtime.sendMessage({
      action: 'test-connection',
      config: form,
    });

    if (res?.ok) {
      testStatus.className = 'test-status ok';
      testStatus.textContent = `连接成功 · 耗时 ${res.latencyMs}ms (${res.model})`;
      testPreviewOut.textContent = `语义译文：${res.sample}`;
      testPreview.hidden = false;
      // Auto-save valid settings so user can use immediately
      await chrome.storage.local.set(form);
      showToast('连接测试通过，已自动保存配置');
    } else {
      testStatus.className = 'test-status err';
      testStatus.textContent = res?.error || '连接失败，请检查配置';
    }
  } catch (err) {
    testStatus.className = 'test-status err';
    testStatus.textContent = `测试异常：${err?.message || String(err)}`;
  } finally {
    testConnBtn.disabled = false;
  }
});

// Support Ctrl+S shortcut to save
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveBtn.click();
  }
});

load();
