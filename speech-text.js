// 朗读前的文本处理：Markdown 清洗 + 分段
// 独立成模块，便于单测（避免把逻辑埋在 read.js 里）

/**
 * 清洗 Markdown，让朗读不把 # * ` 和 URL 念出来。
 * 代码块直接跳过（念代码没意义，且很容易触发奇怪的读法）。
 */
export function cleanForSpeech(s) {
  return s
    .replace(/```[\s\S]*?```/g, '（代码块已跳过）')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s*/gm, '')
    .replace(/\|/g, ' ')
    .replace(/^[-\s|:]+$/gm, '')
    .replace(/https?:\/\/\S+/g, ' 链接 ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '。\n')
    .replace(/\n/g, '。')
    .replace(/。。+/g, '。')
    .trim();
}

/**
 * 按句子边界切段，单句过长再硬切。
 * 分段合成的好处：首段更快出声，且避免整段超长导致的一次性等待。
 */
export function chunkText(s, size = 300) {
  const parts = s.split(/(?<=[。！？!?；;])/).map((x) => x.trim()).filter(Boolean);
  const out = [];
  let cur = '';
  for (const p of parts) {
    if (cur && cur.length + p.length > size) { out.push(cur); cur = p; }
    else cur += p;
  }
  if (cur) out.push(cur);
  return out.flatMap((x) =>
    x.length <= size * 1.8
      ? [x]
      : (x.match(new RegExp(`[^。！？]{1,${size}}`, 'g')) || [x])
  );
}
