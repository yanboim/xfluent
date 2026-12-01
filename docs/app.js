(() => {
  const ORIGINAL_CN = '这只是一个梗，不要太在意了';
  const STYLE_OUTPUTS = {
    natural: "It's just a meme, don't take it too seriously.",
    x_native: "It's literally just a meme, chill lol",
    precise: 'This is merely an internet joke; there is no need to take it seriously.',
  };

  const I18N = {
    zh: {
      'nav.compare': '语义对比',
      'nav.features': '核心特性',
      'nav.install': '快速安装',
      'nav.privacy': '隐私安全',
      'nav.faq': '常见问题',
      'hero.badge': 'Chrome Manifest V3 · 专为 X (Twitter) 深度优化',
      'hero.title': '划词即语义翻译，<br />写推<span class="accent-text">一键替换</span>地道英文',
      'hero.sub': '告别机械直译与生硬翻译腔。XFluent 智能识别中英互译，读取 X 推文上下文精准解梗，并在发推与评论框中一键替换译文。',
      'hero.ctaInstall': '立即安装扩展',
      'hero.ctaGithub': '查看开源代码',
      'hero.trust1': '零依赖 · 零追踪',
      'hero.trust2': 'API Key 仅存本地',
      'hero.trust3': '支持主流云端与本地模型',
      'demo.tabComposer': '发推一键替换演示',
      'demo.tabSlang': 'X 热梗语境解读演示',
      'demo.composeTitle': '发帖 / Compose on X',
      'demo.reset': '↺ 重置演示',
      'demo.postBtn': '发布 Post',
      'demo.styleNatural': '地道',
      'demo.styleX': 'X网感',
      'demo.stylePrecise': '专业',
      'demo.replaceBtn': '点击试用「替换」',
      'demo.replacedBtn': '已替换 ✓',
      'demo.copyBtn': '复制',
      'demo.copiedBtn': '已复制 ✓',
      'demo.xContextTag': 'X 语境',
      'demo.toggleExplainHide': '收起语境解读',
      'demo.toggleExplainShow': '💡 解读语境',
      'demo.ctxAware': '已结合整条推文消歧',
      'demo.caption': '↑ 上方为可交互演示：切换「地道 / X网感 / 专业」或直接点击「替换」体验真实写推流程',
      'compare.kicker': '语义翻译 vs 传统机翻',
      'compare.title': '读起来像母语者，而不是翻译软件',
      'compare.sub': '结合推文语境、语气情绪与中英混排习惯，真正理解你想表达的意思。',
      'compare.mt': '传统机翻',
      'compare.mixedBad': '常因夹杂英文单词误判语种，或生硬直译',
      'features.kicker': '核心能力',
      'features.title': '为高频 X 用户与深度网页阅读打磨的每一处细节',
      'features.f1Title': '智能中英双向识别',
      'features.f1Desc': '自动过滤 @用户名、#标签、$股票代码与链接干扰；对中英混排文本做语义加权，默认划中文翻英文、划英文翻中文。',
      'features.f2Title': '发推一键「译文替换」',
      'features.f2Desc': '原生适配 X 的 Draft.js 编辑器与常见网页输入框，点击「替换」直接写入译文，同步更新字数圆环并支持 Ctrl+Z 撤销。',
      'features.f3Title': 'X 推文语境增强 & 解梗',
      'features.f3Desc': '局部划词自动结合整条推文上下文消除指代歧义；遇到晦涩俚语、双关或反讽，一键点击「解读语境」看清潜台词。',
      'features.f4Title': '流式输出 + 防误触交互',
      'features.f4Desc': '默认划词显示小图标点击触发，避免误触消耗 Token；SSE 逐字流式渲染，关闭浮窗自动中止请求；随时切换自动弹出或 Alt+T。',
      'features.f5Title': 'Shadow DOM 主题自适应',
      'features.f5Desc': '样式完全隔离不破坏页面布局，自动识别并匹配 X 的纯黑（Lights Out）、深蓝（Dim）与浅色主题，浮窗可自由拖拽。',
      'features.f6Title': '自由接入大模型（BYOK）',
      'features.f6Desc': '兼容标准 OpenAI 协议，支持接入主流云端大模型、本地离线模型与自定义中转服务，按你的速度与成本偏好自由切换。',
      'install.kicker': '3 步快速开始',
      'install.title': '1 分钟装好，即刻开启母语级 X 体验',
      'install.sub': '兼容 Chrome、Edge、Brave、Arc 等所有 Chromium 内核浏览器。',
      'install.s1Title': '获取并加载扩展',
      'install.s1Desc': 'Chrome 应用商店审核中，你现在就可以通过 GitHub 零构建直接本地加载（无需 npm install）：',
      'install.s1Note': '打开 <code>chrome://extensions/</code> → 开启「开发者模式」→ 点击「加载已解压的扩展程序」选择仓库目录即可。',
      'install.s2Title': '配置你的大模型 API',
      'install.s2Desc': '点击浏览器工具栏的 XFluent 图标进入设置页，填入你常用的主流云端大模型、本地模型或自定义兼容中转接口，点击一键测试试译即可保存。',
      'install.s3Title': '划词即译 · 一键替换',
      'install.s3Desc': '打开 X (Twitter) 或任意网页，划选英文看地道中文，或在发推框划选中文点击「替换」直接变成母语英文；按 Alt+T 或右键也可随时呼出。',
      'privacy.kicker': '隐私与安全承诺',
      'privacy.title': '你的 API Key 和翻译内容，绝不经过第三方中转',
      'privacy.desc': 'XFluent 坚持本地优先、零追踪架构。扩展完全开源透明，不包含任何统计分析或广告代码，你可以随时查阅源码。',
      'privacy.readPolicy': '阅读完整隐私政策 →',
      'privacy.p1Title': '零自建后端服务器',
      'privacy.p1Desc': '请求直接从你的浏览器发出，直连你配置的模型接口。',
      'privacy.p2Title': '仅本地存储配置',
      'privacy.p2Desc': '密钥与偏好仅存于 chrome.storage.local，卸载即彻底清除。',
      'privacy.p3Title': '支持 100% 本地离线模型',
      'privacy.p3Desc': '连接本机模型服务时，翻译内容全程不离开你的电脑。',
      'faq.title': '常见问题',
      'faq.q1': 'XFluent 是免费的吗？使用成本高吗？',
      'faq.a1': 'XFluent 扩展本身完全免费且开源，采用 BYOK（自带密钥）模式。划词翻译单次消耗的 Token 极少，配合主流高性价比大模型几乎可以忽略不计；如果连接本地模型服务则完全零费用。',
      'faq.q2': '为什么默认划词后显示小图标，而不是直接自动翻译？',
      'faq.a2': '为了避免你日常浏览网页或复制文字时频繁误触而浪费大模型 Token。如果你更喜欢松开鼠标立刻翻译，可以在插件弹窗里一键切换为「自动弹出」模式，或者随时用 Alt+T 快捷键触发。',
      'faq.q3': '在 X 发推框点击「替换」后，字数统计会正常更新吗？',
      'faq.a3': '会的。XFluent 针对 X 的 Draft.js 编辑器做了专项适配，通过合成剪贴板粘贴事件更新编辑器内部状态，不仅会同步刷新右侧字数圆环，还原生支持 Ctrl+Z 一键撤销回中文原文。',
      'faq.q4': '除了 X (Twitter)，其他网站也能用吗？',
      'faq.a4': '默认全网页生效，涵盖新闻、技术文档、GitHub、Reddit 等任意网站；当检测到你处于 x.com / twitter.com 时会自动开启推文上下文增强。你也随时可以在弹窗中关闭指定网站的划词触发。',
      'faq.q5': '支持 Edge、Brave、Arc 等浏览器吗？',
      'faq.a5': '完全支持。只要是基于 Chromium 内核且支持 Chrome Manifest V3 扩展的桌面浏览器均可流畅运行。',
      'footer.tagline': '大模型语义划词翻译',
      'footer.privacy': '隐私政策',
    },
    en: {
      'nav.compare': 'Comparison',
      'nav.features': 'Features',
      'nav.install': 'Install',
      'nav.privacy': 'Privacy',
      'nav.faq': 'FAQ',
      'hero.badge': 'Chrome Manifest V3 · Built for X (Twitter)',
      'hero.title': 'Semantic translation,<br /><span class="accent-text">one-click replace</span> on X',
      'hero.sub': 'Ditch robotic literal translations. XFluent auto-detects Chinese & English, reads surrounding X post context to decode slang, and replaces selected text directly in your compose box.',
      'hero.ctaInstall': 'Install Extension',
      'hero.ctaGithub': 'View on GitHub',
      'hero.trust1': 'Zero dependencies · Zero tracking',
      'hero.trust2': 'Local-only API keys',
      'hero.trust3': 'Cloud & local LLM ready',
      'demo.tabComposer': 'Compose & Replace Demo',
      'demo.tabSlang': 'X Slang & Context Demo',
      'demo.composeTitle': 'Compose on X',
      'demo.reset': '↺ Reset Demo',
      'demo.postBtn': 'Post',
      'demo.styleNatural': 'Natural',
      'demo.styleX': 'X Native',
      'demo.stylePrecise': 'Precise',
      'demo.replaceBtn': 'Try "Replace"',
      'demo.replacedBtn': 'Replaced ✓',
      'demo.copyBtn': 'Copy',
      'demo.copiedBtn': 'Copied ✓',
      'demo.xContextTag': 'X Context',
      'demo.toggleExplainHide': 'Hide Nuance',
      'demo.toggleExplainShow': '💡 Explain Slang',
      'demo.ctxAware': 'Context-aware disambiguation',
      'demo.caption': '↑ Interactive demo: switch styles (Natural / X Native / Precise) or click "Replace" to see live compose replacement',
      'compare.kicker': 'Semantic vs Literal MT',
      'compare.title': 'Reads like a native speaker, not translation software',
      'compare.sub': 'Understands tone, internet culture, surrounding tweet context, and mixed Chinese-English phrasing.',
      'compare.mt': 'Literal MT',
      'compare.mixedBad': 'Often misdetects language on mixed text or translates awkwardly word-for-word',
      'features.kicker': 'Core Capabilities',
      'features.title': 'Crafted for daily X power users and deep web reading',
      'features.f1Title': 'Smart ZH ↔ EN Detection',
      'features.f1Desc': 'Ignores @handles, #hashtags, $cashtags, and URLs while weighting Han characters so mixed tech posts always resolve accurately.',
      'features.f2Title': 'One-Click Translation Replace',
      'features.f2Desc': 'Engineered for X\'s Draft.js composer and web inputs: replaces text cleanly, syncs the character ring, and keeps native Ctrl+Z undo.',
      'features.f3Title': 'X Context & Slang Breakdown',
      'features.f3Desc': 'Captures the surrounding tweet when you highlight a phrase to disambiguate pronouns, sarcasm, and community slang on demand.',
      'features.f4Title': 'SSE Streaming + Zero Accidents',
      'features.f4Desc': 'Defaults to a crisp floating trigger icon to save tokens, streams word-by-word, aborts on dismiss, and supports Alt+T or auto-popup.',
      'features.f5Title': 'Shadow DOM & Theme Sync',
      'features.f5Desc': 'Completely isolated styles that adapt automatically to X Lights Out, Dim, and Light themes with draggable floating cards.',
      'features.f6Title': 'Bring Your Own Model (BYOK)',
      'features.f6Desc': 'Works with mainstream cloud LLMs, local model servers, and any custom OpenAI-compatible endpoint—configure whichever provider you prefer.',
      'install.kicker': '3-Step Quick Start',
      'install.title': 'Up and running in under a minute',
      'install.sub': 'Compatible with Chrome, Edge, Brave, Arc, and all Chromium browsers.',
      'install.s1Title': 'Load the Extension',
      'install.s1Desc': 'While Chrome Web Store review completes, load the zero-build extension directly from GitHub (no npm install required):',
      'install.s1Note': 'Open <code>chrome://extensions/</code> → enable Developer Mode → click "Load unpacked" and pick the cloned folder.',
      'install.s2Title': 'Connect Your LLM API',
      'install.s2Desc': 'Click the XFluent toolbar icon to open Settings, add your preferred cloud or local OpenAI-compatible API endpoint, and run the built-in test.',
      'install.s3Title': 'Highlight, Translate & Replace',
      'install.s3Desc': 'Select any text on X or across the web to get fluent semantic translations—or hit "Replace" inside compose boxes to swap text instantly.',
      'privacy.kicker': 'Privacy & Security',
      'privacy.title': 'Your API keys and text never touch our servers',
      'privacy.desc': 'XFluent is open source, local-first, and zero-tracking. No analytics, no ads, and no developer proxy in the middle.',
      'privacy.readPolicy': 'Read Privacy Policy →',
      'privacy.p1Title': 'Zero Developer Backend',
      'privacy.p1Desc': 'Requests go directly from your browser to the model endpoint you configure.',
      'privacy.p2Title': 'Local-Only Storage',
      'privacy.p2Desc': 'Keys and settings live strictly in chrome.storage.local and clear on uninstall.',
      'privacy.p3Title': '100% Offline Local Model Ready',
      'privacy.p3Desc': 'Point to a local model server on localhost so text never leaves your machine.',
      'faq.title': 'Frequently Asked Questions',
      'faq.q1': 'Is XFluent free to use?',
      'faq.a1': 'Yes. XFluent is completely free and open source under a Bring-Your-Own-Key (BYOK) model. Single selection translations use tiny token counts, or run at zero cost with local models.',
      'faq.q2': 'Why does it show a small icon instead of translating immediately on highlight?',
      'faq.a2': 'To prevent accidental token spend while reading or copying text. You can switch to Auto-Popup mode anytime in the popup menu, or press Alt+T on demand.',
      'faq.q3': 'Does "Replace" update X\'s character counter properly?',
      'faq.a3': 'Yes. XFluent dispatches a Draft.js-compatible synthetic paste event so X\'s internal editor state and character counter ring stay in sync, and Ctrl+Z undo works natively.',
      'faq.q4': 'Does it work outside X (Twitter)?',
      'faq.a4': 'Yes, it works on every website by default—news, docs, GitHub, Reddit—while automatically activating tweet context enhancement on x.com and twitter.com.',
      'faq.q5': 'Does it support Edge, Brave, or Arc?',
      'faq.a5': 'Yes. Any desktop Chromium browser supporting Chrome Manifest V3 extensions runs XFluent seamlessly.',
      'footer.tagline': 'LLM Semantic Selection Translator',
      'footer.privacy': 'Privacy Policy',
    },
  };

  let currentLang = localStorage.getItem('xfluent_site_lang') || 'zh';
  let currentTheme = localStorage.getItem('xfluent_site_theme') || 'dark';
  let currentStyle = 'natural';
  let isReplaced = false;
  let streamTimer = null;

  const langToggle = document.getElementById('langToggle');
  const themeToggle = document.getElementById('themeToggle');
  const demoTabs = document.querySelectorAll('.demo-tab');
  const demoComposer = document.getElementById('demoComposer');
  const demoSlang = document.getElementById('demoSlang');
  const demoStyleSwitcher = document.getElementById('demoStyleSwitcher');
  const demoCard1Output = document.getElementById('demoCard1Output');
  const demoSelectedSpan = document.getElementById('demoSelectedSpan');
  const demoCharCount = document.getElementById('demoCharCount');
  const demoRingCircle = document.getElementById('demoRingCircle');
  const demoReplaceBtn = document.getElementById('demoReplaceBtn');
  const demoReplaceLabel = document.getElementById('demoReplaceLabel');
  const demoCopyBtn = document.getElementById('demoCopyBtn');
  const demoResetBtn = document.getElementById('demoResetBtn');
  const demoExplainToggle = document.getElementById('demoExplainToggle');
  const demoSlangNote = document.getElementById('demoSlangNote');
  const copyCloneBtn = document.getElementById('copyCloneBtn');
  const cloneCmd = document.getElementById('cloneCmd');

  function t(key) {
    return I18N[currentLang]?.[key] ?? I18N.zh[key] ?? key;
  }

  function applyTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('xfluent_site_theme', currentTheme);
  }

  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
    localStorage.setItem('xfluent_site_lang', currentLang);
    langToggle.textContent = currentLang === 'zh' ? 'EN' : '中文';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key === 'demo.replaceBtn' && isReplaced) {
        el.textContent = t('demo.replacedBtn');
      } else if (key === 'demo.toggleExplain') {
        el.textContent = demoSlangNote.hidden
          ? t('demo.toggleExplainShow')
          : t('demo.toggleExplainHide');
      } else {
        el.textContent = t(key);
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      el.innerHTML = t(key);
    });
  }

  function updateCharCounter(text) {
    const len = text.length;
    demoCharCount.textContent = `${len} / 280`;
    const ratio = Math.min(1, len / 280);
    const circumference = 56.5;
    demoRingCircle.setAttribute('stroke-dashoffset', String((circumference * (1 - ratio)).toFixed(1)));
  }

  function streamText(targetEl, fullText) {
    clearInterval(streamTimer);
    targetEl.textContent = '';
    let i = 0;
    streamTimer = setInterval(() => {
      i += 2;
      targetEl.textContent = fullText.slice(0, i);
      if (i >= fullText.length) {
        clearInterval(streamTimer);
      }
    }, 16);
  }

  function resetComposerDemo() {
    isReplaced = false;
    demoSelectedSpan.textContent = ORIGINAL_CN;
    demoSelectedSpan.className = 'mock-selected';
    updateCharCounter(ORIGINAL_CN);
    demoReplaceBtn.classList.remove('done');
    demoReplaceLabel.textContent = t('demo.replaceBtn');
    demoResetBtn.hidden = true;
  }

  // Theme & Language switches
  themeToggle.addEventListener('click', () => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  langToggle.addEventListener('click', () => {
    applyLang(currentLang === 'zh' ? 'en' : 'zh');
  });

  // Demo tab switching
  demoTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.demo;
      demoTabs.forEach((b) => {
        const active = b.dataset.demo === target;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      demoComposer.hidden = target !== 'composer';
      demoSlang.hidden = target !== 'slang';
    });
  });

  // Style switcher in Demo 1
  demoStyleSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-style]');
    if (!btn) return;
    currentStyle = btn.dataset.style;
    demoStyleSwitcher.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === currentStyle);
    });
    const nextText = STYLE_OUTPUTS[currentStyle] || STYLE_OUTPUTS.natural;
    streamText(demoCard1Output, nextText);
    if (isReplaced) {
      demoSelectedSpan.textContent = nextText;
      updateCharCounter(nextText);
    }
  });

  // Interactive Replace button
  demoReplaceBtn.addEventListener('click', () => {
    const replacement = STYLE_OUTPUTS[currentStyle] || STYLE_OUTPUTS.natural;
    clearInterval(streamTimer);
    demoCard1Output.textContent = replacement;

    isReplaced = true;
    demoSelectedSpan.className = 'mock-replaced-flash';
    demoSelectedSpan.textContent = replacement;
    updateCharCounter(replacement);

    demoReplaceBtn.classList.add('done');
    demoReplaceLabel.textContent = t('demo.replacedBtn');
    demoResetBtn.hidden = false;
  });

  demoResetBtn.addEventListener('click', resetComposerDemo);

  demoCopyBtn.addEventListener('click', async () => {
    const text = STYLE_OUTPUTS[currentStyle] || STYLE_OUTPUTS.natural;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    demoCopyBtn.textContent = t('demo.copiedBtn');
    setTimeout(() => {
      demoCopyBtn.textContent = t('demo.copyBtn');
    }, 1500);
  });

  // Demo 2 explain toggle
  demoExplainToggle.addEventListener('click', () => {
    demoSlangNote.hidden = !demoSlangNote.hidden;
    demoExplainToggle.textContent = demoSlangNote.hidden
      ? t('demo.toggleExplainShow')
      : t('demo.toggleExplainHide');
  });

  // Copy clone command
  copyCloneBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cloneCmd.textContent.trim());
    } catch {
      // ignore
    }
    copyCloneBtn.textContent = t('demo.copiedBtn');
    setTimeout(() => {
      copyCloneBtn.textContent = t('demo.copyBtn');
    }, 1500);
  });

  applyTheme(currentTheme);
  applyLang(currentLang);
  updateCharCounter(ORIGINAL_CN);
})();
