// Seed TTS 3.0 预置音色（voice_type）
// 来源：官方《音色列表-TTS3.0》https://docs.volcengine.com/docs/doubao-voice/voice-list-3-0-1
// 注意：3.0 音色 ID 均以 _v3_uranus_bigtts 结尾，与 2.0/1.0 音色不兼容，
//       传入 2.0 音色（如 zh_female_vv_uranus_bigtts）会直接调用失败。

export const VOICES = [
  // 通用场景
  { name: '团子 3.0', id: 'multi_female_tuanzi_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '小天 3.0', id: 'multi_male_taocheng_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '云舟 3.0', id: 'multi_male_m191_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '知性女声 3.0', id: 'multi_female_zhixingnv_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '心灵鸡汤 3.0', id: 'multi_female_xinlingjitang_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '温柔小雅 3.0', id: 'multi_female_wenrouxiaoya_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: '悠悠君子 3.0', id: 'multi_male_youyoujunzi_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '豆包同款' },
  { name: '温柔淑女 3.0', id: 'multi_female_wenroushunv_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '番茄小说/豆包/剪映同款' },
  { name: '阳光青年 3.0', id: 'multi_male_yangguangqingnian_v3_uranus_bigtts', lang: '中文', scene: '通用', note: '' },
  { name: 'Jamie 3.0', id: 'multi_male_jamie_v3_uranus_bigtts', lang: '英语(美式)', scene: '通用', note: '' },

  // 客服场景
  { name: '暖阳女声 3.0', id: 'multi_female_kefunvsheng_v3_uranus_bigtts', lang: '中文', scene: '客服', note: '' },
  { name: '活力小满 3.0', id: 'multi_female_huoliyingxiao_nv_v3_uranus_bigtts', lang: '中文', scene: '客服', note: '' },
  { name: '外呼凌凌 3.0', id: 'multi_female_wenroucuishou_lingling_v3_uranus_bigtts', lang: '中文', scene: '客服', note: '' },
  { name: '客服婉君 3.0', id: 'multi_female_jietingkefu_wanjun_v3_uranus_bigtts', lang: '中文', scene: '客服', note: '' },
  { name: '营销小楠 3.0', id: 'multi_female_yingxiaokefu_xiaonan_v3_uranus_bigtts', lang: '中文', scene: '客服', note: '' },
  { name: 'Sarah 3.0', id: 'multi_female_sarah_v3_uranus_bigtts', lang: '英语(美式)', scene: '客服', note: '' },
  { name: 'Jenny 3.0', id: 'multi_female_jenny_v3_uranus_bigtts', lang: '英语(美式)', scene: '客服', note: '' },

  // 教学场景
  { name: 'Tina老师 3.0', id: 'multi_female_yingyujiaoxue_v3_uranus_bigtts', lang: '中文', scene: '教学', note: '' },
  { name: 'Myra 3.0', id: 'multi_female_myra_v3_uranus_bigtts', lang: '英语(美式)', scene: '教学', note: '' },
  { name: 'Kevin 3.0', id: 'multi_male_kevin_v3_uranus_bigtts', lang: '英语(美式)', scene: '教学', note: '' },

  // 有声阅读
  { name: '儿童绘本 3.0', id: 'multi_female_xiaoxue_v3_uranus_bigtts', lang: '中文', scene: '有声阅读', note: '' },
  { name: '悬疑解说 3.0', id: 'multi_male_xuanyijieshuo_v3_uranus_bigtts', lang: '中文', scene: '有声阅读', note: '抖音/豆包/剪映同款' },
  { name: '少儿故事 3.0', id: 'multi_female_shaoergushi_v3_uranus_bigtts', lang: '中文', scene: '有声阅读', note: '' },
  { name: '深夜播客 3.0', id: 'multi_male_shenyeboke_v3_uranus_bigtts', lang: '中文', scene: '有声阅读', note: '剪映同款' },
  { name: '擎苍 3.0', id: 'multi_male_qingcang_v3_uranus_bigtts', lang: '中文', scene: '有声阅读', note: '番茄/豆包/抖音/剪映同款' },
  { name: 'Peter 3.0', id: 'multi_male_audiobooknick_v3_uranus_bigtts', lang: '英语(美式)', scene: '有声阅读', note: '' },

  // 视频配音
  { name: 'TVB女声 3.0', id: 'multi_female_tvbnv_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '抖音/剪映同款' },
  { name: '译制片男 3.0', id: 'multi_male_yizhipiannan_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '抖音/剪映同款' },
  { name: '俏皮女声 3.0', id: 'multi_female_qiaopinv_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '' },
  { name: '猴哥 3.0', id: 'multi_male_sunwukong_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '抖音同款' },
  { name: '佩奇猪 3.0', id: 'multi_female_peiqi_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '抖音/豆包/剪映同款' },
  { name: '儒雅逸辰 3.0', id: 'multi_male_ruyayichen_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '' },
  { name: '黑猫侦探社咪仔 3.0', id: 'multi_female_mizai_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '抖音/剪映同款' },
  { name: '流畅女声 3.0', id: 'multi_female_liuchangnv_v3_uranus_bigtts', lang: '中文', scene: '视频配音', note: '' },

  // 陪聊 / 角色扮演
  { name: '春日部姐姐 3.0', id: 'multi_female_chunribu_v3_uranus_bigtts', lang: '中文', scene: '陪聊', note: '剪映同款' },
  { name: '开朗弟弟 3.0', id: 'multi_male_kailangdidi_v3_uranus_bigtts', lang: '中文', scene: '陪聊', note: '剪映/抖音同款' },
  { name: 'Lisa 3.0', id: 'multi_female_lisa_v3_uranus_bigtts', lang: '英语(美式)', scene: '陪聊', note: '' },
  { name: 'Joker 3.0', id: 'multi_male_joker_v3_uranus_bigtts', lang: '英语(美式)', scene: '角色扮演', note: '' },

  // 趣味口音 / 方言
  { name: '长沙小湘 3.0', id: 'multi_female_changshadialectfemalevoicedb_1_v3_uranus_bigtts', lang: '长沙话', scene: '方言', note: '' },
  { name: '粤语小滨 3.0', id: 'multi_male_cantonesemalevoicedb_3_v3_uranus_bigtts', lang: '粤语(香港)', scene: '方言', note: '' },
  { name: '豫州小妮 3.0', id: 'multi_female_henandialectfemalevoicedb_1_v3_uranus_bigtts', lang: '河南话', scene: '方言', note: '' },
  { name: '安逸川妹 3.0', id: 'multi_female_sichuandialectfemalevoicedb_3_v3_uranus_bigtts', lang: '四川话', scene: '方言', note: '' },
  { name: '粤语小洁 3.0', id: 'multi_female_cantonesefemalevoicedb_4_v3_uranus_bigtts', lang: '粤语(香港)', scene: '方言', note: '' },
];

export const DEFAULT_VOICE = 'multi_female_tuanzi_v3_uranus_bigtts';

export function findVoice(idOrName) {
  return VOICES.find((v) => v.id === idOrName || v.name === idOrName);
}

/** 常见语种代码，来源官方《语种列表》 */
export const LANGUAGES = [
  { code: 'auto', label: '自动识别（⚠️ 字幕场景不要用）' },
  { code: 'zh', label: '中文' },
  { code: 'en', label: '英语' },
  { code: 'ja', label: '日语' },
  { code: 'ko', label: '韩语' },
  { code: 'es', label: '西班牙语' },
  { code: 'fr', label: '法语' },
  { code: 'de', label: '德语' },
  { code: 'zh-CN-x-sichuan', label: '四川话（方言口音）' },
  { code: 'zh-CN-x-yue', label: '粤语（方言口音）' },
];
