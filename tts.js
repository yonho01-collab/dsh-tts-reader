// Seed TTS 3.0 客户端：单向流式语音合成（HTTP）
// 官方接口：POST https://voice.cn-beijing.volces.com/api/v3/text-to-speech/{voice_id}/streaming
// 鉴权：X-Api-Key: <API_KEY>
// 响应：JSONL（每行一个事件），event ∈ { ready, audio, alignment, final, error }
// 音频在 audio 事件里以 base64 返回，需逐段解码拼接。

import { countBillable, estimateDuration } from './billing.js';
import { parseTags, normalizeTags, stripTags, splitSentences } from './tags.js';

export const ENDPOINT = 'https://voice.cn-beijing.volces.com/api/v3/text-to-speech';
export const DEFAULT_MODEL = 'doubao-seed-tts-3.0';

/** 支持的输出格式与合法采样率（官方约束，用于本地前置校验） */
export const FORMAT_RULES = {
  mp3: { rates: [8000, 16000, 22050, 24000, 32000, 44100, 48000], defRate: 24000, rates64000Only: [8000] },
  pcm: { rates: [8000, 16000, 22050, 24000, 32000, 44100, 48000], defRate: 24000 },
  ogg_opus: { rates: [48000], defRate: 48000 },
};

/**
 * 本地前置校验：在发请求前拦掉必然失败的组合，省一次网络往返与报错排查。
 */
export function validateRequest(req) {
  const errors = [];
  const warnings = [];

  if (!req.voiceId) errors.push('缺少 voice_id');
  if (!req.text && !req.ssml) errors.push('text 与 ssml 必须二选一');
  if (req.text && req.ssml) errors.push('text 与 ssml 互斥，不能同时提交');

  const text = req.text || '';
  if (text.length > 10000) errors.push(`text 超长：${text.length} > 10000 字符上限`);

  // 3.0 音色校验：必须以 _v3_uranus_bigtts 结尾
  if (req.voiceId && !req.voiceId.endsWith('_v3_uranus_bigtts')) {
    errors.push(`音色 ${req.voiceId} 不是 3.0 音色：仅支持 3.0 音色，2.0/1.0 音色会调用失败`);
  }

  const fmt = req.outputFormat || 'mp3';
  const rule = FORMAT_RULES[fmt];
  if (!rule) errors.push(`不支持的 format：${fmt}`);
  else {
    const rate = req.sampleRate || rule.defRate;
    if (!rule.rates.includes(rate)) {
      errors.push(`${fmt} 不支持 sample_rate=${rate}，可选：${rule.rates.join('/')}`);
    }
    // mp3 @ 8000Hz 只能 64000bps
    if (fmt === 'mp3' && rate === 8000 && req.bitRate && req.bitRate !== 64000) {
      errors.push('mp3 采样率为 8000 Hz 时，码率只能为 64000 bps');
    }
    if (fmt === 'pcm' && req.bitRate) {
      warnings.push('pcm 应省略 bit_rate 字段');
    }
  }

  // 字幕 + auto 语种 = 官方明确的整次请求拒绝
  if (req.enableSubtitle && (req.languageCode || 'auto') === 'auto') {
    errors.push('enable_subtitle=true 时不能用 language_code=auto：若首段语种不支持字幕时间戳，接口会拒绝整次请求（不是降级）');
  }

  // 标签校验
  const { valid, invalid } = parseTags(text);
  if (req.ssml && valid.length) {
    errors.push('SSML 模式与音频标签模式互斥：SSML 模式下不支持音频标签');
  }
  if (invalid.length) {
    warnings.push(
      `有 ${invalid.length} 个方括号内容不是合法标签，会被静默过滤（不报错也不朗读）：` +
      invalid.map((t) => `[${t.raw}]`).join(' ')
    );
  }
  if (req.enableMarkdownFilter === false && valid.length) {
    warnings.push('文本含 inline tag 建议开启 enable_markdown_filter，否则可能破坏 Markdown 语法');
  }

  return { errors, warnings, tags: valid };
}

/**
 * 构造官方请求体（只放要传的字段，避免空值污染）
 */
export function buildBody(req) {
  const body = {
    text: normalizeTags(req.text || ''),
    model_id: req.modelId || DEFAULT_MODEL,
    language_code: req.languageCode || 'auto',
  };

  if (req.outputFormat || req.sampleRate || req.bitRate) {
    body.output_format = { format: req.outputFormat || 'mp3' };
    if (req.sampleRate) body.output_format.sample_rate = req.sampleRate;
    if (req.bitRate) body.output_format.bit_rate = req.bitRate;
  }

  // voice_settings：只在真的设置了非默认值时才传，便于分辨"参数无效" vs "没传"
  const vs = {};
  if (req.speed != null && req.speed !== 1) vs.speed = req.speed;
  if (req.volume != null && req.volume !== 1) vs.volume = req.volume;
  if (req.pitch != null && req.pitch !== 0) vs.pitch = req.pitch;
  if (req.instructions?.length) vs.instructions = req.instructions;
  if (req.dialectBoost) vs.dialect_boost = true;
  if (req.similarityBoost) vs.similarity_boost = true;
  if (Object.keys(vs).length) body.voice_settings = vs;

  if (req.enableSubtitle) body.enable_subtitle = true;
  if (req.textNormalization === false) body.text_normalization = false;
  if (req.enableMarkdownFilter) body.enable_markdown_filter = true;
  if (req.silenceDuration) body.silence_duration = req.silenceDuration;

  // 发音词典：tone 数组
  if (req.pronunciationRules?.length) {
    body.pronunciation_dictionary = { tone: req.pronunciationRules };
  }

  if (req.sessionId) body.session_id = req.sessionId;
  if (req.watermark) body.watermark = { aigc_watermark: true };

  return body;
}

