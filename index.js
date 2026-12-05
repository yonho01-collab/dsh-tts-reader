// Host 半：注册 read_aloud 工具 + 提供音频 HTTP 路由（浏览器据此播放）

import { synthesize, validateRequest, FORMAT_RULES, DEFAULT_MODEL } from './tts.js';
import { cleanForSpeech, chunkText } from './speech-text.js';
import { findVoice, VOICES, DEFAULT_VOICE, LANGUAGES } from './voices.js';
import { countBillable, estimateCost, estimateDuration } from './billing.js';
import { stripTags, parseTags, ALL_TAGS, CONTROL_TAGS, PARALINGUISTIC_TAGS, BIDIRECTIONAL_TAGS, ZH_ALIASES } from './tags.js';
import { CASES } from './cases.js';

export const name = 'tts-reader';
export const inject = ['tools', 'webServer'];

// 内存音频缓存：合成的 mp3 存在这里，浏览器通过 /tts-reader/audio/<id> 取。
// 有上限，避免长会话把内存撑爆。
const AUDIO_CACHE = new Map();
const CACHE_MAX = 40;
const CACHE_TTL_MS = 30 * 60 * 1000;

function cachePut(id, audio, mime) {
  AUDIO_CACHE.set(id, { audio, mime, at: Date.now() });
  // 超限时丢最旧的
  while (AUDIO_CACHE.size > CACHE_MAX) {
    const oldest = AUDIO_CACHE.keys().next().value;
    AUDIO_CACHE.delete(oldest);
  }
}
function cacheSweep() {
  const now = Date.now();
  for (const [k, v] of AUDIO_CACHE) if (now - v.at > CACHE_TTL_MS) AUDIO_CACHE.delete(k);
}

const AUDIO_PREFIX = '/tts-reader/audio/';
const ENDPOINT_DISPLAY = 'https://voice.cn-beijing.volces.com/api/v3/text-to-speech/{voice_id}/streaming';

function jsonReply(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 2e6) { reject(new Error('请求体过大')); req.destroy(); } });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('JSON 解析失败')); } });
    req.on('error', reject);
  });
}
// 注册路径必须不带尾斜杠：webserver 的 prefix 匹配规则是「p 或 p/<任意>」，
// 带尾斜杠注册会让 /tts-reader/audio/<id> 永远匹配不上（裸 404）。
const AUDIO_ROUTE = '/tts-reader/audio';

