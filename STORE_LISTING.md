# XFluent 上架 Chrome Web Store 完整操作指南

本指南包含上架 Chrome 应用商店所需的**安装包、宣传图、隐私政策页**以及可直接复制粘贴的**审核表单文案**。

---

## 第一步：准备事项（一次性）

1. **注册 Chrome 开发者账号**
   - 访问 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   - 使用 Google 账号登录，支付一次性 **\$5 美元** 注册费（支持 Visa / Mastercard 双币信用卡）。
   - 在左侧 **Account（账号）** 中填写你的联系邮箱并完成邮箱验证。

2. **托管隐私政策页面（必填）**
   - [docs/privacy.html](docs/privacy.html) 和 [PRIVACY.md](PRIVACY.md) 已填入你的联系邮箱 `hello@yanbo.im`。
   - **最简单免费托管方式（GitHub Pages）**：
     1. 将本项目推送到你的 GitHub 公开仓库；
     2. 打开仓库 `Settings → Pages`，Source 选择 `Deploy from a branch`，Branch 选择 `main`、文件夹选择 `/docs`，点击 `Save`；
     3. 约 1 分钟后即可获得公开 HTTPS 链接：`https://<你的用户名>.github.io/<仓库名>/privacy.html`。
   - 也可以直接把 `docs/` 文件夹部署到 Cloudflare Pages 或 Vercel。

---

## 第二步：上传扩展安装包

1. 在开发者控制台点击右上角 **「+ New Item（新增内容）」**。
2. 上传已为你打包好的纯净发布包：
   - **`dist/xfluent-v1.0.0.zip`**（仅包含 `manifest.json`、`icons/`、`src/`，不含测试与文档）
3. 以后每次修改代码发布新版本时：
   - 修改 `manifest.json` 中的 `"version"`（例如改为 `"1.0.1"`）；
   - 运行 `node scripts/package.mjs` 即可重新生成对应版本的 ZIP 包。

---

## 第三步：填写「Store Listing（商品详情）」

### 基础信息
- **Title（标题）**：自动从 `manifest.json` 读取（`XFluent - 大模型语义划词翻译`）
- **Summary（摘要）**：自动从 `manifest.json` 读取
- **Category（类别）**：`Productivity`（效率工具） / `Workflow & Planning`
- **Language（语言）**：`Chinese (Simplified)`（简体中文）

### Detailed Description（详细说明，可直接复制粘贴）

```text
XFluent 是一款基于大模型的网页划词语义翻译插件，专为 X (Twitter) 深度优化，同时支持所有网页。告别生硬的机械直译与“翻译腔”，让你像母语者一样阅读海外推文、撰写地道英文回复。

✨ 核心亮点：

1. 智能中英双向语义互译
- 划选中文 → 自动意译为地道、自然的母语英文，适合在 X 上直接发推或回复评论。
- 划选英文 → 自动意译为流畅、无“翻译腔”的现代中文。
- 自动过滤 @用户名、#标签、$代币/股票代码 与 URL，中英混排技术语句也能准确识别语种。

2. 一键「译文替换」，写推效率翻倍
- 在 X (Twitter) 发推框、评论框或任意网页输入框中写完中文，划词翻译后点击「替换」即可直接将译文写入输入框。
- 深度适配 X 的 Draft.js 编辑器，替换后自动同步字数统计并支持 Ctrl+Z 撤销。

3. 专为 X (Twitter) 打造的语境与热梗理解
- 局部划词时自动读取所在推文的完整上下文，精准消歧并理解推特常见俚语、黑话与反讽（如 cooked, based, ratio, hot take, shipping 等）。
- 内置三种风格随时切换：地道语义 / X 网感 / 专业精准。
- 浮窗提供「解读语境」按钮，遇到隐晦英文梗一键拆解潜台词。

4. 防误触交互 + 流式输出 + 主题自适应
- 默认划词后在光标旁显示悬浮小图标，点击后流式逐字输出，避免误触浪费 Token；也支持切换为“自动弹出”或快捷键 Alt+T / 右键菜单触发。
- Shadow DOM 完全样式隔离，自动匹配 X 的纯黑（Lights Out）、深蓝（Dim）与浅色主题。

5. 自由接入任意 OpenAI 兼容大模型（BYOK，本地优先）
- 内置 DeepSeek、OpenAI、OpenRouter、硅基流动、Groq、Ollama 本地模型及自定义中转站预设。
- API Key 仅保存在你的本地浏览器中，直接请求你指定的模型接口，无开发者后端中转，零数据追踪。
```

