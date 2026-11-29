/**
 * Smart language detection & site utilities for XFluent.
 * Accurately handles mixed Chinese/English text commonly seen on X (Twitter),
 * ignoring @mentions, URLs, #hashtags, and $cashtags when determining direction.
 */

const URL_RE = /https?:\/\/\S+|www\.\S+/gi;
const HANDLE_RE = /(^|[\s(（[【])@[A-Za-z0-9_]{1,30}\b/g;
const CASHTAG_RE = /(^|[\s(（[【])\$[A-Za-z]{1,10}\b/g;
const HAN_RE = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g;
const LATIN_RE = /[A-Za-z]/g;

/**
 * Strip noisy X/web tokens so handles or URLs don't bias language detection.
 * @param {string} text
 * @returns {string}
 */
export function stripNonLanguageTokens(text) {
  return String(text || '')
    .replace(URL_RE, ' ')
    .replace(HANDLE_RE, '$1 ')
    .replace(CASHTAG_RE, '$1 ');
}

/**
 * Determine translation direction:
 * - 'zh-to-en': Selected text is primarily Chinese (including mixed Chinese + English tech terms)
 * - 'en-to-zh': Selected text is primarily English or another non-Chinese language
 *
 * @param {string} text
 * @returns {{ direction: 'zh-to-en' | 'en-to-zh', sourceLang: string, targetLang: string, hanCount: number, latinCount: number }}
 */
export function detectDirection(text) {
  const cleaned = stripNonLanguageTokens(text);
  const hanMatches = cleaned.match(HAN_RE);
  const latinMatches = cleaned.match(LATIN_RE);

  const hanCount = hanMatches ? hanMatches.length : 0;
  const latinCount = latinMatches ? latinMatches.length : 0;

  // Each Chinese character carries roughly 2.5x–3x the semantic weight of a Latin letter.
  // Mixed Chinese sentences with English technical terms (e.g. "这个 PR 的 refactor 很丝滑")
  // should still resolve to zh-to-en, while English sentences citing a single Chinese word resolve to en-to-zh.
  const isChinese =
    hanCount > 0 &&
    (latinCount === 0 || hanCount * 2.5 >= latinCount * 0.65);

  if (isChinese) {
    return {
      direction: 'zh-to-en',
      sourceLang: '中文',
      targetLang: 'English',
      hanCount,
      latinCount,
    };
  }

  return {
    direction: 'en-to-zh',
    sourceLang: 'English',
    targetLang: '中文',
    hanCount,
    latinCount,
  };
}

/**
 * Flip a direction between zh-to-en and en-to-zh.
 * @param {'zh-to-en' | 'en-to-zh'} direction
 * @returns {{ direction: 'zh-to-en' | 'en-to-zh', sourceLang: string, targetLang: string }}
 */
export function flipDirection(direction) {
  if (direction === 'zh-to-en') {
    return { direction: 'en-to-zh', sourceLang: 'English', targetLang: '中文' };
  }
  return { direction: 'zh-to-en', sourceLang: '中文', targetLang: 'English' };
}

/**
 * Check whether a hostname belongs to X / Twitter.
 * @param {string} hostname
 * @returns {boolean}
 */
export function isXHost(hostname) {
  const host = String(hostname || '').toLowerCase().trim();
  return (
    host === 'x.com' ||
    host.endsWith('.x.com') ||
    host === 'twitter.com' ||
    host.endsWith('.twitter.com')
  );
}
