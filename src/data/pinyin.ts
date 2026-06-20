export type SoundItem = {
  id: string;
  label: string;
  group: string;
  sample: string;
  samplePinyin: string;
  meaning: string;
  vietnameseHint: string;
  englishHint: string;
  speakText: string;
  audioKey?: string;
};

export type SyllableItem = {
  base: string;
  hanzi: string;
  meaning: string;
  tones: string[];
};

export const initials: SoundItem[] = [
  { id: "b", label: "b", group: "Lips", sample: "爸", samplePinyin: "bà", meaning: "dad", vietnameseHint: "Gần âm b/p nhẹ, không bật hơi mạnh.", englishHint: "Like an unaspirated 'p'. Keep it short.", speakText: "爸" },
  { id: "p", label: "p", group: "Lips", sample: "怕", samplePinyin: "pà", meaning: "afraid", vietnameseHint: "Bật hơi rõ hơn b.", englishHint: "Like 'p' with a clear puff of air.", speakText: "怕" },
  { id: "m", label: "m", group: "Lips", sample: "妈", samplePinyin: "mā", meaning: "mom", vietnameseHint: "Gần giống m trong tiếng Việt.", englishHint: "Like English 'm'.", speakText: "妈" },
  { id: "f", label: "f", group: "Lips", sample: "发", samplePinyin: "fā", meaning: "send", vietnameseHint: "Gần giống f/ph.", englishHint: "Like English 'f'.", speakText: "发" },
  { id: "d", label: "d", group: "Tongue tip", sample: "的", samplePinyin: "de", meaning: "particle", vietnameseHint: "Âm d/t nhẹ, ít bật hơi.", englishHint: "Like an unaspirated 't'.", speakText: "的" },
  { id: "t", label: "t", group: "Tongue tip", sample: "她", samplePinyin: "tā", meaning: "she", vietnameseHint: "Bật hơi rõ hơn d.", englishHint: "Like 't' with a puff of air.", speakText: "她" },
  { id: "n", label: "n", group: "Tongue tip", sample: "你", samplePinyin: "nǐ", meaning: "you", vietnameseHint: "Gần giống n.", englishHint: "Like English 'n'.", speakText: "你" },
  { id: "l", label: "l", group: "Tongue tip", sample: "来", samplePinyin: "lái", meaning: "come", vietnameseHint: "Gần giống l.", englishHint: "Like English 'l'.", speakText: "来" },
  { id: "g", label: "g", group: "Back tongue", sample: "哥", samplePinyin: "gē", meaning: "older brother", vietnameseHint: "Âm g/k nhẹ, ít bật hơi.", englishHint: "Like an unaspirated 'k'.", speakText: "哥" },
  { id: "k", label: "k", group: "Back tongue", sample: "看", samplePinyin: "kàn", meaning: "look", vietnameseHint: "Bật hơi rõ.", englishHint: "Like 'k' with a puff of air.", speakText: "看" },
  { id: "h", label: "h", group: "Back tongue", sample: "好", samplePinyin: "hǎo", meaning: "good", vietnameseHint: "Hơi giống h nhưng sâu hơn.", englishHint: "A deeper 'h' from the throat.", speakText: "好" },
  { id: "j", label: "j", group: "Flat tongue", sample: "见", samplePinyin: "jiàn", meaning: "meet", vietnameseHint: "Nhẹ, đầu lưỡi gần răng dưới.", englishHint: "Like a light 'j', tongue forward.", speakText: "见" },
  { id: "q", label: "q", group: "Flat tongue", sample: "请", samplePinyin: "qǐng", meaning: "please", vietnameseHint: "Giống j nhưng bật hơi.", englishHint: "Like 'ch' with the tongue forward.", speakText: "请" },
  { id: "x", label: "x", group: "Flat tongue", sample: "谢", samplePinyin: "xiè", meaning: "thanks", vietnameseHint: "Giống sh nhẹ, lưỡi đưa về trước.", englishHint: "A light 'sh' sound, tongue forward.", speakText: "谢" },
  { id: "zh", label: "zh", group: "Curled tongue", sample: "中", samplePinyin: "zhōng", meaning: "China / middle", vietnameseHint: "Cong lưỡi, gần âm j nhưng dày hơn.", englishHint: "Like 'j' in judge, with tongue curled.", speakText: "中" },
  { id: "ch", label: "ch", group: "Curled tongue", sample: "吃", samplePinyin: "chī", meaning: "eat", vietnameseHint: "Cong lưỡi và bật hơi.", englishHint: "Like 'ch' with the tongue curled.", speakText: "吃" },
  { id: "sh", label: "sh", group: "Curled tongue", sample: "是", samplePinyin: "shì", meaning: "to be", vietnameseHint: "Cong lưỡi, âm sh sâu hơn.", englishHint: "Like 'sh', with the tongue curled.", speakText: "是" },
  { id: "r", label: "r", group: "Curled tongue", sample: "人", samplePinyin: "rén", meaning: "person", vietnameseHint: "Âm r mềm, hơi giống zh nhẹ.", englishHint: "A soft curled 'r', not English 'r'.", speakText: "人" },
  { id: "z", label: "z", group: "Dental", sample: "在", samplePinyin: "zài", meaning: "at / in", vietnameseHint: "Gần dz, không bật hơi.", englishHint: "Like 'ds' in beds.", speakText: "在" },
  { id: "c", label: "c", group: "Dental", sample: "菜", samplePinyin: "cài", meaning: "dish", vietnameseHint: "Giống z nhưng bật hơi.", englishHint: "Like 'ts' with a puff of air.", speakText: "菜" },
  { id: "s", label: "s", group: "Dental", sample: "三", samplePinyin: "sān", meaning: "three", vietnameseHint: "Gần giống s.", englishHint: "Like English 's'.", speakText: "三" },
  { id: "y", label: "y", group: "Glide", sample: "要", samplePinyin: "yào", meaning: "want", vietnameseHint: "Gần giống y/i.", englishHint: "Like English 'y'.", speakText: "要" },
  { id: "w", label: "w", group: "Glide", sample: "我", samplePinyin: "wǒ", meaning: "I / me", vietnameseHint: "Gần giống w/u.", englishHint: "Like English 'w'.", speakText: "我" },
];