### 视觉素材上传（均已按商店严格规范生成，24-bit 不透明 PNG）
- **Store icon（商店图标，128×128）**：`icons/icon128.png`
- **Screenshots（屏幕截图，1280×800，按顺序上传 3 张）**：
  1. `store-assets/screenshot-1-x-composer-replace-1280x800.png`
  2. `store-assets/screenshot-2-x-slang-context-1280x800.png`
  3. `store-assets/screenshot-3-settings-models-1280x800.png`
- **Small promo tile（小型宣传图，440×280）**：
  - `store-assets/promo-small-440x280.png`

---

## 第四步：填写「Privacy Practices（隐私权规范）」— 过审关键！

Chrome 商店审核员通常以英文审核为主，以下英文说明已精准对应扩展代码逻辑，可直接复制填写：

### 1. Single purpose description（单一用途说明）
```text
XFluent provides LLM-powered semantic text-selection translation (auto-detecting Chinese-to-English and English-to-Chinese) on web pages, with contextual optimization and one-click translation replacement for X (Twitter).
```

### 2. Permission justifications（权限理由，逐项粘贴）

- **`storage`**：
  ```text
  Used to save user preferences (trigger mode, translation style, X context toggle, disabled hostnames) and the user-supplied LLM API configuration (Base URL, model name, API key) locally in chrome.storage.local.
  ```

- **`contextMenus`**：
  ```text
  Used to add a right-click context menu item ("XFluent 语义翻译") so users can manually trigger semantic translation on any selected text, even when automatic selection triggers are paused.
  ```

- **`activeTab`**：
  ```text
  Used when the user clicks the extension popup to read the active tab's hostname for the per-site enable/disable toggle, and when the user presses the Alt+T keyboard shortcut to send the translate trigger to the active tab.
  ```

- **Host permissions (`http://*/*`, `https://*/*`) & content script `<all_urls>`**：
  ```text
  This is a Bring-Your-Own-Key (BYOK) LLM translation extension. Broad host permissions are required so (1) the content script can provide selection translation across any website the user reads (with X/Twitter context optimization), and (2) the background service worker can send translation requests directly to any user-configured OpenAI-compatible API endpoint, including custom relays or local model servers (e.g., Ollama on http://localhost:11434).
  ```

### 3. Remote code（远程代码）
- 选择：**`No, I am not using Remote code`**（本扩展 100% 本地静态打包，无任何远程脚本或 `eval`）。

### 4. Data usage（数据使用声明）
- 勾选 **`Website content`**（原因：当用户主动划词并触发翻译时，选中的网页文本及可选的推文上下文会直接发送到用户自行配置的大模型 API）。
- 其他所有隐私项（Personally identifiable info, Health, Financial, Authentication, Personal communications, Location, Web history, User activity）均**不勾选**。
- 勾选底部的 **3 项合规声明复选框**（不出售数据、仅用于核心功能、不用于信贷评估等）。

### 5. Privacy Policy URL（隐私政策网址）
- 填入你在第一步托管好的 `https://<你的用户名>.github.io/<仓库名>/privacy.html`。

---

## 第五步：提交审核（Distribution & Submit）

1. 在 **Distribution（分发）** 中选择 **Public（公开）** 和发布地区（默认 All regions）。
2. 点击右上角 **「Submit for Review（提交审核）」**。
3. **审核时间预期**：因为包含 `<all_urls>` 与 `host_permissions`，Chrome Web Store 会进入人工复核流程，通常需要 **2 ~ 5 个工作日**。
4. 若审核员通过邮件询问测试方式，可回复说明本插件为 BYOK 模式，用户可在设置页填入任意 OpenAI 兼容 API Key 或本地 Ollama 端点测试。
