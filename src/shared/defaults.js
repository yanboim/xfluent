/**
 * Default configuration, OpenAI-compatible provider presets,
 * and semantic translation prompt builders.
 */

export const PROVIDER_PRESETS = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    hint: '性价比极高，中英文语义理解与网感表现优秀',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    hint: '响应快、英文地道，推荐 gpt-4o-mini 或 gpt-4.1-mini',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    hint: '聚合多家大模型，支持 Gemini / Claude / GPT / DeepSeek',
  },
  {
    id: 'siliconflow',
    name: '硅基流动 (SiliconFlow)',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
    hint: '国内直连速度快，支持 Qwen / DeepSeek 等开源模型',
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    hint: '极速推理，流式输出几乎零延迟',
  },
  {
    id: 'ollama',
    name: 'Ollama (本地模型)',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5:7b',
    hint: '本地离线运行，API Key 可留空或填 ollama',
  },
  {
    id: 'custom',
    name: '自定义中转 / 兼容接口',
    baseUrl: '',
    defaultModel: '',
    hint: '任何兼容 OpenAI /v1/chat/completions 协议的服务',
  },
];

export const TRANSLATION_STYLES = {
  natural: {
    label: '地道语义',
    shortLabel: '地道',
    description: '自然流畅、贴合母语表达习惯，拒绝机械翻译腔',
  },
  x_native: {
    label: '推特网感',
    shortLabel: 'X网感',
    description: '简练有梗、还原 X/Twitter 真实口吻与情绪张力',
  },
  precise: {
    label: '专业精准',
    shortLabel: '专业',
    description: '忠实原意、术语准确，适合技术/财经/长文阅读',
  },
};

export const DEFAULT_SETTINGS = {
  enabled: true,
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
  temperature: 0.35,
  triggerMode: 'icon', // 'icon' | 'auto' | 'shortcut'
  style: 'natural', // 'natural' | 'x_native' | 'precise'
  xContextEnhancement: true,
  explainSlang: false,
  stream: true,
  customPrompt: '',
  disabledHosts: [],
  minSelectionLength: 1,
  maxSelectionLength: 4000,
};

/**
 * Normalize a user-supplied Base URL into the full chat completions endpoint.
 * Accepts:
 *   - https://api.openai.com/v1
 *   - https://api.openai.com/v1/
 *   - https://api.openai.com/v1/chat/completions
 *   - https://my-proxy.example.com/openai
 *
 * @param {string} baseUrl
 * @returns {string}
 */