export const finals: SoundItem[] = [
  { id: "a", label: "a", group: "Simple", sample: "啊", samplePinyin: "ā", meaning: "he", vietnameseHint: "Miệng mở rộng, âm a rõ.", englishHint: "Open 'ah'.", speakText: "啊" },
  { id: "o", label: "o", group: "Simple", sample: "喔", samplePinyin: "ō", meaning: "I / me", vietnameseHint: "Môi tròn.", englishHint: "Rounded 'o'.", speakText: "喔" },
  { id: "e", label: "e", group: "Simple", sample: "饿", samplePinyin: "è", meaning: "hungry", vietnameseHint: "Âm e sâu, không giống e tiếng Anh.", englishHint: "A back vowel, like 'uh' but firmer.", speakText: "饿" },
  { id: "i", label: "i", group: "Simple", sample: "衣", samplePinyin: "yī", meaning: "you", vietnameseHint: "Gần i.", englishHint: "Like 'ee'.", speakText: "衣" },
  { id: "u", label: "u", group: "Simple", sample: "乌", samplePinyin: "wū", meaning: "not", vietnameseHint: "Gần u.", englishHint: "Like 'oo'.", speakText: "乌" },
  { id: "ü", label: "ü", group: "Simple", sample: "迂", samplePinyin: "yū", meaning: "woman", vietnameseHint: "Miệng tròn như u, lưỡi như i.", englishHint: "Say 'ee' with rounded lips.", speakText: "迂" },
  { id: "ai", label: "ai", group: "Compound", sample: "爱", samplePinyin: "ài", meaning: "love", vietnameseHint: "a + i, kéo mượt.", englishHint: "Like 'eye'.", speakText: "爱" },
  { id: "ei", label: "ei", group: "Compound", sample: "美", samplePinyin: "měi", meaning: "beautiful", vietnameseHint: "e + i.", englishHint: "Like 'ay'.", speakText: "美" },
  { id: "ui", label: "ui", group: "Compound", sample: "会", samplePinyin: "huì", meaning: "can / will", vietnameseHint: "Viết ui, nghe gần uei.", englishHint: "Written ui, pronounced like uei.", speakText: "会" },
  { id: "ao", label: "ao", group: "Compound", sample: "好", samplePinyin: "hǎo", meaning: "good", vietnameseHint: "a + o.", englishHint: "Like 'ow' in how.", speakText: "好" },
  { id: "ou", label: "ou", group: "Compound", sample: "有", samplePinyin: "yǒu", meaning: "have", vietnameseHint: "o + u.", englishHint: "Like 'oh'.", speakText: "有" },
  { id: "iu", label: "iu", group: "Compound", sample: "久", samplePinyin: "jiǔ", meaning: "long time", vietnameseHint: "Viết iu, nghe gần iou.", englishHint: "Written iu, pronounced like iou.", speakText: "久" },
  { id: "ie", label: "ie", group: "Compound", sample: "谢", samplePinyin: "xiè", meaning: "thanks", vietnameseHint: "i + e nhẹ.", englishHint: "Like 'yeh'.", speakText: "谢" },
  { id: "üe", label: "üe", group: "Compound", sample: "月", samplePinyin: "yuè", meaning: "moon / month", vietnameseHint: "ü + e.", englishHint: "Rounded lips, then 'eh'.", speakText: "月" },
  { id: "er", label: "er", group: "Compound", sample: "儿", samplePinyin: "ér", meaning: "person", vietnameseHint: "Âm cuốn lưỡi đặc biệt.", englishHint: "A special retroflex final.", speakText: "儿" },
  { id: "an", label: "an", group: "Nasal", sample: "安", samplePinyin: "ān", meaning: "look", vietnameseHint: "Kết thúc bằng n.", englishHint: "Like 'ahn'.", speakText: "安" },
  { id: "en", label: "en", group: "Nasal", sample: "恩", samplePinyin: "ēn", meaning: "very", vietnameseHint: "Kết thúc bằng n.", englishHint: "Like 'un' in fun.", speakText: "恩" },
  { id: "in", label: "in", group: "With i", sample: "因", samplePinyin: "yīn", meaning: "new", vietnameseHint: "i + n.", englishHint: "Like 'een'.", speakText: "因" },
  { id: "un", label: "un", group: "With u", sample: "问", samplePinyin: "wèn", meaning: "ask", vietnameseHint: "Viết un, nghe gần uen.", englishHint: "Written un, pronounced like uen.", speakText: "问" },
  { id: "ün", label: "ün", group: "With ü", sample: "云", samplePinyin: "yún", meaning: "cloud", vietnameseHint: "ü + n.", englishHint: "Rounded 'ee' plus n.", speakText: "云" },
  { id: "ang", label: "ang", group: "Nasal", sample: "昂", samplePinyin: "áng", meaning: "busy", vietnameseHint: "Âm mũi sau -ng.", englishHint: "Open 'ah' plus back nasal.", speakText: "昂" },
  { id: "eng", label: "eng", group: "Nasal", sample: "亨", samplePinyin: "hēng", meaning: "cold", vietnameseHint: "Âm mũi sau -ng.", englishHint: "Back nasal ending.", speakText: "亨" },
  { id: "ing", label: "ing", group: "With i", sample: "英", samplePinyin: "yīng", meaning: "please", vietnameseHint: "i + ng.", englishHint: "Like 'eeng'.", speakText: "英" },
  { id: "ong", label: "ong", group: "Nasal", sample: "轰", samplePinyin: "hōng", meaning: "China / middle", vietnameseHint: "Môi tròn, kết thúc -ng.", englishHint: "Rounded vowel plus back nasal.", speakText: "轰" },
];

