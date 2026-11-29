import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { detectDirection, flipDirection, isXHost, stripNonLanguageTokens } from '../src/shared/lang.js';
import {
  DEFAULT_SETTINGS,
  PROVIDER_PRESETS,
  buildChatCompletionsUrl,
  buildTranslationMessages,
  parseSseLine,
} from '../src/shared/defaults.js';

const root = path.resolve(import.meta.dirname, '..');
let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log('\nRunning XFluent Extension Verification Suite...\n');

// 1. Manifest & file existence checks
test('manifest.json is valid MV3 and all referenced assets exist', () => {
  const manifestPath = path.join(root, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.name);

  const requiredFiles = [
    ...Object.values(manifest.icons || {}),
    manifest.action?.default_popup,
    manifest.options_page,
    manifest.background?.service_worker,
    ...(manifest.content_scripts || []).flatMap((cs) => cs.js || []),
  ].filter(Boolean);

  for (const rel of requiredFiles) {
    const abs = path.join(root, rel);
    assert.ok(fs.existsSync(abs), `Missing referenced file: ${rel}`);
    assert.ok(fs.statSync(abs).size > 0, `Empty referenced file: ${rel}`);
  }
});

// 2. Syntax check all JS files
test('all JS files pass Node syntax check', () => {
  const jsFiles = [
    'src/shared/lang.js',
    'src/shared/defaults.js',
    'src/background/service-worker.js',
    'src/content/content.js',
    'src/popup/popup.js',
    'src/options/options.js',
  ];
  for (const rel of jsFiles) {
    execFileSync(process.execPath, ['--check', path.join(root, rel)], { stdio: 'pipe' });
  }
});

// 3. Language detection tests
test('detectDirection: pure Chinese -> zh-to-en', () => {
  const r = detectDirection('这个产品的交互设计真的很丝滑，完全没有多余的噪音。');
  assert.equal(r.direction, 'zh-to-en');
  assert.equal(r.sourceLang, '中文');
  assert.equal(r.targetLang, 'English');
});

test('detectDirection: pure English -> en-to-zh', () => {
  const r = detectDirection('This hot take is lowkey unhinged, ngl.');
  assert.equal(r.direction, 'en-to-zh');
  assert.equal(r.sourceLang, 'English');
  assert.equal(r.targetLang, '中文');
});

test('detectDirection: mixed Chinese + English tech terms -> zh-to-en', () => {
  const r = detectDirection('这个 PR 的 refactor 做得很优雅，比 v2 快了 3x');
  assert.equal(r.direction, 'zh-to-en');
});

test('detectDirection: Chinese tweet with @handle, $cashtag, and URL -> zh-to-en', () => {
  const r = detectDirection('@elonmusk 这波操作也太离谱了吧 $TSLA https://x.com/example/status/1234567890');
  assert.equal(r.direction, 'zh-to-en');
});

test('detectDirection: English sentence quoting a single Chinese term -> en-to-zh', () => {
  const r = detectDirection('The concept of "内卷" captures modern hyper-competition really well.');
  assert.equal(r.direction, 'en-to-zh');
});

test('stripNonLanguageTokens removes handles, URLs, and cashtags', () => {
  const stripped = stripNonLanguageTokens('@jack check $BTC at https://x.com/test');
  assert.ok(!stripped.includes('@jack'));
  assert.ok(!stripped.includes('$BTC'));
  assert.ok(!stripped.includes('https://'));
});

test('flipDirection swaps cleanly between zh-to-en and en-to-zh', () => {
  assert.equal(flipDirection('zh-to-en').direction, 'en-to-zh');
  assert.equal(flipDirection('en-to-zh').direction, 'zh-to-en');
});

test('isXHost matches X/Twitter domains and rejects lookalikes', () => {
  assert.equal(isXHost('x.com'), true);
  assert.equal(isXHost('mobile.x.com'), true);
  assert.equal(isXHost('twitter.com'), true);
  assert.equal(isXHost('pro.x.com'), true);
  assert.equal(isXHost('notx.com'), false);
  assert.equal(isXHost('github.com'), false);
});

// 4. URL normalization & presets
test('buildChatCompletionsUrl normalizes variants properly', () => {
  assert.equal(
    buildChatCompletionsUrl('https://api.deepseek.com/v1'),
    'https://api.deepseek.com/v1/chat/completions'
  );
  assert.equal(
    buildChatCompletionsUrl('https://api.openai.com/v1/'),
    'https://api.openai.com/v1/chat/completions'
  );
  assert.equal(
    buildChatCompletionsUrl('https://relay.example.com/v1/chat/completions'),
    'https://relay.example.com/v1/chat/completions'
  );
  assert.throws(() => buildChatCompletionsUrl(''));
});

test('PROVIDER_PRESETS & DEFAULT_SETTINGS are consistent', () => {
  assert.ok(PROVIDER_PRESETS.length >= 6);
  assert.ok(PROVIDER_PRESETS.some((p) => p.id === DEFAULT_SETTINGS.provider));
});

// 5. Semantic prompt construction
test('buildTranslationMessages constructs semantic ZH->EN and EN->ZH prompts with X context', () => {
  const zhToEn = buildTranslationMessages({
    text: '这波直接起飞',
    direction: 'zh-to-en',
    style: 'x_native',
    isXSite: true,
  });
  assert.equal(zhToEn.length, 2);
  assert.equal(zhToEn[0].role, 'system');
  assert.match(zhToEn[0].content, /地道/);
  assert.match(zhToEn[0].content, /X \(Twitter\)/);
  assert.equal(zhToEn[1].content, '这波直接起飞');

  const partialWithContext = buildTranslationMessages({
    text: 'lowkey cooked',
    direction: 'en-to-zh',
    style: 'natural',
    isXSite: true,
    tweetContext: 'Honestly our release pipeline is lowkey cooked right now, fixing it tonight.',
    authorHandle: '@dev_builder',
  });
  assert.match(partialWithContext[1].content, /@dev_builder/);
  assert.match(partialWithContext[1].content, /请勿翻译上下文部分/);
  assert.match(partialWithContext[1].content, /lowkey cooked/);

  const explainMode = buildTranslationMessages({
    text: 'skill issue',
    direction: 'en-to-zh',
    isXSite: true,
    explainOnly: true,
  });
  assert.match(explainMode[0].content, /俚语|黑话/);
});

// 6. SSE chunk parser
test('parseSseLine parses OpenAI SSE chunks, [DONE], comments, and ignores junk', () => {
  assert.equal(parseSseLine(''), null);
  assert.equal(parseSseLine(': keep-alive'), null);
  assert.deepEqual(parseSseLine('data: [DONE]'), { done: true });
  assert.deepEqual(
    parseSseLine('data: {"choices":[{"delta":{"content":"你好"}}]}'),
    { delta: '你好' }
  );
  assert.equal(parseSseLine('data: {"choices":[{"delta":{}}]}'), null);
  assert.equal(parseSseLine('data: {bad json'), null);
});

// 7. Replace translation feature wiring check
test('content.js includes replace button, Draft.js paste strategy, and slang-note stripping', () => {
  const src = fs.readFileSync(path.join(root, 'src/content/content.js'), 'utf8');
  assert.match(src, /xf-replace-btn/);
  assert.match(src, /replaceSelectionTarget/);
  assert.match(src, /new ClipboardEvent\('paste'/);
  assert.match(src, /stripSlangNote/);
  assert.match(src, /preserveSurroundingWhitespace/);
});

console.log(`\nAll ${passed} tests passed.\n`);
