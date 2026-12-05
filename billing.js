// Seed TTS 3.0 计费字符计算
// 官方规则（https://docs.volcengine.com/docs/doubao-voice/seed-tts-3-0-intro）：
//   汉字（含日文汉字）每个计 2 个字符
//   英文字母、希腊字母、日文平假名/片假名 每个计 1 个字符
//   标点符号、特殊符号、空格、回车 各计 1 个字符
// 官方验证用例：
//   "你好，world!"  -> 2*2 + 5 + 2 = 11
//   "日本のアニメ"   -> "日本" 2*2 + "のアニメ" 4 = 8

// 汉字及日文汉字（CJK 统一表意文字 + 扩展 A + 兼容表意文字）
const CJK = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
// 日文假名（平假名 + 片假名），官方计 1 个
const KANA = /[\u3040-\u309F\u30A0-\u30FF]/;
// 希腊字母
const GREEK = /[\u0370-\u03FF\u1F00-\u1FFF]/;
// 英文字母
const LATIN = /[A-Za-z]/;

/**
 * 精确计算计费字符数，并按类别拆分
 * @param {string} text 待合成文本
 * @returns {{billable:number, breakdown:object}}
 */
export function countBillable(text) {
  const breakdown = { cjk: 0, latin: 0, kana: 0, greek: 0, other: 0 };
  let billable = 0;
  for (const ch of text) {
    if (CJK.test(ch)) { billable += 2; breakdown.cjk += 2; }
    else if (LATIN.test(ch)) { billable += 1; breakdown.latin += 1; }
    else if (KANA.test(ch)) { billable += 1; breakdown.kana += 1; }
    else if (GREEK.test(ch)) { billable += 1; breakdown.greek += 1; }
    else { billable += 1; breakdown.other += 1; } // 标点/空格/换行/其他符号
  }
  return { billable, breakdown };
}

/**
 * 语音时长估算。
 * 计费与音频时长无关，但做预算时通常想知道"这段能出多长音频"。
 * 按中文播音经验：约 4.5 字/秒（常速）。speed 参数会改变实际时长。
 */
export function estimateDuration(text, speed = 1) {
  const chars = [...text].filter((c) => !/\s/.test(c)).length;
  return chars / (4.5 * speed);
}

/**
 * 费用估算
 * @param {string} text
 * @param {number} pricePerMillionChars 单价（元 / 百万计费字符）
 */
export function estimateCost(text, pricePerMillionChars) {
  const { billable, breakdown } = countBillable(text);
  return {
    billable,
    breakdown,
    cost: pricePerMillionChars ? (billable / 1e6) * pricePerMillionChars : null,
  };
}