export const toneSyllables: SyllableItem[] = [
  { base: "ma", hanzi: "妈 麻 马 骂 吗", meaning: "mom / hemp / horse / scold / question", tones: ["mā", "má", "mǎ", "mà", "ma"] },
  { base: "shi", hanzi: "诗 十 使 是", meaning: "poem / ten / make / to be", tones: ["shī", "shí", "shǐ", "shì"] },
  { base: "hao", hanzi: "蒿 豪 好 号", meaning: "plant / grand / good / number", tones: ["hāo", "háo", "hǎo", "hào"] },
  { base: "qing", hanzi: "青 情 请 庆", meaning: "green / feeling / please / celebrate", tones: ["qīng", "qíng", "qǐng", "qìng"] },
];

export const survivalSounds = [
  { chinese: "你好", pinyin: "nǐ hǎo", meaning: "hello", speakText: "你好" },
  { chinese: "谢谢", pinyin: "xiè xie", meaning: "thanks", speakText: "谢谢" },
  { chinese: "我是越南人", pinyin: "wǒ shì Yuènán rén", meaning: "I am Vietnamese", speakText: "我是越南人" },
  { chinese: "我会一点中文", pinyin: "wǒ huì yì diǎn Zhōngwén", meaning: "I know a little Chinese", speakText: "我会一点中文" },
  { chinese: "请说慢一点", pinyin: "qǐng shuō màn yì diǎn", meaning: "please speak slower", speakText: "请说慢一点" },
  { chinese: "这个是什么意思", pinyin: "zhè ge shì shén me yì si", meaning: "what does this mean?", speakText: "这个是什么意思" },
];