export function buildChatCompletionsUrl(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    throw new Error('请先在插件设置中填写 API Base URL');
  }
  if (/\/chat\/completions$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

/**
 * Build system & user messages for high-quality semantic translation.
 *
 * @param {object} params
 * @param {string} params.text - Selected text to translate
 * @param {'zh-to-en' | 'en-to-zh'} params.direction
 * @param {string} [params.style] - 'natural' | 'x_native' | 'precise'
 * @param {boolean} [params.isXSite]
 * @param {string} [params.tweetContext] - Full surrounding tweet text if partial selection
 * @param {string} [params.authorHandle] - Optional X author handle
 * @param {boolean} [params.explainSlang] - Include brief slang/nuance note
 * @param {boolean} [params.explainOnly] - Deep dive explanation mode triggered from UI button
 * @param {string} [params.customPrompt] - Optional user extra instructions
 * @returns {Array<{ role: 'system' | 'user', content: string }>}
 */
export function buildTranslationMessages({
  text,
  direction,
  style = 'natural',
  isXSite = false,
  tweetContext = '',
  authorHandle = '',
  explainSlang = false,
  explainOnly = false,
  customPrompt = '',
}) {
  if (explainOnly) {
    const sysLines = [
      '你是精通中英双语、互联网文化与 X (Twitter) 社区黑话的资深语言专家。',
      '请用简洁清晰的中文，解读用户选中的片段：',
      '1. 先给出最地道的语义翻译（1 句）；',
      '2. 再提炼其中隐含的梗、双关、俚语、反讽、潜台词或背景语境（2-4 条要点，直击重点，不啰嗦）。',
      '如果片段本身很直白，简短说明语气和用法即可。',
    ];
    if (isXSite) {
      sysLines.push('当前文本来自 X (Twitter)，请特别留意推特常见缩写、梗、行业黑话与社交语境。');
    }
    const userParts = [];
    if (tweetContext && tweetContext.trim() !== text.trim()) {
      userParts.push(`【所在推文语境${authorHandle ? ` (${authorHandle})` : ''}】\n${tweetContext.trim()}`);
    }
    userParts.push(`【需要解读的片段】\n${text.trim()}`);
    return [
      { role: 'system', content: sysLines.join('\n') },
      { role: 'user', content: userParts.join('\n\n') },
    ];
  }

  const isZhToEn = direction === 'zh-to-en';

  const styleRules = {
    natural: isZhToEn
      ? '风格要求：地道自然的母语英文，流畅简洁、贴近真实人类口语与书面交流，避免生硬直译和中式英语（Chinglish）。'
      : '风格要求：地道流畅的现代中文，彻底消除“翻译腔”（避免生硬被动语态、冗长定语堆砌和字面硬译），准确传达原句语气、情绪与潜台词。',
    x_native: isZhToEn
      ? '风格要求：纯正的 X (Twitter) 英语母语网感——短促有力、自然随性、还原吐槽/幽默/犀利观点，像真实欧美推特博主亲手写的帖子一样，绝不要公文腔或教科书腔。'
      : '风格要求：纯正的中文社交媒体/推特网感——自然鲜活、有节奏感，把英文俚语、反讽、热梗和情绪张力精准转换成中文语境下最传神的表达，读起来像中文母语者直接发的推文。',
    precise: isZhToEn
      ? '风格要求：准确专业且自然流畅的英文，保留核心概念与技术/商业术语精度，同时保持母语级可读性。'
      : '风格要求：准确专业且自然流畅的中文，忠实传达技术/财经/观点细节，行业通行缩写（如 LLM、API、PR、GPU）可按中文科技圈习惯自然保留，拒绝生硬翻译腔。',
  };

  const xContextRule = isXSite
    ? isZhToEn
      ? '当前场景为 X (Twitter)：请准确拿捏中文网络热词、科技/AI/加密圈语境和推文互动语气；自然保留 @用户名、#标签、$股票/代币代码、代码片段和链接。'
      : '当前场景为 X (Twitter)：请精准理解推特常见俚语、黑话、梗与反讽（如 ratio, cooked, based, cope, hot take, shipping, skill issue, rent-free, FUD, alpha 等），按真实语境意译，不要字面硬翻；自然保留 @用户名、#标签、$股票/代币代码和专有名词。'
    : '保留专有名词、代码片段、@提及、#标签及原有段落/换行结构。';

  const coreLines = [
    isZhToEn
      ? '你是一位精通中英双语的资深语义翻译专家，擅长将中文精准意译为极其地道、自然、毫无机械感的英文。'
      : '你是一位精通中英双语的资深语义翻译专家，擅长将英文（及其他外语）精准意译为极其地道、流畅、毫无“翻译腔”的中文。',
    '核心原则：',
    '1. 语义优先于字面：先吃透说话人的真实意图、语境、语气（幽默、讽刺、赞叹、吐槽、冷静等），再用地道目标语言重新表达，绝不逐词机械拼凑。',
    `2. ${styleRules[style] || styleRules.natural}`,
    `3. ${xContextRule}`,
    '4. 保持原文的换行与列表结构，不要擅自扩写不存在的观点，也不要遗漏关键信息。',
  ];

  if (explainSlang) {
    coreLines.push(
      '5. 默认直接输出译文，不要加“译文：”等前缀或多余引号。仅当原文包含不易直觉理解的俚语、文化梗、双关或行业黑话时，在译文后空一行，用“💡 语境注：”附 1~2 句极简中文解释；若无特殊梗则只输出译文。'
    );
  } else {
    coreLines.push(
      '5. 只输出最终译文，不要添加任何解释、前缀（如“译文：”或“Translation:”）、后缀或包裹引号。'
    );
  }

  if (customPrompt && customPrompt.trim()) {
    coreLines.push(`用户附加要求：${customPrompt.trim()}`);
  }

  const hasExtraContext =
    tweetContext &&
    tweetContext.trim().length > text.trim().length + 6 &&
    tweetContext.includes(text.trim().slice(0, Math.min(20, text.trim().length)));

  let userContent = text.trim();
  if (hasExtraContext) {
    userContent = [
      `以下是包含选中内容的一整段${isXSite ? '推文' : '上下文'}${authorHandle ? `（作者 ${authorHandle}）` : ''}，仅供理解语境、代词指代和语气，请勿翻译上下文部分：`,
      '"""',
      tweetContext.trim().slice(0, 1200),
      '"""',
      '',
      `请仅将下面【选中文本】语义翻译为${isZhToEn ? '地道英文' : '地道中文'}：`,
      text.trim(),
    ].join('\n');
  }

  return [
    { role: 'system', content: coreLines.join('\n') },
    { role: 'user', content: userContent },
  ];
}

/**
 * Parse a single SSE line from OpenAI-compatible chat completions stream.
 * @param {string} line
 * @returns {{ done?: boolean, delta?: string } | null}
 */
export function parseSseLine(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed || trimmed.startsWith(':')) return null;
  if (!trimmed.startsWith('data:')) return null;

  const payload = trimmed.slice(5).trim();
  if (!payload) return null;
  if (payload === '[DONE]') return { done: true };

  try {
    const json = JSON.parse(payload);
    const choice = json?.choices?.[0];
    if (!choice) return null;
    const content = choice.delta?.content;
    if (typeof content === 'string' && content.length > 0) {
      return { delta: content };
    }
    return null;
  } catch {
    return null;
  }
}
