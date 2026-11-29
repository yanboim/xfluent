# XFluent 隐私政策 / Privacy Policy

**生效日期 / Effective Date:** 2026-11-29  
**扩展名称 / Extension Name:** XFluent - 大模型语义划词翻译

---

## 中文版

XFluent 高度重视您的隐私。本扩展遵循“数据最小化”与“本地优先”原则设计。

### 1. 我们收集哪些数据？
**开发者不收集、不存储、也不出售任何个人身份信息、浏览历史或翻译记录。** 本扩展不包含任何第三方统计分析（Analytics）、广告追踪或遥测代码，也没有开发者自建的后端服务器。

### 2. 本地存储的数据
您在插件设置中填写的配置信息仅存储在您本地浏览器的 `chrome.storage.local` 中，包括：
- 您自行填写的大模型 API Base URL、模型名称与 API Key
- 划词触发模式、翻译风格、X 语境增强开关、自定义提示词及网站禁用名单

上述数据不会同步到开发者服务器，您可随时在设置页清除或通过卸载扩展彻底删除。

### 3. 向您配置的第三方大模型接口发送的数据
仅当您主动触发翻译（例如划词后点击悬浮图标、开启自动弹出划词、按下快捷键 `Alt+T`、点击右键菜单或使用弹窗快捷试译）时，扩展会将以下内容**直接从您的浏览器发送至您自行配置的大模型 API 地址**（如 DeepSeek、OpenAI、OpenRouter、本地 Ollama 等）：
- 您当前选中的文本片段
- 若您在 `x.com` / `twitter.com` 上启用了“X 推文语境增强”且只划选了推文中的局部句子，将附带该条推文的公开文本上下文（仅供模型消歧，不会被存储）

您所选大模型服务商对请求内容的处理受其各自的隐私政策约束。若您使用本地模型（如 Ollama），所有数据均保留在您的本机内，不经互联网传输。

### 4. 权限说明
- `storage`：在本地保存您的模型配置与使用偏好。
- `contextMenus`：提供右键菜单“XFluent 语义翻译”。
- `activeTab`：读取当前标签页域名以支持“在当前网站暂停”开关，并响应快捷键触发。
- `host_permissions` (`http://*/*`, `https://*/*`)：允许后台 Service Worker 直接请求您自行填写的任意 OpenAI 兼容大模型接口（含中转站及本地 `localhost` 模型）。

### 5. 联系我们
如对本隐私政策有任何疑问，请联系开发者：`hello@yanbo.im`。

---

## English Version

XFluent respects your privacy and is designed with a local-first, zero-tracking architecture.

### 1. Data Collection
**The developer does not collect, store, sell, or share any personal data, browsing history, or translation history.** XFluent contains no analytics, telemetry, ads, or developer-operated backend servers.

### 2. Local Storage
Your settings are stored exclusively on your device using Chrome's `chrome.storage.local` API:
- Your configured LLM API Base URL, model name, and API Key
- Trigger mode, semantic translation style, X context toggle, custom prompt, and disabled hostnames

You can remove all stored data at any time by clearing extension data or uninstalling XFluent.

### 3. Data Sent to Your Configured LLM Provider
Only when you explicitly trigger a translation (via the floating icon, auto-popup mode, `Alt+T` shortcut, context menu, or popup scratchpad), XFluent sends the following directly from your browser to the **LLM API endpoint you configured**:
- The text you selected for translation
- If you are on `x.com` / `twitter.com` with "X Context Enhancement" enabled and selected a partial phrase, the surrounding tweet text as semantic context

Handling of these requests is governed by the privacy policy of the LLM provider you choose. If you use a local endpoint (e.g., Ollama on `localhost`), no data leaves your device.

### 4. Permissions Justification
- `storage`: Saves user preferences and user-supplied API configuration locally.
- `contextMenus`: Adds the right-click "XFluent Semantic Translate" menu item.
- `activeTab`: Reads the active tab's hostname for per-site toggling and forwards keyboard shortcuts.
- `host_permissions` (`http://*/*`, `https://*/*`): Required for the background Service Worker to send translation requests directly to any user-configured OpenAI-compatible API endpoint (including custom relays and local models).

### 5. Contact
If you have questions about this Privacy Policy, please contact: `hello@yanbo.im`.
