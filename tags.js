// Seed TTS 3.0 音频标签（Inline Tag）词表
// 来源：火山引擎官方文档《音频情感标签（Inline Tag）最佳实践》
// https://docs.volcengine.com/docs/doubao-voice/audio-emotion-tag-inline-best-practices

// 1.1 情绪与基础属性控制类：54 个
// 作用域：作用于其后的所有文本，直到遇到下一个控制类标签，或句子过长被自动切分
export const CONTROL_TAGS = [
  // 情绪态度
  'happy', 'excited', 'bored', 'sad', 'distressed', 'angry', 'nervous', 'fearful',
  'panicked', 'surprised', 'disgusted', 'curious', 'puzzled', 'confident',
  'commanding', 'pleading', 'reassuring', 'sarcastic', 'laughing', 'crying',
  'disappointed', 'hopeless', 'desperate', 'frustrated', 'worried', 'embarrassed',
  'guilty', 'thoughtful', 'indifferent', 'sympathetic', 'serious', 'hurried',
  // 音高 / 语速 / 音量 / 发声状态
  'very low pitch', 'low pitch', 'high pitch', 'very high pitch',
  'very slow', 'slow', 'fast', 'very fast',
  'very quiet', 'quiet', 'loud', 'very loud',
  'whispering', 'soft', 'shouting', 'muttering', 'weak', 'tired',
  'in pain', 'panting', 'trembling', 'stammering',
];

// 1.2 副语言类：28 个
// 作用域：在当前位置插入一段拟声，不影响前后文本的情感风格
export const PARALINGUISTIC_TAGS = [
  'laughs', 'chuckles', 'giggles', 'whimpers', 'cries', 'sobs', 'wails', 'screams',
  'scoffs', 'inhales', 'inhales deeply', 'gasps', 'exhales', 'exhales sharply',
  'sighs', 'pants', 'wheezing', 'clears throat', 'coughs', 'grunts', 'groans',
  'sniffs', 'sneezes', 'smacks lips', 'clicks tongue', 'yawns',
  'laughing hysterically', 'swallows',
];

// 中文对照标签（与英文标签等价，官方说明"传入中文或英文标签均会生效"）
export const ZH_ALIASES = {
  happy: '开心', excited: '兴奋', bored: '无聊', sad: '伤心', distressed: '心理痛苦',
  angry: '生气', nervous: '紧张', fearful: '恐惧', panicked: '恐慌', surprised: '惊讶',
  disgusted: '厌恶', curious: '好奇', puzzled: '疑惑', confident: '自信',
  commanding: '命令', pleading: '恳求', reassuring: '安抚', sarcastic: '讽刺',
  laughing: '边笑边说', crying: '边哭边说', disappointed: '失望', hopeless: '无望',
  desperate: '急切无助', frustrated: '挫败', worried: '担心', embarrassed: '尴尬',
  guilty: '愧疚', thoughtful: '若有所思', indifferent: '冷漠', sympathetic: '同情',
  serious: '严肃', hurried: '急促',
  'very low pitch': '音高很低', 'low pitch': '音高低', 'high pitch': '音高高',
  'very high pitch': '音高很高',
  'very slow': '语速很慢', slow: '慢速', fast: '快速', 'very fast': '语速很快',
  'very quiet': '极低音量', quiet: '低音量', loud: '高音量', 'very loud': '极高音量',
  whispering: '耳语', soft: '轻柔发声', shouting: '大喊', muttering: '咕哝',
  weak: '无力', tired: '疲惫', 'in pain': '疼痛中说话', panting: '边喘气边说',
  trembling: '声音颤抖', stammering: '结巴',
  laughs: '笑声', chuckles: '轻笑', giggles: '咯咯笑', whimpers: '呜咽', cries: '哭声',
  sobs: '抽泣', wails: '嚎哭', screams: '尖叫', scoffs: '轻蔑哼声', inhales: '吸气',
  'inhales deeply': '深吸气', gasps: '倒吸气', exhales: '呼气', 'exhales sharply': '急促呼气',
  sighs: '叹气', pants: '喘息', wheezing: '喘鸣', 'clears throat': '清嗓', coughs: '咳嗽',
  grunts: '闷哼', groans: '呻吟', sniffs: '抽鼻子', sneezes: '打喷嚏', 'smacks lips': '咂嘴',
  'clicks tongue': '啧舌', yawns: '打哈欠', 'laughing hysterically': '失控狂笑', swallows: '吞咽',
};

export const ALL_TAGS = [...CONTROL_TAGS, ...PARALINGUISTIC_TAGS]; // 82 个

// 双向流式（WebSocket）链路仅支持 37 个闭集合标签
// 来源：官方文档 2.2「不同接口支持的标签范围」双向流式接口列
export const BIDIRECTIONAL_TAGS = [
  'happy', 'excited', 'bored', 'sad', 'distressed', 'angry', 'nervous', 'fearful',
  'panicked', 'surprised', 'disgusted', 'disappointed', 'hopeless', 'desperate',
  'frustrated', 'worried', 'embarrassed', 'guilty', 'curious', 'puzzled',
  'thoughtful', 'confident', 'serious', 'commanding', 'pleading', 'reassuring',
  'sarcastic', 'sympathetic', 'indifferent', 'very low pitch', 'low pitch',
  'high pitch', 'very high pitch', 'very slow', 'slow', 'fast', 'very fast',
]; // 注意：官方双向列表现存为控制类闭集合

// 中文名 -> 英文规范名
const ZH_TO_EN = Object.fromEntries(Object.entries(ZH_ALIASES).map(([en, zh]) => [zh, en]));

/**
 * 把文本里的 [中文标签] 归一化成 [英文标签]
 */
export function normalizeTags(text) {
  return text.replace(/\[([^\[\]]+)\]/g, (m, inner) => {
    const trimmed = inner.trim();
    const en = ZH_TO_EN[trimmed];
    return en ? `[${en}]` : m;
  });
}

/**
 * 解析文本中的所有 inline tag（官方规则：仅英文方括号 []，不含中文括号）
 * 返回 { valid: [...], invalid: [...], positions: [...] }
 */
export function parseTags(text) {
  const valid = [];
  const invalid = [];
  const positions = [];
  const re = /\[([^\[\]]*)\]/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1];
    const normalized = ZH_TO_EN[raw.trim()] || raw.trim();
    const isKnown = ALL_TAGS.includes(normalized);
    // 官方限制：标签长度不得超过 100 字符，否则当作普通文本朗读
    const isLengthOk = raw.length <= 100;
    const entry = { raw, normalized, index: m.index, isKnown, isLengthOk };
    positions.push(entry);
    if (isKnown && isLengthOk) valid.push(normalized);
    else invalid.push(entry);
  }
  return { valid, invalid, positions };
}

/**
 * 去掉所有标签后的纯朗读文本（标签不会被朗读）
 */
export function stripTags(text) {
  return text.replace(/\[([^\[\]]*)\]/g, '').trim();
}

/**
 * 按标点切句，用于分段合成与是切轮（round）行为观察
 */
export function splitSentences(text) {
  return text
    .split(/(?<=[。！？!?；;\n])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function tagInfo(tag) {
  const en = ZH_TO_EN[tag] || tag;
  return {
    en,
    zh: ZH_ALIASES[en] || null,
    kind: CONTROL_TAGS.includes(en) ? 'control' : PARALINGUISTIC_TAGS.includes(en) ? 'paralinguistic' : 'unknown',
    bidirectional: BIDIRECTIONAL_TAGS.includes(en),
  };
}
