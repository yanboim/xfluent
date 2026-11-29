<div align="center">

<img src="icons/icon128.png" alt="XFluent Logo" width="84" height="84" />

# XFluent

**专为 X (Twitter) 深度优化的大模型语义划词翻译 Chrome 插件**

告别生硬直译与“翻译腔”，智能中英互译 · X 推文语境解梗 · 发推一键译文替换

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-1D9BF0?style=flat-square&logo=googlechrome&logoColor=white)](manifest.json)
[![Zero Build](https://img.shields.io/badge/Build-Zero%20Dependencies-00BA7C?style=flat-square)](manifest.json)
[![OpenAI Compatible](https://img.shields.io/badge/LLM-OpenAI%20Compatible-6366F1?style=flat-square)](src/shared/defaults.js)
[![Privacy First](https://img.shields.io/badge/Privacy-Local%20Only-0F172A?style=flat-square)](PRIVACY.md)

[效果预览](#效果预览) · [语义对比](#为什么选择-xfluent) · [核心特性](#核心特性) · [支持模型](#支持的模型服务商) · [快速安装](#快速安装) · [开发与打包](#开发测试与打包)

</div>

---

## 效果预览

### 1. 写中文发推，一键替换地道英文
在 X (Twitter) 发推框或评论区输入中文，划词翻译后点击 **「替换」**，译文直接写入 Draft.js 编辑器，同步更新右侧字数圆环并支持 `Ctrl+Z` 撤销。

![X 发推中文转地道英文并一键替换](store-assets/screenshot-1-x-composer-replace-1280x800.png)

### 2. 读懂推特俚语热梗，自适应暗黑主题
在 `x.com` / `twitter.com` 局部划词时自动读取整条推文上下文消歧，一键点击 **「解读语境」** 拆解俚语、反讽与潜台词；Shadow DOM 样式隔离，自动匹配纯黑（Lights Out）/ 深蓝（Dim）/ 浅色主题。

![X 暗黑主题与推特语境热梗解读](store-assets/screenshot-2-x-slang-context-1280x800.png)

### 3. 自由接入任意 OpenAI 兼容大模型（BYOK，本地优先）
内置 DeepSeek、OpenAI、OpenRouter、硅基流动、Groq 与本地 Ollama 预设，支持一键测试连通性与实测语义翻译；API Key 仅存储在本地浏览器，不经任何开发者服务器转发。

![大模型 API 配置与实时语义测试](store-assets/screenshot-3-settings-models-1280x800.png)

---

## 为什么选择 XFluent？

传统机器翻译按字面拼接，在刷 X / 写英文推文时经常翻车；XFluent 结合大模型语义理解与推文上下文，还原真实说话语气：

| 原文 | 传统机翻 | XFluent 语义翻译 |
| --- | --- | --- |
| `这只是一个梗，不要太在意了` | This is just a stem, don't care too much | `It's just a meme, don't take it too seriously.` |
| `Our release pipeline is lowkey cooked` | 我们的发布管道低调地煮熟了 | `说实话我们的发布流程现在有点崩了` |
| `这个 PR 的 refactor 很丝滑，比 v2 快了 3x` | *(常因夹杂英文误判语种)* | 自动识别为中文 → `This PR refactor is super clean—3x faster than v2.` |

---

## 核心特性

- **智能中英双向互译**：自动过滤 `@用户名`、`#标签`、`$股票/代币代码` 与 URL 干扰；针对中英混排内容做字符语义加权，默认 **中文 → 地道英文**、**英文 → 流畅中文**。
- **一键「译文替换」**：深度适配 X 的 Draft.js 富文本编辑器（以及常规 `<textarea>` / `<input>` / `contenteditable` / 网页正文），写推润色无需“复制 → 粘贴”，且保留前后空格、自动剔除语境注、支持 `Ctrl+Z` 撤销。
- **X (Twitter) 专属语境增强**：划选推文中的短语或半句时，自动提取所在推文上下文与作者信息辅助消歧（仅翻译选中内容），精准处理 `cooked`、`based`、`ratio`、`hot take`、`shipping`、`skill issue` 等社区黑话。
- **三种语义风格 + 一键解梗**：浮窗顶部随时切换 **地道语义** / **X 网感** / **专业精准**；遇到隐晦双关或海外社区梗，点击底部 **「解读语境」** 即可快速看懂背景。
- **防误触 + 实时流式体验**：默认划词后显示悬浮小图标，点击后 SSE 流式逐字输出（避免误触浪费 Token）；关闭浮窗自动中止请求；支持切换“自动弹出”或“仅快捷键 `Alt+T` / 右键菜单触发”。
- **工具栏快捷写推框**：点击浏览器右上角插件图标，即可在弹窗内直接输入中文生成英文推文或粘贴速译，随时开关单站启用状态。

---

## 支持的模型服务商

兼容所有 OpenAI `/v1/chat/completions` 协议接口，内置常用预设：

| 服务商 | 默认 Base URL | 推荐模型示例 | 特点 |
| --- | --- | --- | --- |
| **DeepSeek** | `https://api.deepseek.com/v1` | `deepseek-chat` | 性价比高，中英文语感与网感表现出色 |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4o-mini` | 响应快、英文地道自然 |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `google/gemini-2.5-flash` | 一键切换 Gemini / Claude / GPT / DeepSeek |
| **硅基流动** | `https://api.siliconflow.cn/v1` | `Qwen/Qwen2.5-7B-Instruct` | 国内直连速度快，模型丰富 |
| **Groq** | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` | 极速流式推理，几乎零延迟 |
| **Ollama (本地)** | `http://localhost:11434/v1` | `qwen2.5:7b` | 100% 本地离线运行，无需 API Key |
| **自定义中转站** | 自由填写 | 任意兼容模型 | 支持任意第三方中转或自建网关 |

---

## 快速安装

### 方式一：本地加载（开发者模式，零构建）

1. 克隆或下载本仓库：
   ```bash
   git clone https://github.com/yanboim/xfluent.git
   ```
2. 在 Chrome / Edge / Brave 地址栏输入 `chrome://extensions/` 回车。
3. 打开右上角 **「开发者模式」** 开关。
4. 点击 **「加载已解压的扩展程序」**，选择 `xfluent` 项目根目录（包含 `manifest.json`）。
5. 点击浏览器右上角固定 **XFluent** 图标 → 进入 **「模型配置与高级设置」**：
   - 选择预设服务商（或填写自定义 Base URL 与模型名）
   - 填入你的 API Key
   - 点击 **「测试连接并试译推特俚语」**，验证通过后自动保存即可开始使用。

### 方式二：Chrome Web Store

即将上架 Chrome 应用商店（上架素材、隐私政策页与提交清单已内置在 [STORE_LISTING.md](STORE_LISTING.md) 中）。

---

## 交互与快捷键一览

| 操作 | 功能说明 |
| --- | --- |
| 鼠标划词 → 点击悬浮图标 | 触发流式语义翻译（可在弹窗中切换为“自动弹出”） |
| `Alt + T` | 快捷键立即翻译当前选中文本 |
| 右键菜单 → **XFluent 语义翻译** | 任意网页（含禁用名单内网页）随时手动触发 |
| 浮窗顶部 `中文 → English ⇅` | 一键翻转翻译方向并重译 |
| 浮窗顶部 `地道 / X网感 / 专业` | 切换表达风格并立即重译 |
| 浮窗底部 **替换** | 将译文直接替换原文（适配 X 发推/回复框，支持 `Ctrl+Z` 撤销） |
| 浮窗底部 **解读语境** | 针对 X 热梗、俚语、反讽输出简明中文语境拆解 |
| 拖拽浮窗顶栏 | 自由移动浮窗位置，避免遮挡阅读 |
| `Esc` 或点击空白处 | 关闭浮窗并中止进行中的大模型请求 |

---

## 隐私与安全

- **零追踪、零自建后端**：插件不包含任何统计分析、广告追踪或开发者中转服务器。
- **本地存储**：API Key、模型配置与偏好设置仅保存在本机浏览器的 `chrome.storage.local` 中。
- **按需直连**：仅在你主动触发翻译时，将选中文本（及可选的推文上下文）直接发送至你自己配置的 LLM 接口。

详细条款请参阅 [PRIVACY.md](PRIVACY.md) 或在线页面（开启 GitHub Pages 后访问 `https://yanboim.github.io/xfluent/privacy.html`）。

---

## 开发、测试与打包

本项目采用纯原生 ES Modules + Manifest V3，无需安装任何 npm 依赖（仅需 Node.js 18+ 运行测试与打包脚本）：

```bash
# 运行全部 15 项自动化测试（Manifest 校验、语法检查、中英混排识别、Prompt 与 SSE 解析）
node tests/run-tests.mjs

# 生成 Chrome Web Store 纯净发布包 dist/xfluent-v<version>.zip
node scripts/package.mjs
```

### 目录结构

```text
├── manifest.json                    # Chrome Manifest V3 清单
├── icons/                           # 16 / 32 / 48 / 128px 扩展图标
├── src/
│   ├── shared/
│   │   ├── lang.js                  # 智能中英/混排语种识别与 X 域名判断
│   │   └── defaults.js              # 服务商预设、语义翻译 Prompt 模板与 SSE 解析
│   ├── background/
│   │   └── service-worker.js        # 后台流式大模型请求、连接测试、右键菜单与快捷键
│   ├── content/
│   │   └── content.js               # Shadow DOM 划词浮窗、主题自适应、X 语境提取与译文替换
│   ├── popup/                       # 工具栏快捷控制面板 + 写推/试译输入框
│   └── options/                     # 模型配置、风格偏好、自定义 Prompt 与连通性测试页
├── docs/privacy.html                # GitHub Pages 可直接托管的中英双语隐私政策页
├── store-assets/                    # Chrome Web Store 宣传图与产品示意图
├── scripts/package.mjs              # 零依赖纯净 ZIP 打包脚本
├── tests/run-tests.mjs              # 自动化验证测试套件
├── PRIVACY.md                       # 隐私政策 Markdown 版
└── STORE_LISTING.md                 # Chrome Web Store 上架指南与审核表单文案
```