export function apply(ctx, config = {}) {
  // Key 解析顺序（按官方 dsh-credentials 约定，密钥不进配置文件）：
  //   1) credentials 存储键 VOLC_TTS_API_KEY（Settings/凭据流程写入）
  //   2) 环境变量 VOLC_TTS_API_KEY（launchctl setenv 后重启应用即生效）
  // credentials 服务不在 inject 里声明：缺失时优雅降级到环境变量，不让插件失效。
  const resolveKey = async () => {
    const cred = typeof ctx.get === 'function' ? ctx.get('credentials') : undefined;
    if (cred && typeof cred.resolve === 'function') {
      try {
        const hit = await cred.resolve('VOLC_TTS_API_KEY');
        if (hit && hit.value) return hit.value;
      } catch { /* 名称校验等服务差异：回落到环境变量 */ }
    }
    return process.env.VOLC_TTS_API_KEY || '';
  };

  // ——— 音频路由：GET /tts-reader/audio/<id> ———
  // 用 resource(request) 拿 Fetch Request → Response，正好适合返回二进制。
  const disposeRoute = ctx.webServer.register({
    path: AUDIO_ROUTE,
    kind: 'prefix',
    resource(request) {
      cacheSweep();
      const url = new URL(request.url);
      const id = url.pathname.slice(AUDIO_PREFIX.length).replace(/[^a-zA-Z0-9-]/g, '');
      const hit = AUDIO_CACHE.get(id);
      if (!hit) return new Response('音频不存在或已过期', { status: 404 });
      return new Response(hit.audio, {
        status: 200,
        headers: {
          'Content-Type': hit.mime,
          'Cache-Control': 'no-store',
          // 允许 <audio> 直接播放，不强制下载
          'Content-Disposition': 'inline',
        },
      });
    },
  });
  ctx.effect(() => disposeRoute);

  // ——— 工作台 API（TTS 3.0 测试台的数据面）———
  // meta 只读走 resource（GET）；validate/estimate/synthesize 收 POST JSON 走 handler。
  // 客户端一律用相对路径 fetch（web 同源；Electron 端 fetch 由宿主桥接）。
  const originSafe = () => {
    try { return typeof ctx.webServer.getOrigin === 'function' ? ctx.webServer.getOrigin() : ''; }
    catch { return ''; }
  };

  const disposeMeta = ctx.webServer.register({
    kind: 'exact',
    path: '/tts-reader/api/meta',
    async resource() {
      const key = await resolveKey();
      const payload = {
        origin: originSafe(),
        voices: VOICES,
        defaultVoice: DEFAULT_VOICE,
        languages: LANGUAGES,
        tags: {
          control: CONTROL_TAGS,
          paralinguistic: PARALINGUISTIC_TAGS,
          all: ALL_TAGS,
          bidirectional: BIDIRECTIONAL_TAGS,
          zh: ZH_ALIASES,
        },
        cases: CASES,
        keyConfigured: Boolean(key),
        keySource: key ? 'credentials 或环境变量' : '未配置',
        modelId: DEFAULT_MODEL,
        endpoint: ENDPOINT_DISPLAY,
        formatRules: FORMAT_RULES,
      };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    },
  });
  ctx.effect(() => disposeMeta);

  const disposeValidate = ctx.webServer.register({
    kind: 'exact',
    path: '/tts-reader/api/validate',
    async handler(req, res) {
      try { jsonReply(res, 200, validateRequest(await readJsonBody(req))); }
      catch (e) { jsonReply(res, 400, { ok: false, error: String(e.message || e) }); }
    },
  });
  ctx.effect(() => disposeValidate);

  const disposeEstimate = ctx.webServer.register({
    kind: 'exact',
    path: '/tts-reader/api/estimate',
    async handler(req, res) {
      try {
        const body = await readJsonBody(req);
        const raw = body.text || '';
        const spoken = stripTags(raw);
        const withTags = countBillable(raw);
        const withoutTags = countBillable(spoken);
        const price = body.pricePerMillionChars;
        jsonReply(res, 200, {
          billable: withTags.billable,
          breakdown: withTags.breakdown,
          billableWithTags: withTags.billable,
          billableWithoutTags: withoutTags.billable,
          tagChars: withTags.billable - withoutTags.billable,
          tagCount: parseTags(raw).valid.length,
          rawLength: raw.length,
          spokenLength: spoken.length,
          audioSeconds: estimateDuration(spoken, body.speed || 1),
          cost: price ? estimateCost(raw, price).cost : null,
          costWithTags: price ? estimateCost(raw, price).cost : null,
          costWithoutTags: price ? estimateCost(spoken, price).cost : null,
          note: '官方未明确标签是否计费，两个口径都给出；实际以账单为准。',
        });
      } catch (e) { jsonReply(res, 400, { ok: false, error: String(e.message || e) }); }
    },
  });
  ctx.effect(() => disposeEstimate);

  const disposeSynth = ctx.webServer.register({
    kind: 'exact',
    path: '/tts-reader/api/synthesize',
    async handler(req, res) {
      try {
        const body = await readJsonBody(req);
        const key = await resolveKey();
        if (!key) {
          jsonReply(res, 200, {
            ok: false,
            error: '未配置火山引擎 API Key。请执行 launchctl setenv VOLC_TTS_API_KEY <你的Key> 并重启 DeepSeek Harness，或在凭据存储写入键名 VOLC_TTS_API_KEY。',
          });
          return;
        }
        const v = validateRequest(body);
        if (v.errors.length) {
          jsonReply(res, 200, { ok: false, error: '参数校验未通过', errors: v.errors, warnings: v.warnings });
          return;
        }
        const r = await synthesize(body, { apiKey: key });
        const raw = body.text || '';
        const spoken = stripTags(raw);
        const withTags = countBillable(raw);
        const withoutTags = countBillable(spoken);
        const mime = body.outputFormat === 'ogg_opus' ? 'audio/ogg'
          : body.outputFormat === 'pcm' ? 'audio/L16' : 'audio/mpeg';
        const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        cachePut(id, r.audio, mime);
        jsonReply(res, 200, {
          ok: true,
          audioUrls: [`${originSafe()}${AUDIO_PREFIX}${id}`],
          mime,
          metrics: r.metrics,
          billing: {
            ...r.billing,
            billableWithTags: withTags.billable,
            billableWithoutTags: withoutTags.billable,
            tagChars: withTags.billable - withoutTags.billable,
            tagCount: parseTags(raw).valid.length,
            spokenLength: spoken.length,
          },
          tags: r.tags,
          alignments: r.alignments,
          warnings: v.warnings,
          requestEcho: { url: r.request.url, body: r.request.body },
        });
      } catch (e) {
        jsonReply(res, 200, {
          ok: false,
          error: String((e && e.message) || e).slice(0, 400),
          logid: e && e.logid ? e.logid : undefined,
          raw: e && e.raw ? String(e.raw).slice(0, 600) : undefined,
        });
      }
    },
  });
  ctx.effect(() => disposeSynth);

  // ——— 工具：read_aloud ———
  // 直接传普通对象即可（register 要求 output { schema, render }）。
  // 不 import @deepseek-ai/dsh-tools：插件不应把 Harness 包当模块加载。
  ctx.tools.register({
    name: 'read_aloud',
    description:
      '把一段文本用火山引擎 Seed TTS 3.0 合成语音并朗读出来。用户说「念一下/读出来/朗读/用语音说」时使用。' +
      '返回可播放音频的 URL，用户点击工具卡片上的 ▶ 按钮即可播放（首次播放必须由用户点击触发，不会自动出声）。',
    parameters: {
      text: {
        type: 'string',
        required: true,
        description: '要朗读的文本。支持行内情感标签，如 [happy]、[sighs]。长文本会自动分段合成，按实际字符计费。',
      },
      voice: {
        type: 'string',
        description: '音色名称或 voice_type，如「温柔小雅 3.0」「悬疑解说 3.0」。默认温柔小雅 3.0。',
      },
      speed: { type: 'number', description: '语速 0.5–2.0，默认 1。' },
      lang: { type: 'string', description: '语种代码，如 zh、en。默认 zh。' },
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          audioUrls: { type: 'array', items: { type: 'string' } },
          voice: { type: 'string' },
          chars: { type: 'number' },
          billable: { type: 'number' },
          segments: { type: 'number' },
          ttfaMs: { type: 'number' },
          totalMs: { type: 'number' },
          spoken: { type: 'string' },
          error: { type: 'string' },
        },
      },
      // 关键：音频 URL 必须以「文本块」形式落在结果 content 里，
      // 这样 client 的 toolview 才能把 /tts-reader/audio/<id> 解析出来播放。
      // （DSH 不支持助手侧音频输出，所以走"文本携带 URL + 前端 <audio>"这条路。）
      render: (_args, v) => {
        if (!v.ok) return [{ type: 'text', text: `朗读失败：${v.error}` }];
        const lines = [
          `已合成语音：${v.voice}`,
          `${v.chars} 字（计费约 ${v.billable} 字符）· 分 ${v.segments} 段 · 首包 ${v.ttfaMs}ms · 合成 ${v.totalMs}ms`,
        ];
        for (const u of v.audioUrls || []) lines.push(`音频地址 ${u}`);
        return [{ type: 'text', text: lines.join('\n') }];
      },
    },
    async execute(args, exec) {
      const key = await resolveKey();
      if (!key) {
        return {
          ok: false,
          error: '未配置火山引擎 API Key。请执行 launchctl setenv VOLC_TTS_API_KEY <你的Key> 并重启 DeepSeek Harness，或在凭据存储写入键名 VOLC_TTS_API_KEY。',
        };
      }

      const voiceId = args.voice ? (findVoice(args.voice)?.id || args.voice) : DEFAULT_VOICE;
      const spoken = cleanForSpeech(args.text || '');
      if (!spoken) return { ok: false, error: '没有可朗读的文本（清洗后为空）。' };

      // 分段：避免单次超长，也让长文更快出声
      const chunks = chunkText(spoken, 300);

      const origin = typeof ctx.webServer.getOrigin === 'function' ? ctx.webServer.getOrigin() : '';
      const segmentIds = [];
      let ttfa = null;
      let total = 0;
      let chars = 0;

      // 任何一段失败都不静默：已合成并缓存完成的段仍以 audioUrls 返回（避免
      // 用户为已计费的音频买单两次），错误原因放进 error 字段。
      try {
        for (let i = 0; i < chunks.length; i++) {
          const r = await synthesize(
            {
              voiceId,
              text: chunks[i],
              languageCode: args.lang || 'zh',
              speed: args.speed,
              format: 'mp3',
              sampleRate: 24000,
            },
            { apiKey: key, signal: exec?.signal }
          );
          if (ttfa === null) ttfa = r.metrics.ttfaMs;
          total += r.metrics.totalMs;
          chars += chunks[i].length;
          // 每段单独缓存，前端可顺序播放
          const id = `${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 8)}`;
          cachePut(id, r.audio, 'audio/mpeg');
          segmentIds.push(id);
        }
      } catch (e) {
        const completed = segmentIds.map((id) => `${origin}${AUDIO_PREFIX}${id}`);
        const msg = String((e && e.message) || e).slice(0, 300);
        return {
          ok: false,
          error: completed.length
            ? `${msg}（前 ${completed.length} 段已合成，可播放已完成部分）`
            : msg,
          ...(completed.length ? { audioUrls: completed } : {}),
        };
      }

      const audioUrls = segmentIds.map((id) => `${origin}${AUDIO_PREFIX}${id}`);

      return {
        ok: true,
        audioUrls,
        voice: findVoice(voiceId)?.name || voiceId,
        chars,
        billable: countBillable(spoken).billable,
        segments: chunks.length,
        ttfaMs: ttfa,
        totalMs: total,
        spoken: spoken.slice(0, 120),
      };
    },
  });
}