/**
 * 调用单向流式接口，流式解析 JSONL。
 *
 * @param {object} req 合成参数
 * @param {object} opts { apiKey, signal, onEvent }
 * @returns {Promise<object>} 合成结果 + 埋点指标
 */
export async function synthesize(req, opts = {}) {
  const { apiKey, signal, onEvent } = opts;
  if (!apiKey) throw new Error('缺少 API Key：请设置环境变量 VOLC_TTS_API_KEY 或在页面上填入');

  const body = buildBody(req);
  const url = `${ENDPOINT}/${encodeURIComponent(req.voiceId)}/streaming`;

  // ——— 埋点：TTFB / 首包音频延迟(TTFA) / 总耗时 / 分片数 / 字节数 ———
  const t0 = Date.now();
  const metrics = {
    ttfbMs: null,        // 响应头返回耗时
    ttfaMs: null,        // 第一个 audio 事件到达耗时 ← 流式体验的核心指标
    totalMs: null,
    chunks: 0,
    audioBytes: 0,
    events: {},
    usageTokens: null,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/json',
      'X-Request-Id': crypto.randomUUID(),
    },
    body: JSON.stringify(body),
    signal,
  });

  metrics.ttfbMs = Date.now() - t0;

  const logid = res.headers.get('x-tt-logid') || res.headers.get('X-Tt-Logid');
  metrics.logid = logid;

  // 非 200：错误正文也是 JSONL 里的 error 事件
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch { /* ignore */ }
    throw Object.assign(
      new Error(`HTTP ${res.status} ${res.statusText}${detail ? ` — ${detail.slice(0, 800)}` : ''}`),
      { status: res.status, logid, raw: detail }
    );
  }

  const decoder = new TextDecoder('utf-8');
  const chunks = [];
  const alignments = [];
  let buffer = '';   // JSONL 可能被切成半行，必须缓冲
  let finalReason = null;
  let sessionId = null;

  const handleLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let evt;
    try { evt = JSON.parse(trimmed); } catch { return; } // 容错：跳过无法解析的行

    const name = evt.event;
    metrics.events[name] = (metrics.events[name] || 0) + 1;

    switch (name) {
      case 'ready':
        sessionId = evt.session_id;
        break;
      case 'audio': {
        if (metrics.ttfaMs === null) metrics.ttfaMs = Date.now() - t0;
        if (evt.audio) {
          const buf = Buffer.from(evt.audio, 'base64');
          chunks.push(buf);
          metrics.audioBytes += buf.length;
          metrics.chunks += 1;
        }
        break;
      }
      case 'alignment':
        // 字词级字幕时间戳
        alignments.push({ text: evt.text, words: evt.words });
        break;
      case 'final':
        finalReason = evt.reason || 'final';
        break;
      case 'error':
        throw Object.assign(new Error(`服务端 error 事件：${JSON.stringify(evt.error || evt)}`), {
          serverError: evt.error, logid,
        });
      default:
        break;
    }
    if (evt.usage) metrics.usageTokens = evt.usage;
    onEvent?.(evt);
  };

  // 用 getReader 逐块读取，保证"边收边解"，而不是等整个响应体
  const reader = res.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // 最后一段可能不完整，留到下一轮
    for (const line of lines) handleLine(line);
  }
  if (buffer.trim()) handleLine(buffer);

  metrics.totalMs = Date.now() - t0;

  if (!chunks.length) {
    throw Object.assign(new Error('未收到任何音频数据（audioBytes=0）'), { metrics, logid });
  }

  const audio = Buffer.concat(chunks);
  const { billable, breakdown } = countBillable(body.text);

  return {
    ok: true,
    audio,
    audioBase64: audio.toString('base64'),
    contentType: res.headers.get('content-type') || '',
    metrics,
    sessionId,
    finalReason,
    alignments,
    request: { url, headers: { 'X-Api-Key': '***', 'X-Request-Id': metrics.logid }, body },
    billing: { billable, breakdown, textLength: body.text.length },
    estimate: { audioSeconds: estimateDuration(stripTags(body.text)) },
    tags: parseTags(body.text),
    sentences: splitSentences(body.text),
  };
}

export { countBillable, estimateDuration, parseTags, normalizeTags, stripTags, splitSentences };
