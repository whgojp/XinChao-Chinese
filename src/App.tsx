import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Globe2,
  Search,
  SkipBack,
  SkipForward,
  Target,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import pinyinData from "../public/data/pinyin-syllables.json";
import { availableSyllableAudio } from "./data/audioAvailability";
import { confusingSoundGroups } from "./data/confusingSounds";
import { grammarPatterns } from "./data/grammarPatterns";
import { lessons } from "./data/lessons";
import { finals, initials, SoundItem } from "./data/pinyin";
import { ConfusingSoundGroup, GrammarPattern, HskDictionaryEntry, LearningStatus, LessonItem } from "./types/learning";
import { playPinyinAudio } from "./utils/speech";

type View = "sounds" | "syllables" | "tones" | "confusing";
type Module = "pinyin" | "syllables" | "confusingSounds" | "dictionary" | "grammar" | "lessons" | "progress";
type Lang = "zh" | "en" | "vi";
type Status = "new" | "learning" | "hard" | "mastered";
type Filter = "all" | "high" | "hard" | "mastered" | "rare";
type LearningStore = Record<string, LearningStatus>;
type DictionaryManifest = { total: number; levels: Array<{ level: string; file: string; count: number }> };
type ProgressRecommendation = {
  module: Module;
  title: string;
  description: string;
};
type ProgressQueueItem = {
  key: string;
  module: Module;
  title: string;
  detail: string;
  status: LearningStatus;
};
const DICTIONARY_PAGE_SIZE = 120;

type SoundMeta = {
  status: Status;
  commonMistake: string;
  practiceWords: string[];
  vietnameseCompare: string;
  confusedWith?: string;
};

type ToneInfo = {
  full: string;
  num: string;
  char: string;
  freq: string;
  valid: boolean;
  rare: boolean;
};

type Syllable = {
  pinyin: string;
  initial: string;
  final: string;
  abbr: string;
  bopomofo: string;
  basic: boolean;
  syllables: ToneInfo[];
};

type PinyinData = {
  initials: string[];
  finals: string[];
  table: Syllable[];
};

const data = pinyinData as PinyinData;
const learningStorageKey = "xinchao:learning-status:v1";

const vietnameseMeaning: Record<string, string> = {
  dad: "bố / ba",
  afraid: "sợ",
  mom: "mẹ",
  send: "gửi / phát",
  particle: "trợ từ",
  she: "cô ấy",
  you: "bạn / anh / chị",
  come: "đến",
  "older brother": "anh trai",
  look: "nhìn / xem",
  good: "tốt / hay",
  meet: "gặp",
  please: "xin / làm ơn",
  thanks: "cảm ơn",
  "China / middle": "Trung Quốc / giữa",
  eat: "ăn",
  "to be": "là",
  person: "người",
  "at / in": "ở / tại",
  dish: "món ăn",
  three: "ba",
  want: "muốn",
  "I / me": "tôi / mình",
  he: "anh ấy",
  hungry: "đói",
  not: "không",
  woman: "phụ nữ",
  love: "yêu / thích",
  beautiful: "đẹp",
  have: "có",
  very: "rất",
  busy: "bận",
  cold: "lạnh",
  home: "nhà",
  small: "nhỏ",
  "long time": "lâu",
  day: "ngày / trời",
  new: "mới",
  "miss / think": "nhớ / nghĩ",
  flower: "hoa",
  say: "nói",
  "fast / happy": "nhanh / vui",
  "can / will": "biết / sẽ",
  play: "chơi",
  ask: "hỏi",
  light: "ánh sáng",
  "moon / month": "trăng / tháng",
  far: "xa",
  cloud: "mây",
};

const chineseMeaning: Record<string, string> = {
  dad: "爸爸",
  afraid: "害怕",
  mom: "妈妈",
  send: "发送 / 发出",
  particle: "助词",
  she: "她",
  you: "你",
  come: "来",
  "older brother": "哥哥",
  look: "看",
  good: "好",
  meet: "见面",
  please: "请",
  thanks: "谢谢",
  "China / middle": "中国 / 中间",
  eat: "吃",
  "to be": "是",
  person: "人",
  "at / in": "在",
  dish: "菜",
  three: "三",
  want: "要 / 想要",
  "I / me": "我",
  he: "他",
  hungry: "饿",
  not: "不",
  woman: "女 / 女人",
  love: "爱",
  beautiful: "美",
  have: "有",
  very: "很",
  busy: "忙",
  cold: "冷",
  home: "家",
  small: "小",
  "long time": "久",
  day: "天",
  new: "新",
  "miss / think": "想 / 想念",
  flower: "花",
  say: "说",
  "fast / happy": "快",
  "can / will": "会",
  play: "玩",
  ask: "问",
  light: "光",
  "moon / month": "月",
  far: "远",
  cloud: "云",
};

const copy = {
  zh: {
    langName: "中文",
    title: "汉语拼音音节表",
    subtitle: "为越南语母语者设计的中文发音入门工具",
    productName: "XinChao Chinese",
    sounds: "基础发音",
    syllables: "拼音组合",
    confusingSounds: "易混音",
    characters: "汉字入门",
    vocabulary: "高频词汇",
    dictionary: "HSK 字典",
    dictionarySearch: "搜索 爱、爸爸、bàba、一级、动",
    grammar: "基础句型",
    lessons: "短句 / 课文",
    progressPage: "学习进度",
    tones: "声调练习",
    confusing: "易混音",
    search: "搜索 p、pa、pà、怕、zh、ang",
    selected: "当前选中",
    currentSound: "当前音",
    meaning: "中文释义",
    vietnameseCue: "越南语提示",
    englishCue: "英语提示",
    mistake: "常见错误",
    practice: "练习词",
    compare: "越南语发音对比",
    playAudio: "播放音频",
    markMastered: "标记已掌握",
    markHard: "标记易错",
    initials: "声母",
    finals: "韵母",
    initialsDesc: "先建立发音位置和送气感。",
    finalsDesc: "再练韵母、前后鼻音和 ü。",
    tableTitle: "拼音组合音节表",
    tableSubtitle: "点击格子查看声调、示例字和练习入口",
    syllableCount: "个音节",
    zeroInitial: "零声母",
    modalInfo: "声调详情",
    initial: "声母",
    final: "韵母",
    bopomofo: "注音",
    rare: "少见",
    freq: "频率",
    progress: "学习进度",
    today: "今日练习",
    mastered: "已掌握",
    hard: "易错音",
    localRecords: "本机记录",
    standardAudio: "标准音频",
    browserAudio: "浏览器发音",
    invalidTone: "少见/暂不练",
    filters: "筛选",
    all: "全部",
    high: "高频",
    rareOnly: "罕见",
    pronunciationFocus: "发音重点",
    tonePractice: "声调练习",
    learningActions: "学习操作",
    priority: "学习优先级",
    nextStep: "推荐下一步",
    startPractice: "开始练习",
    markLearning: "恢复学习中",
    moduleGoal: "学习目标",
    reserved: "功能入口已预留，下一版可接入练习逻辑。",
  },
  en: {
    langName: "English",
    title: "Chinese Pinyin Syllable Table",
    subtitle: "A Mandarin pronunciation workspace for Vietnamese speakers.",
    productName: "XinChao Chinese",
    sounds: "Basic sounds",
    syllables: "Syllables",
    confusingSounds: "Confusing sounds",
    characters: "Characters",
    vocabulary: "Vocabulary",
    dictionary: "HSK Dictionary",
    dictionarySearch: "Search 爱, 爸爸, bàba, 一级, verb",
    grammar: "Patterns",
    lessons: "Lessons",
    progressPage: "Progress",
    tones: "Tone drills",
    confusing: "Confusing pairs",
    search: "Search p, pa, pà, 怕, zh, ang",
    selected: "Selected",
    currentSound: "Current sound",
    meaning: "Meaning",
    vietnameseCue: "Vietnamese cue",
    englishCue: "English cue",
    mistake: "Common mistake",
    practice: "Practice words",
    compare: "Vietnamese comparison",
    playAudio: "Play audio",
    markMastered: "Mark mastered",
    markHard: "Mark difficult",
    initials: "Initials",
    finals: "Finals",
    initialsDesc: "Start with mouth position and aspiration.",
    finalsDesc: "Then practice finals, nasals, and ü.",
    tableTitle: "Pinyin Syllable Table",
    tableSubtitle: "Click a cell to review tones, examples, and drills.",
    syllableCount: "syllables",
    zeroInitial: "Zero Initial",
    modalInfo: "Tone details",
    initial: "Initial",
    final: "Final",
    bopomofo: "Bopomofo",
    rare: "Rare",
    freq: "Freq",
    progress: "Progress",
    today: "Today",
    mastered: "Mastered",
    hard: "Difficult",
    localRecords: "Local records",
    standardAudio: "Native audio",
    browserAudio: "Browser voice",
    invalidTone: "Rare / skip",
    filters: "Filters",
    all: "All",
    high: "High freq",
    rareOnly: "Rare",
    pronunciationFocus: "Pronunciation focus",
    tonePractice: "Tone practice",
    learningActions: "Actions",
    priority: "Priority",
    nextStep: "Next step",
    startPractice: "Start practice",
    markLearning: "Back to learning",
    moduleGoal: "Goal",
    reserved: "Entry reserved. Drill logic can be connected later.",
  },
  vi: {
    langName: "Tiếng Việt",
    title: "Bảng âm tiết Pinyin tiếng Trung",
    subtitle: "Công cụ luyện phát âm tiếng Trung cho người Việt.",
    productName: "XinChao Chinese",
    sounds: "Âm cơ bản",
    syllables: "Âm tiết",
    confusingSounds: "Âm dễ nhầm",
    characters: "Chữ Hán",
    vocabulary: "Từ vựng",
    dictionary: "Từ điển HSK",
    dictionarySearch: "Tìm 爱, 爸爸, bàba, 一级, động từ",
    grammar: "Mẫu câu",
    lessons: "Bài hội thoại",
    progressPage: "Tiến độ",
    tones: "Luyện thanh",
    confusing: "Âm dễ nhầm",
    search: "Tìm p, pa, pà, 怕, zh, ang",
    selected: "Đang chọn",
    currentSound: "Âm hiện tại",
    meaning: "Nghĩa",
    vietnameseCue: "Gợi ý tiếng Việt",
    englishCue: "Gợi ý tiếng Anh",
    mistake: "Lỗi thường gặp",
    practice: "Từ luyện tập",
    compare: "So sánh với tiếng Việt",
    playAudio: "Nghe âm thanh",
    markMastered: "Đánh dấu đã thuộc",
    markHard: "Đánh dấu dễ sai",
    initials: "Thanh mẫu",
    finals: "Vận mẫu",
    initialsDesc: "Bắt đầu bằng vị trí miệng và bật hơi.",
    finalsDesc: "Sau đó luyện vận mẫu, âm mũi và ü.",
    tableTitle: "Bảng ghép âm Pinyin",
    tableSubtitle: "Nhấn vào ô để xem thanh điệu, ví dụ và bài luyện.",
    syllableCount: "âm tiết",
    zeroInitial: "Không có thanh mẫu",
    modalInfo: "Chi tiết thanh điệu",
    initial: "Thanh mẫu",
    final: "Vận mẫu",
    bopomofo: "Chú âm",
    rare: "Hiếm",
    freq: "Tần suất",
    progress: "Tiến độ",
    today: "Hôm nay",
    mastered: "Đã thuộc",
    hard: "Dễ sai",
    localRecords: "Lưu trên máy",
    standardAudio: "Âm chuẩn",
    browserAudio: "Giọng trình duyệt",
    invalidTone: "Hiếm / bỏ qua",
    filters: "Bộ lọc",
    all: "Tất cả",
    high: "Tần suất cao",
    rareOnly: "Hiếm",
    pronunciationFocus: "Trọng điểm phát âm",
    tonePractice: "Luyện thanh",
    learningActions: "Thao tác",
    priority: "Ưu tiên học",
    nextStep: "Bước tiếp theo",
    startPractice: "Bắt đầu luyện",
    markLearning: "Học lại",
    moduleGoal: "Mục tiêu",
    reserved: "Đã chừa chỗ. Có thể nối logic luyện tập ở bản sau.",
  },
} satisfies Record<Lang, Record<string, string>>;

const modules: Array<{ id: Module; labelKey: keyof typeof copy.zh }> = [
  { id: "pinyin", labelKey: "sounds" },
  { id: "syllables", labelKey: "syllables" },
  { id: "confusingSounds", labelKey: "confusingSounds" },
  { id: "dictionary", labelKey: "dictionary" },
  { id: "grammar", labelKey: "grammar" },
  { id: "lessons", labelKey: "lessons" },
  { id: "progress", labelKey: "progressPage" },
];

const groupLabels: Record<string, string> = {
  Lips: "双唇音 Lips",
  "Tongue tip": "舌尖音 Tongue tip",
  "Back tongue": "舌根音 Back tongue",
  "Flat tongue": "舌面音 Palatal",
  "Curled tongue": "卷舌音 Retroflex",
  Dental: "平舌音 Dental",
  Glide: "介音 Glide",
  Simple: "单韵母 Simple finals",
  Compound: "复韵母 Compound finals",
  Nasal: "鼻韵母 Nasal finals",
  "With i": "i 介音 With i",
  "With u": "u 介音 With u",
  "With ü": "ü 介音 With ü",
};

const soundMeta: Record<string, SoundMeta> = {
  b: { status: "learning", commonMistake: "容易把 b 读得太像越南语 b，注意它更接近不送气的 p。", practiceWords: ["爸 bà", "不 bù", "北京 Běijīng"], confusedWith: "p", vietnameseCompare: "b / p：中文 p 需要明显送气，b 不送气。" },
  p: { status: "hard", commonMistake: "容易读成不送气的 b。", practiceWords: ["怕 pà", "跑 pǎo", "朋友 péngyou"], confusedWith: "b", vietnameseCompare: "p 要有清楚气流，越南语学习者常把它读轻。" },
  d: { status: "learning", commonMistake: "容易和 t 混淆，d 不送气。", practiceWords: ["的 de", "大 dà", "对 duì"], confusedWith: "t", vietnameseCompare: "d / t：中文 t 需要送气，d 更短。" },
  t: { status: "hard", commonMistake: "容易少送气，听起来像 d。", practiceWords: ["她 tā", "天 tiān", "听 tīng"], confusedWith: "d", vietnameseCompare: "t 需要明显气流，先用纸片测试。" },
  g: { status: "learning", commonMistake: "容易和 k 混淆，g 不送气。", practiceWords: ["哥 gē", "高 gāo", "中国 Zhōngguó"], confusedWith: "k", vietnameseCompare: "g / k：k 送气，g 不送气。" },
  k: { status: "hard", commonMistake: "容易读成不送气的 g。", practiceWords: ["看 kàn", "可以 kěyǐ", "快 kuài"], confusedWith: "g", vietnameseCompare: "k 要比越南语里常见的 k 更有气流。" },
  zh: { status: "hard", commonMistake: "舌头没有卷起，容易读成 z 或 j。", practiceWords: ["中 zhōng", "知道 zhīdào", "中国 Zhōngguó"], confusedWith: "z / j", vietnameseCompare: "zh/ch/sh/r 是越南学习者的重点难点：舌尖卷起。" },
  ch: { status: "hard", commonMistake: "卷舌不足，且送气不够。", practiceWords: ["吃 chī", "茶 chá", "超 chāo"], confusedWith: "zh / q", vietnameseCompare: "ch = 卷舌 + 送气，不是普通 ch。" },
  sh: { status: "hard", commonMistake: "容易读成 s 或 x。", practiceWords: ["是 shì", "说 shuō", "什么 shénme"], confusedWith: "s / x", vietnameseCompare: "sh 要卷舌，声音比 s 更靠后。" },
  r: { status: "hard", commonMistake: "容易读成英语 r 或越南语 r。", practiceWords: ["人 rén", "热 rè", "如果 rúguǒ"], confusedWith: "zh", vietnameseCompare: "r 是柔和卷舌音，不要卷成英语 r。" },
  z: { status: "learning", commonMistake: "容易和 zh 或 c 混。", practiceWords: ["在 zài", "走 zǒu", "自己 zìjǐ"], confusedWith: "c / zh", vietnameseCompare: "z/c/s 是平舌音，舌尖靠近牙齿。" },
  c: { status: "hard", commonMistake: "容易读成不送气的 z。", practiceWords: ["菜 cài", "从 cóng", "厕所 cèsuǒ"], confusedWith: "z", vietnameseCompare: "c 是送气平舌音。" },
  s: { status: "new", commonMistake: "容易和 sh 混淆。", practiceWords: ["三 sān", "四 sì", "所以 suǒyǐ"], confusedWith: "sh", vietnameseCompare: "s 不卷舌，声音在前面。" },
  j: { status: "learning", commonMistake: "舌位太靠后，容易像 zh。", practiceWords: ["见 jiàn", "今天 jīntiān", "家 jiā"], confusedWith: "zh", vietnameseCompare: "j/q/x 是舌面音，舌面靠近硬腭。" },
  q: { status: "hard", commonMistake: "送气不足会像 j。", practiceWords: ["请 qǐng", "去 qù", "钱 qián"], confusedWith: "j", vietnameseCompare: "q = j 的位置 + 清楚送气。" },
  x: { status: "hard", commonMistake: "容易读成 sh。", practiceWords: ["谢 xiè", "想 xiǎng", "学习 xuéxí"], confusedWith: "sh", vietnameseCompare: "x 比 sh 更靠前，不卷舌。" },
  an: { status: "learning", commonMistake: "容易和 ang 混，结尾不够清楚。", practiceWords: ["看 kàn", "慢 màn", "喜欢 xǐhuan"], confusedWith: "ang", vietnameseCompare: "an / ang：一个前鼻音，一个后鼻音。" },
  ang: { status: "hard", commonMistake: "容易读成 an。", practiceWords: ["忙 máng", "想 xiǎng", "房 fáng"], confusedWith: "an", vietnameseCompare: "ang 结尾在口腔后部，像 -ng。" },
  en: { status: "learning", commonMistake: "容易和 eng 混。", practiceWords: ["很 hěn", "人 rén", "门 mén"], confusedWith: "eng", vietnameseCompare: "en / eng：注意前后鼻音。" },
  eng: { status: "hard", commonMistake: "容易读成 en。", practiceWords: ["冷 lěng", "朋友 péngyou", "能 néng"], confusedWith: "en", vietnameseCompare: "eng 后鼻音更靠后。" },
  in: { status: "learning", commonMistake: "容易和 ing 混。", practiceWords: ["新 xīn", "今天 jīntiān", "您 nín"], confusedWith: "ing", vietnameseCompare: "in / ing：先练短 n，再练后鼻 ng。" },
  ing: { status: "hard", commonMistake: "容易读成 in。", practiceWords: ["请 qǐng", "听 tīng", "名字 míngzi"], confusedWith: "in", vietnameseCompare: "ing 结尾要有后鼻音。" },
  ü: { status: "hard", commonMistake: "嘴唇不够圆，容易读成 u 或 i。", practiceWords: ["女 nǚ", "去 qù", "绿 lǜ"], confusedWith: "u", vietnameseCompare: "ü：嘴像 u，舌头像 i，是越南学习者重点。" },
};

const defaultMeta: SoundMeta = {
  status: "new" as Status,
  commonMistake: "先听标准音，再模仿口型和气流。",
  practiceWords: ["听一遍", "跟读三遍", "放进一句话"],
  vietnameseCompare: "和越南语相近，但要注意普通话的声调、送气和舌位。",
};

const statusLabels: Record<Status, { zh: string; en: string; vi: string }> = {
  new: { zh: "未学", en: "New", vi: "Mới" },
  learning: { zh: "学习中", en: "Learning", vi: "Đang học" },
  hard: { zh: "易错", en: "Difficult", vi: "Dễ sai" },
  mastered: { zh: "已掌握", en: "Mastered", vi: "Đã thuộc" },
};

const toneLabels = [
  { zh: "一声", en: "Tone 1", vi: "Thanh 1" },
  { zh: "二声", en: "Tone 2", vi: "Thanh 2" },
  { zh: "三声", en: "Tone 3", vi: "Thanh 3" },
  { zh: "四声", en: "Tone 4", vi: "Thanh 4" },
  { zh: "轻声", en: "Neutral", vi: "Thanh nhẹ" },
];

const filterOptions: Array<{ id: Filter; labelKey: keyof typeof copy.zh }> = [
  { id: "all", labelKey: "all" },
  { id: "high", labelKey: "high" },
  { id: "hard", labelKey: "hard" },
  { id: "mastered", labelKey: "mastered" },
  { id: "rare", labelKey: "rareOnly" },
];

const languageOptions: Array<{ lang: Lang; dot: string }> = [
  { lang: "zh", dot: "red" },
  { lang: "en", dot: "blue" },
  { lang: "vi", dot: "green" },
];

function readLearningStore(): LearningStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(learningStorageKey);
    return raw ? (JSON.parse(raw) as LearningStore) : {};
  } catch {
    return {};
  }
}

function statusKey(scope: string, id: string) {
  return `${scope}:${id}`;
}

function normalizeStatus(status: LearningStatus | Status): Status {
  if (status === "difficult") return "hard";
  return status;
}

function toLearningStatus(status: Status): LearningStatus {
  if (status === "hard") return "difficult";
  return status;
}

function statusForKey(store: LearningStore, key: string, fallback: LearningStatus | Status = "new"): Status {
  return normalizeStatus(store[key] || fallback);
}

function learningStatusForKey(store: LearningStore, key: string, fallback: LearningStatus = "new"): LearningStatus {
  return store[key] || fallback;
}

function groupItems(items: SoundItem[]) {
  return items.reduce<Record<string, SoundItem[]>>((groups, item) => {
    groups[item.group] = [...(groups[item.group] || []), item];
    return groups;
  }, {});
}

function findSyllable(initial: string, final: string) {
  return data.table.find((item) => item.initial === initial && item.final === final);
}

function stripTone(pinyin: string) {
  return pinyin.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace("ü", "v").replace("ê", "e").replace(/\s+/g, "").toLowerCase();
}

function audioKeyFor(key: string) {
  return key.replace("ü", "v").replace("ê", "e").toLowerCase();
}

function hasSyllableAudio(key: string) {
  return availableSyllableAudio.has(audioKeyFor(key));
}

function soundKind(item: SoundItem) {
  return initials.some((initial) => initial.id === item.id) ? "initial" : "final";
}

function toneFrequency(tone?: ToneInfo | null) {
  if (!tone || tone.rare) return 0;
  const parsed = Number(tone.freq);
  return Number.isFinite(parsed) ? parsed : 0;
}

function syllableFrequency(syllable?: Syllable | null) {
  if (!syllable) return 0;
  return Math.max(...syllable.syllables.filter((tone) => tone.valid).map(toneFrequency), 0);
}

function syllableStatus(syllable?: Syllable | null): Status {
  if (!syllable) return "new";
  const initialStatus = soundMeta[syllable.initial]?.status;
  const finalStatus = soundMeta[syllable.final]?.status;
  if (initialStatus === "hard" || finalStatus === "hard") return "hard";
  if (initialStatus === "mastered" || finalStatus === "mastered") return "mastered";
  if (initialStatus === "learning" || finalStatus === "learning") return "learning";
  return "new";
}

function priorityFor(syllable?: Syllable | null) {
  const frequency = syllableFrequency(syllable);
  const isRare = Boolean(syllable?.syllables.some((tone) => tone.valid && tone.rare));
  if (frequency >= 8) return { level: "P0", className: "p0", zh: "高频，建议优先掌握", en: "High frequency. Learn first.", vi: "Tần suất cao, nên học trước." };
  if (frequency >= 5) return { level: "P1", className: "p1", zh: "常见，建议掌握", en: "Common. Recommended.", vi: "Thường gặp, nên nắm vững." };
  if (frequency >= 2) return { level: "P2", className: "p2", zh: "低频，可以后续学习", en: "Lower frequency. Learn later.", vi: "Ít gặp hơn, có thể học sau." };
  return { level: "P3", className: "p3", zh: isRare ? "罕见，初学者可先跳过" : "较少见，初学者可先跳过", en: "Rare. Beginners can skip for now.", vi: "Hiếm, người mới có thể bỏ qua trước." };
}

function syllableMatchesFilter(syllable: Syllable, filter: Filter, currentStatus = syllableStatus(syllable)) {
  const priority = priorityFor(syllable);
  if (filter === "all") return true;
  if (filter === "high") return priority.level === "P0" || priority.level === "P1";
  if (filter === "hard") return currentStatus === "hard";
  if (filter === "mastered") return currentStatus === "mastered";
  return priority.level === "P3";
}

function detailCueFor(item: SoundItem, meta: SoundMeta, lang: Lang, t: Record<string, string>) {
  if (lang === "vi") {
    return { className: "detail-block highlight", label: t.vietnameseCue, text: item.vietnameseHint };
  }
  if (lang === "en") {
    return { className: "detail-block muted", label: t.englishCue, text: item.englishHint };
  }
  return { className: "detail-block highlight", label: t.compare, text: meta.vietnameseCompare };
}

function meaningFor(item: SoundItem, lang: Lang) {
  if (lang === "zh") return chineseMeaning[item.meaning] || item.meaning;
  if (lang === "vi") return vietnameseMeaning[item.meaning] || item.meaning;
  return item.meaning;
}

function metaFor(item?: SoundItem | null) {
  if (!item) return defaultMeta;
  return { ...defaultMeta, ...(soundMeta[item.id] || {}) };
}

function syllableExample(syllable: Syllable, sound?: SoundItem) {
  const matchedTone = sound
    ? syllable.syllables.find((tone) => tone.char === sound.sample || tone.full === sound.samplePinyin)
    : null;
  return matchedTone || syllable.syllables.find((tone) => tone.valid && tone.char) || syllable.syllables[0];
}

function matchesSound(item: SoundItem, query: string, lang: Lang) {
  if (!query) return true;
  const haystack = [item.label, item.sample, item.samplePinyin, meaningFor(item, lang), item.meaning, item.group].join(" ").toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function matchesSyllable(item: Syllable, query: string) {
  if (!query) return true;
  const haystack = [item.pinyin, item.initial, item.final, item.bopomofo, ...item.syllables.flatMap((tone) => [tone.full, tone.num, tone.char])]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function LanguageSwitcher({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  const [open, setOpen] = useState(false);
  const t = copy[lang];
  return (
    <div className="language-picker compact">
      <button className="language-toggle" type="button" onClick={() => setOpen((value) => !value)}>
        <Globe2 size={17} />
        {t.langName}
        <ChevronDown className={open ? "open" : ""} size={16} />
      </button>
      {open && (
        <div className="language-menu">
          {languageOptions.map((option) => (
            <button
              key={option.lang}
              type="button"
              onClick={() => {
                setLang(option.lang);
                setOpen(false);
              }}
            >
              <span className={`lang-dot ${option.dot}`} />
              {copy[option.lang].langName}
              {lang === option.lang && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProgressSummary({ lang, learningStore }: { lang: Lang; learningStore: LearningStore }) {
  const t = copy[lang];
  const statuses = Object.values(learningStore);
  const localActivity = statuses.filter((status) => status === "learning" || status === "mastered" || status === "difficult").length;
  const mastered = statuses.filter((status) => status === "mastered").length;
  const difficult = statuses.filter((status) => status === "difficult").length;
  return (
    <section className="progress-summary" aria-label={t.progress}>
      <div>
        <span>{t.today}</span>
        <strong>{localActivity}</strong>
      </div>
      <div>
        <span>{t.mastered}</span>
        <strong>{mastered}</strong>
      </div>
      <div>
        <span>{t.hard}</span>
        <strong>{difficult}</strong>
      </div>
    </section>
  );
}

function PinyinCard({ item, selected, lang, status, onSelect }: { item: SoundItem; selected: boolean; lang: Lang; status: Status; onSelect: (item: SoundItem) => void }) {
  const meta = metaFor(item);
  return (
    <button className={["sound-card", `status-${status}`, selected ? "active" : ""].join(" ")} type="button" onClick={() => onSelect(item)}>
      <span className="status-dot" aria-label={statusLabels[status][lang]} />
      <span className="sound-label">{item.label}</span>
      <span className="sound-example">{item.sample} {item.samplePinyin}</span>
    </button>
  );
}

function PinyinGroup({ group, items, selectedSound, lang, learningStore, onSelect }: { group: string; items: SoundItem[]; selectedSound: SoundItem; lang: Lang; learningStore: LearningStore; onSelect: (item: SoundItem) => void }) {
  return (
    <div className="sound-group" key={group}>
      <div className="group-title">
        <span>{groupLabels[group] || group}</span>
        <small>{items.length}</small>
      </div>
      <div className="sound-grid">
        {items.map((item) => (
          <PinyinCard key={item.id} item={item} selected={selectedSound.id === item.id} lang={lang} status={statusForKey(learningStore, statusKey("pinyin", item.id), metaFor(item).status)} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}

function PinyinDetailPanel({ item, syllable, lang, status, onPlay, onPlayTone, onSetStatus }: { item: SoundItem; syllable: Syllable | null; lang: Lang; status: Status; onPlay: () => void; onPlayTone: (tone: ToneInfo) => void; onSetStatus: (status: Status) => void }) {
  const t = copy[lang];
  const meta = metaFor(item);
  const exampleTone = syllable ? syllableExample(syllable, item) : null;
  const validTones = syllable?.syllables.filter((tone) => tone.valid && (hasSyllableAudio(tone.num) || tone.num.endsWith("5"))) || [];
  const priority = priorityFor(syllable);
  const detailCue = detailCueFor(item, meta, lang, t);
  return (
    <aside className="right-panel">
      <section className="detail-section selected-section">
        <span className="panel-kicker">{t.selected}</span>
        <div className="detail-hero">
          <strong>{syllable?.pinyin || item.label}</strong>
          <span>{exampleTone ? `${exampleTone.char || "-"} ${exampleTone.full}` : `${item.sample} ${item.samplePinyin}`}</span>
        </div>
        <div className="status-row">
          <span className={`status-pill ${status}`}>{statusLabels[status][lang]}</span>
          {meta.confusedWith && <span className="soft-pill">vs {meta.confusedWith}</span>}
        </div>
        <div className={`priority-badge ${priority.className}`}>
          <span>{t.priority}</span>
          <strong>{priority.level}</strong>
          <p>{priority[lang]}</p>
        </div>
        <button className="primary-action" type="button" onClick={onPlay}>
          <Volume2 size={18} />
          {t.playAudio}
        </button>
      </section>

      <section className="detail-section">
        <h3>{t.pronunciationFocus}</h3>
        <div className="focus-list">
          <p><strong>{detailCue.label}</strong>{detailCue.text}</p>
          <p><strong>{t.mistake}</strong>{meta.commonMistake}</p>
          {meta.confusedWith && <p><strong>{t.confusing}</strong>vs {meta.confusedWith}</p>}
        </div>
      </section>

      <section className="detail-section">
        <h3>{t.practice}</h3>
        <div className="practice-list">
          {meta.practiceWords.map((word) => (
            <button key={word} type="button" onClick={() => void playPinyinAudio({ audioKey: stripTone(word), fallbackText: word, allowFinalFallback: false })}>{word}</button>
          ))}
        </div>
      </section>

      {syllable && (
        <section className="detail-section">
          <h3>{t.tonePractice}</h3>
          <div className="tone-mini-grid">
            {validTones.map((tone, index) => (
              <button className={hasSyllableAudio(tone.num) ? "has-audio" : "tts-audio"} key={tone.num} type="button" onClick={() => onPlayTone(tone)}>
                <strong>{tone.full}</strong>
                <em>{tone.char || "-"}</em>
                <span>{toneLabels[index]?.[lang] || tone.num}</span>
                <small>{hasSyllableAudio(tone.num) ? t.standardAudio : t.browserAudio}</small>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="detail-section action-section">
        <h3>{t.learningActions}</h3>
        <div className="mark-actions">
          <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />{t.markMastered}</button>
          <button type="button" onClick={() => onSetStatus("hard")}><Flag size={16} />{t.markHard}</button>
          <button type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />{t.markLearning}</button>
        </div>
      </section>
    </aside>
  );
}

function PinyinFilterTabs({ filter, setFilter, lang }: { filter: Filter; setFilter: (filter: Filter) => void; lang: Lang }) {
  const t = copy[lang];
  return (
    <div className="filter-tabs" aria-label={t.filters}>
      {filterOptions.map((option) => (
        <button key={option.id} className={filter === option.id ? "active" : ""} type="button" onClick={() => setFilter(option.id)}>
          {t[option.labelKey]}
        </button>
      ))}
    </div>
  );
}

function SyllableTable({ lang, query, filter, learningStore, selectedSyllable, hoverCell, setHoverCell, onSelect }: { lang: Lang; query: string; filter: Filter; learningStore: LearningStore; selectedSyllable: Syllable | null; hoverCell: { initial: string; final: string } | null; setHoverCell: (cell: { initial: string; final: string } | null) => void; onSelect: (syllable: Syllable) => void }) {
  const t = copy[lang];
  return (
    <section className="table-shell">
      <div className="table-header compact-table-header">
        <div>
          <h2>{t.tableTitle}</h2>
          <p>{t.tableSubtitle}</p>
        </div>
        <span>{data.table.length} {t.syllableCount}</span>
      </div>
      <div className="table-scroll">
        <table className="pinyin-table">
          <thead>
            <tr>
              <th className="corner-cell">{t.initial} / {t.final}</th>
              {data.finals.map((final) => <th key={final}>{final}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.initials.map((initial) => (
              <tr key={initial || "zero"}>
                <th className="row-head">{initial || t.zeroInitial}</th>
                {data.finals.map((final) => {
                  const syllable = findSyllable(initial, final);
                  const highlighted = hoverCell && (hoverCell.initial === initial || hoverCell.final === final);
                  const status = syllable ? statusForKey(learningStore, statusKey("syllable", syllable.pinyin), syllableStatus(syllable)) : "new";
                  const visible = syllable && matchesSyllable(syllable, query) && syllableMatchesFilter(syllable, filter, status);
                  const priority = priorityFor(syllable);
                  return (
                    <td key={`${initial}-${final}`} className={[syllable ? "has-syllable" : "empty-cell", highlighted && syllable ? "cell-highlight" : "", selectedSyllable?.pinyin === syllable?.pinyin ? "cell-selected" : ""].join(" ")} onClick={() => syllable && onSelect(syllable)}>
                      {syllable && visible ? (
                        <button
                          className={["syllable-cell", `priority-${priority.level.toLowerCase()}`, status === "hard" ? "is-hard" : "", status === "mastered" ? "is-mastered" : "", !syllable.basic ? "non-basic" : ""].join(" ")}
                          type="button"
                          onClick={(event) => { event.stopPropagation(); onSelect(syllable); }}
                          onMouseEnter={() => setHoverCell({ initial, final })}
                          onMouseLeave={() => setHoverCell(null)}
                        >
                          {syllable.pinyin}
                        </button>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReservedPanel({ title, lang, icon }: { title: string; lang: Lang; icon: "tone" | "confusing" }) {
  const t = copy[lang];
  return (
    <section className="reserved-panel">
      <div className="reserved-icon">{icon === "tone" ? <Target size={28} /> : <AlertTriangle size={28} />}</div>
      <h2>{title}</h2>
      <p>{t.reserved}</p>
      <div className="reserved-grid">
        <button type="button">ma / mā má mǎ mà</button>
        <button type="button">b / p</button>
        <button type="button">an / ang</button>
        <button type="button">u / ü</button>
      </div>
    </section>
  );
}

function PriorityBadge({ level }: { level: "P0" | "P1" | "P2" | "P3" }) {
  const text = {
    P0: "高频优先",
    P1: "常见掌握",
    P2: "后续学习",
    P3: "可先跳过",
  }[level];
  return <span className={`mini-priority ${level.toLowerCase()}`}>{level} {text}</span>;
}

function ModuleHeader({ title, description, progress }: { title: string; description: string; progress: string }) {
  return (
    <div className="module-header">
      <div>
        <span className="panel-kicker">XinChao Chinese</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <strong>{progress}</strong>
    </div>
  );
}

function StatusActions({ lang, status, onSetStatus }: { lang: Lang; status: LearningStatus; onSetStatus: (status: LearningStatus) => void }) {
  const t = copy[lang];
  return (
    <div className="mark-actions">
      <span className={`status-pill ${normalizeStatus(status)}`}>{statusLabels[normalizeStatus(status)][lang]}</span>
      <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />{t.markMastered}</button>
      <button type="button" onClick={() => onSetStatus("difficult")}><Flag size={16} />{t.markHard}</button>
      <button type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />{t.markLearning}</button>
    </div>
  );
}

function ConfusingSoundsPage({ lang, learningStore, onSetStatus }: { lang: Lang; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void }) {
  const t = copy[lang];
  const [selected, setSelected] = useState<ConfusingSoundGroup>(confusingSoundGroups[0]);
  const selectedKey = statusKey("confusing", selected.id);
  const selectedStatus = learningStatusForKey(learningStore, selectedKey, selected.status);
  return (
    <section className="learning-page">
      <ModuleHeader title={t.confusingSounds} description="集中训练越南语母语者最容易混淆的中文发音。" progress="10 groups" />
      <div className="learning-layout">
        <div className="learning-list confusing-list">
          {confusingSoundGroups.map((group) => (
            <button key={group.id} className={selected.id === group.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(group)}>
              <span>{group.title}</span>
              <p>{group.vietnameseExplanation}</p>
              <small>{statusLabels[statusForKey(learningStore, statusKey("confusing", group.id), group.status)][lang]}</small>
              <PriorityBadge level={group.priority} />
            </button>
          ))}
        </div>
        <aside className="learning-detail">
          <span className="panel-kicker">{t.confusingSounds}</span>
          <h3>{selected.title}</h3>
          <p>{selected.chineseExplanation}</p>
          <div className="focus-list">
            <p><strong>Tiếng Việt</strong>{selected.vietnameseExplanation}</p>
            <p><strong>{t.mistake}</strong>{selected.commonMistake}</p>
            <p><strong>差异</strong>{selected.difference}</p>
          </div>
          <div className="practice-list">
            {selected.minimalPairs.map((pair) => <button key={pair} type="button">{pair}</button>)}
          </div>
          <button className="primary-action" type="button"><Target size={17} />{t.startPractice}</button>
          <StatusActions lang={lang} status={selectedStatus} onSetStatus={(status) => onSetStatus(selectedKey, status)} />
        </aside>
      </div>
    </section>
  );
}

function symbolTagLabel(tag: HskDictionaryEntry["symbolTags"][number]) {
  return {
    variant: "变体 ∣",
    separable: "离合 ∥",
    "neutral-dot": "轻声 ·",
    parenthetical: "括号",
    "sense-number": "义项号",
    hyphen: "连写 -",
  }[tag];
}

function displayDictionaryShape(entry: HskDictionaryEntry) {
  return entry.entry
    .replace(/∣/g, " / ")
    .replace(/∥/g, " + ")
    .replace(/·/g, "")
    .replace(/[（）()]/g, "");
}

function DictionaryPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void }) {
  const t = copy[lang];
  const [selected, setSelected] = useState<HskDictionaryEntry | null>(null);
  const [kind, setKind] = useState<"all" | "character" | "word">("all");
  const [page, setPage] = useState(1);
  const levels = ["全部", ...(manifest?.levels.map((item) => item.level) || ["一级", "二级", "三级", "四级", "五级", "六级", "高等"])];
  const normalizedQuery = query.trim().toLowerCase();
  const filteredEntries = useMemo(
    () =>
      entries
        .filter((entry) => kind === "all" || entry.type === kind)
        .filter((entry) => !normalizedQuery || [entry.entry, entry.cleanEntry, entry.pinyin, entry.partOfSpeech, entry.hskLevel].join(" ").toLowerCase().includes(normalizedQuery)),
    [entries, kind, normalizedQuery],
  );
  const pageCount = Math.max(1, Math.ceil(filteredEntries.length / DICTIONARY_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * DICTIONARY_PAGE_SIZE;
  const visibleEntries = filteredEntries.slice(pageStart, pageStart + DICTIONARY_PAGE_SIZE);
  const activeEntry = selected && visibleEntries.some((entry) => entry.id === selected.id) ? selected : visibleEntries[0] || null;
  const selectedKey = activeEntry ? statusKey("dictionary", activeEntry.id) : "";
  const selectedStatus = activeEntry ? learningStatusForKey(learningStore, selectedKey, activeEntry.status) : "new";

  useEffect(() => {
    setPage(1);
  }, [kind, normalizedQuery, selectedLevel]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  useEffect(() => {
    if (visibleEntries.length && (!selected || !visibleEntries.some((entry) => entry.id === selected.id))) {
      setSelected(visibleEntries[0]);
    }
  }, [selected, visibleEntries]);

  if (loading && !entries.length) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.dictionary} description="正在加载新版 HSK 字典数据。" progress="Loading" />
        <div className="reserved-panel"><p>Loading HSK dictionary...</p></div>
      </section>
    );
  }

  if (!activeEntry) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.dictionary} description="按新版 HSK 词汇标准学习单字和词语。" progress="0 entries" />
        <div className="reserved-panel"><p>没有匹配的词条。</p></div>
      </section>
    );
  }

  return (
    <section className="learning-page">
      <ModuleHeader title={t.dictionary} description="按新版 HSK 词汇标准学习单字和词语，保留等级、词性和符号标签。" progress={`${manifest?.total || entries.length} entries`} />
      <div className="category-row">
        {(["all", "character", "word"] as const).map((item) => (
          <button key={item} className={kind === item ? "active" : ""} type="button" onClick={() => setKind(item)}>
            {item === "all" ? "全部" : item === "character" ? "单字" : "词语"}
          </button>
        ))}
        {levels.map((item) => (
          <button key={item} className={selectedLevel === item ? "active" : ""} type="button" onClick={() => setSelectedLevel(item)}>
            {item}{item !== "全部" && manifest ? ` ${manifest.levels.find((levelItem) => levelItem.level === item)?.count || ""}` : ""}
          </button>
        ))}
      </div>
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>第 {safePage} / {pageCount} 页 · {filteredEntries.length ? `${pageStart + 1}-${pageStart + visibleEntries.length}` : "0"} / {filteredEntries.length}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label="第一页"><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>上一页</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>下一页</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label="最后一页"><SkipForward size={15} /></button>
            </div>
          </div>
          <div className="learning-grid dictionary-grid">
            {visibleEntries.map((entry) => (
              <button key={entry.id} className={activeEntry.id === entry.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(entry)}>
                <span>{entry.entry}</span>
                <strong>{entry.pinyin}</strong>
                <p>{entry.hskLevel} · {entry.partOfSpeech || "词条"} · {entry.type === "character" ? "单字" : "词语"}</p>
                <small>{statusLabels[statusForKey(learningStore, statusKey("dictionary", entry.id), entry.status)][lang]}</small>
                <div className="tag-row">
                  <PriorityBadge level={entry.priority} />
                  {entry.symbolTags.slice(0, 2).map((tag) => <em key={tag}>{symbolTagLabel(tag)}</em>)}
                </div>
              </button>
            ))}
          </div>
        </div>
        <aside className="learning-detail">
          <span className="panel-kicker">{activeEntry.hskLevel} · {activeEntry.type === "character" ? "单字" : "词语"}</span>
          <h3>{activeEntry.entry}</h3>
          <p><strong>{activeEntry.pinyin}</strong> · {activeEntry.partOfSpeech || "未标注词性"}</p>
          <div className="focus-list">
            <p><strong>HSK 标签</strong>{activeEntry.hskLevel} · 序号 {activeEntry.order}</p>
            <p><strong>越南语提示</strong>Đây là mục từ {activeEntry.hskLevel}; học cùng pinyin, chữ Hán và ví dụ giao tiếp.</p>
            <p><strong>符号标签</strong>{activeEntry.symbolTags.length ? activeEntry.symbolTags.map(symbolTagLabel).join("、") : "无特殊符号"}</p>
            <p><strong>标准检索词形</strong>{displayDictionaryShape(activeEntry)}</p>
          </div>
          <button className="primary-action" type="button" onClick={() => void playPinyinAudio({ audioKey: activeEntry.pinyin, fallbackText: activeEntry.cleanEntry })}><Volume2 size={17} />{t.playAudio}</button>
          <StatusActions lang={lang} status={selectedStatus} onSetStatus={(status) => onSetStatus(selectedKey, status)} />
        </aside>
      </div>
    </section>
  );
}

function buildSubstitutionSentence(template: string, word: string) {
  return template
    .replace("东西 +", word)
    .replace("+ 身份", word)
    .replace("+ 东西", word)
    .replace("+ 地点", word)
    .replace("+ 名词 / 动词", word)
    .replace("+ 动词", word)
    .replace("+ 人 / 东西", word)
    .replace("……", word);
}

function GrammarPage({ lang, learningStore, onSetStatus }: { lang: Lang; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void }) {
  const t = copy[lang];
  const [selected, setSelected] = useState<GrammarPattern>(grammarPatterns[0]);
  const selectedKey = statusKey("grammar", selected.id);
  const selectedStatus = learningStatusForKey(learningStore, selectedKey, selected.status);
  return (
    <section className="learning-page">
      <ModuleHeader title={t.grammar} description="用句型模板快速造句，不做语法长文。" progress={`${grammarPatterns.length} patterns`} />
      <div className="learning-layout">
        <div className="learning-list">
          {grammarPatterns.map((pattern) => (
            <button key={pattern.id} className={selected.id === pattern.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(pattern)}>
              <span>{pattern.title}</span>
              <strong>{pattern.template}</strong>
              <p>{pattern.vietnameseExplanation}</p>
              <small>{statusLabels[statusForKey(learningStore, statusKey("grammar", pattern.id), pattern.status)][lang]}</small>
            </button>
          ))}
        </div>
        <aside className="learning-detail">
          <span className="panel-kicker">{t.grammar}</span>
          <h3>{selected.title}</h3>
          <p><strong>{selected.template}</strong></p>
          <div className="focus-list">
            <p><strong>中文解释</strong>{selected.chineseExplanation}</p>
            <p><strong>越南语解释</strong>{selected.vietnameseExplanation}</p>
          </div>
          <div className="focus-list">
            {selected.examples.map((example) => <p key={example.zh}><strong>{example.zh}</strong>{example.pinyin}<br />{example.vi}</p>)}
          </div>
          <div className="lesson-tools">
            <div>
              <span className="panel-kicker">替换词</span>
              <div className="practice-list">
                {selected.substitutions.map((word) => <button key={word} type="button">{word}</button>)}
              </div>
            </div>
            <div>
              <span className="panel-kicker">造句练习</span>
              <div className="lesson-action-grid">
                {selected.substitutions.slice(0, 4).map((word) => <button key={`${selected.id}-${word}`} type="button">{buildSubstitutionSentence(selected.template, word)}</button>)}
              </div>
            </div>
          </div>
          <StatusActions lang={lang} status={selectedStatus} onSetStatus={(status) => onSetStatus(selectedKey, status)} />
        </aside>
      </div>
    </section>
  );
}

function LessonsPage({ lang, learningStore, onSetStatus }: { lang: Lang; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void }) {
  const t = copy[lang];
  const [selected, setSelected] = useState<LessonItem>(lessons[0]);
  const selectedKey = statusKey("lesson", selected.id);
  const selectedStatus = learningStatusForKey(learningStore, selectedKey, selected.status);
  return (
    <section className="learning-page">
      <ModuleHeader title={t.lessons} description="用短对话整合拼音、汉字、词汇和句型。" progress={`${lessons.length} lessons`} />
      <div className="learning-layout">
        <div className="learning-list">
          {lessons.map((lesson) => (
            <button key={lesson.id} className={selected.id === lesson.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(lesson)}>
              <span>{lesson.title}</span>
              <strong>{lesson.topic}</strong>
              <p>{lesson.scene}</p>
              <small>{statusLabels[statusForKey(learningStore, statusKey("lesson", lesson.id), lesson.status)][lang]}</small>
            </button>
          ))}
        </div>
        <aside className="learning-detail lesson-reader">
          <span className="panel-kicker">{selected.topic}</span>
          <h3>{selected.title}</h3>
          <p>{selected.scene}</p>
          <div className="dialogue-list">
            {selected.dialogue.map((line, index) => (
              <div key={`${line.speaker}-${index}`} className="dialogue-line">
                <strong>{line.speaker}</strong>
                <p>{line.zh}</p>
                <span>{line.pinyin}</span>
                <small>{line.vi}</small>
              </div>
            ))}
          </div>
          <div className="lesson-tools">
            <div>
              <span className="panel-kicker">生词</span>
              <div className="practice-list">
                {selected.vocabulary.map((word) => <button key={word} type="button">{word}</button>)}
              </div>
            </div>
            <div>
              <span className="panel-kicker">语法点</span>
              <div className="practice-list">
                {selected.grammarPoints.map((point) => <button key={point} type="button">{point}</button>)}
              </div>
            </div>
            <div>
              <span className="panel-kicker">跟读练习</span>
              <div className="lesson-action-grid">
                <button type="button">逐句跟读</button>
                <button type="button">隐藏拼音</button>
                <button type="button">只看越南语</button>
              </div>
            </div>
            <div>
              <span className="panel-kicker">替换练习 / 小测试</span>
              <div className="lesson-action-grid">
                <button type="button">{selected.vocabulary[0] || "词语"} 替换</button>
                <button type="button">重组句子</button>
                <button type="button">场景问答</button>
              </div>
            </div>
          </div>
          <StatusActions lang={lang} status={selectedStatus} onSetStatus={(status) => onSetStatus(selectedKey, status)} />
        </aside>
      </div>
    </section>
  );
}

function buildProgressRecommendation({
  pinyinMastered,
  difficult,
  dictionaryMastered,
  grammarMastered,
  lessonMastered,
}: {
  pinyinMastered: number;
  difficult: number;
  dictionaryMastered: number;
  grammarMastered: number;
  lessonMastered: number;
}): ProgressRecommendation {
  if (pinyinMastered < 10) {
    return {
      module: "pinyin",
      title: "先稳定拼音基础",
      description: "先把声母、韵母和声调的听读感觉打牢。越南语母语者尤其要注意送气、卷舌和前后鼻音。",
    };
  }
  if (difficult >= 5) {
    return {
      module: "confusingSounds",
      title: "集中处理易混音",
      description: "你的易错内容比较多，先练 b/p、d/t、g/k、卷舌音和鼻音对比，比继续堆新词更有效。",
    };
  }
  if (dictionaryMastered < 20) {
    return {
      module: "dictionary",
      title: "进入 HSK 高频字词",
      description: "拼音有基础后，开始把发音连到真实汉字和词语。优先学一级词条和常用社交词。",
    };
  }
  if (grammarMastered < 5) {
    return {
      module: "grammar",
      title: "用基础句型开始造句",
      description: "把已学词汇放进「我是」「我会」「我想要」这些模板里，尽快从认识词过渡到能表达。",
    };
  }
  if (lessonMastered < 3) {
    return {
      module: "lessons",
      title: "用短对话串起来",
      description: "现在适合进入打招呼、自我介绍、问名字和点餐，把拼音、词汇和句型放进真实聊天里。",
    };
  }
  return {
    module: "syllables",
    title: "回到拼音组合做复盘",
    description: "你已经走完入门路径的一轮，可以回到音节表查漏补缺，并把易错音重新标出来。",
  };
}

function ProgressPage({ lang, dictionaryEntries, dictionaryManifest, learningStore, onNavigate }: { lang: Lang; dictionaryEntries: HskDictionaryEntry[]; dictionaryManifest: DictionaryManifest | null; learningStore: LearningStore; onNavigate: (module: Module) => void }) {
  const t = copy[lang];
  const pinyinStatuses = [
    ...initials.map((item) => learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status))),
    ...finals.map((item) => learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status))),
    ...data.table.map((item) => learningStatusForKey(learningStore, statusKey("syllable", item.pinyin), toLearningStatus(syllableStatus(item)))),
  ];
  const dictionaryStatuses = dictionaryEntries.map((item) => learningStatusForKey(learningStore, statusKey("dictionary", item.id), item.status));
  const grammarStatuses = grammarPatterns.map((item) => learningStatusForKey(learningStore, statusKey("grammar", item.id), item.status));
  const lessonStatuses = lessons.map((item) => learningStatusForKey(learningStore, statusKey("lesson", item.id), item.status));
  const allStatuses: LearningStatus[] = [
    ...pinyinStatuses,
    ...confusingSoundGroups.map((item) => learningStatusForKey(learningStore, statusKey("confusing", item.id), item.status)),
    ...dictionaryStatuses,
    ...grammarStatuses,
    ...lessonStatuses,
  ];
  const queueItems: ProgressQueueItem[] = [
    ...initials.map((item) => ({
      key: statusKey("pinyin", item.id),
      module: "pinyin" as Module,
      title: item.label,
      detail: `${item.sample} ${item.samplePinyin}`,
      status: learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status)),
    })),
    ...finals.map((item) => ({
      key: statusKey("pinyin", item.id),
      module: "pinyin" as Module,
      title: item.label,
      detail: `${item.sample} ${item.samplePinyin}`,
      status: learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status)),
    })),
    ...confusingSoundGroups.map((item) => ({
      key: statusKey("confusing", item.id),
      module: "confusingSounds" as Module,
      title: item.title,
      detail: item.vietnameseExplanation,
      status: learningStatusForKey(learningStore, statusKey("confusing", item.id), item.status),
    })),
    ...dictionaryEntries.slice(0, 80).map((item) => ({
      key: statusKey("dictionary", item.id),
      module: "dictionary" as Module,
      title: item.cleanEntry,
      detail: `${item.pinyin} · ${item.hskLevel}`,
      status: learningStatusForKey(learningStore, statusKey("dictionary", item.id), item.status),
    })),
    ...grammarPatterns.map((item) => ({
      key: statusKey("grammar", item.id),
      module: "grammar" as Module,
      title: item.title,
      detail: item.vietnameseExplanation,
      status: learningStatusForKey(learningStore, statusKey("grammar", item.id), item.status),
    })),
    ...lessons.map((item) => ({
      key: statusKey("lesson", item.id),
      module: "lessons" as Module,
      title: item.title,
      detail: item.scene,
      status: learningStatusForKey(learningStore, statusKey("lesson", item.id), item.status),
    })),
  ];
  const mastered = allStatuses.filter((status) => status === "mastered").length;
  const difficult = allStatuses.filter((status) => status === "difficult").length;
  const localActivity = Object.values(learningStore).filter((status) => status === "learning" || status === "mastered" || status === "difficult").length;
  const reviewQueue = queueItems.filter((item) => item.status === "difficult").slice(0, 6);
  const recentQueue = queueItems.filter((item) => item.status === "learning").slice(0, 6);
  const recommendation = buildProgressRecommendation({
    pinyinMastered: pinyinStatuses.filter((status) => status === "mastered").length,
    difficult,
    dictionaryMastered: dictionaryStatuses.filter((status) => status === "mastered").length,
    grammarMastered: grammarStatuses.filter((status) => status === "mastered").length,
    lessonMastered: lessonStatuses.filter((status) => status === "mastered").length,
  });
  return (
    <section className="learning-page">
      <ModuleHeader title={t.progressPage} description="根据本机学习状态，给出下一步入门路线。" progress={t.nextStep} />
      <div className="progress-dashboard">
        <div><span>{t.today}</span><strong>{localActivity}</strong></div>
        <div><span>{t.mastered}</span><strong>{mastered}</strong></div>
        <div><span>{t.hard}</span><strong>{difficult}</strong></div>
        <div><span>{t.localRecords}</span><strong>{Object.keys(learningStore).length}</strong></div>
        <div><span>{t.dictionary}</span><strong>{dictionaryManifest?.total || dictionaryEntries.length}</strong></div>
        <div><span>HSK</span><strong>1-9</strong></div>
        <div><span>{t.grammar}</span><strong>{grammarPatterns.length}</strong></div>
        <div><span>{t.lessons}</span><strong>{lessons.length}</strong></div>
      </div>
      <div className="recommend-card">
        <span className="panel-kicker">{t.nextStep}</span>
        <h3>{recommendation.title}</h3>
        <p>{recommendation.description}</p>
        <button className="primary-action" type="button" onClick={() => onNavigate(recommendation.module)}><Target size={17} />{t.startPractice}</button>
      </div>
      <div className="progress-queues">
        <div className="progress-queue-card">
          <span className="panel-kicker">易错复习</span>
          <h3>优先复盘这些内容</h3>
          <div className="progress-queue-list">
            {(reviewQueue.length ? reviewQueue : queueItems.filter((item) => item.status === "difficult" || item.status === "learning").slice(0, 4)).map((item) => (
              <button key={item.key} type="button" onClick={() => onNavigate(item.module)}>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
                <small>{statusLabels[item.status === "difficult" ? "hard" : item.status][lang]}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="progress-queue-card">
          <span className="panel-kicker">最近学习</span>
          <h3>继续完成当前路径</h3>
          <div className="progress-queue-list">
            {(recentQueue.length ? recentQueue : queueItems.filter((item) => item.status === "new").slice(0, 4)).map((item) => (
              <button key={item.key} type="button" onClick={() => onNavigate(item.module)}>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
                <small>{statusLabels[item.status === "difficult" ? "hard" : item.status][lang]}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PinyinPage() {
  const [module, setModule] = useState<Module>("syllables");
  const [lang, setLang] = useState<Lang>("vi");
  const [selectedSound, setSelectedSound] = useState<SoundItem>(initials[1]);
  const [selectedSyllable, setSelectedSyllable] = useState<Syllable | null>(findSyllable("p", "a") || null);
  const [hoverCell, setHoverCell] = useState<{ initial: string; final: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [learningStore, setLearningStore] = useState<LearningStore>(() => readLearningStore());
  const [dictionaryManifest, setDictionaryManifest] = useState<DictionaryManifest | null>(null);
  const [dictionaryByLevel, setDictionaryByLevel] = useState<Record<string, HskDictionaryEntry[]>>({});
  const [dictionaryLevel, setDictionaryLevel] = useState("一级");
  const [dictionaryLoading, setDictionaryLoading] = useState(false);

  const initialGroups = useMemo(() => groupItems(initials.filter((item) => matchesSound(item, query, lang))), [query, lang]);
  const finalGroups = useMemo(() => groupItems(finals.filter((item) => matchesSound(item, query, lang))), [query, lang]);
  const t = copy[lang];
  const isPinyinWorkbench = module === "pinyin" || module === "syllables";
  const dictionaryEntries = useMemo(() => {
    if (dictionaryLevel === "全部") {
      return Object.values(dictionaryByLevel).flat();
    }
    return dictionaryByLevel[dictionaryLevel] || [];
  }, [dictionaryByLevel, dictionaryLevel]);
  const selectedPinyinKey = selectedSyllable ? statusKey("syllable", selectedSyllable.pinyin) : statusKey("pinyin", selectedSound.id);
  const selectedStatus = statusForKey(learningStore, selectedPinyinKey, selectedSyllable ? syllableStatus(selectedSyllable) : metaFor(selectedSound).status);

  function setLearningStatus(key: string, status: LearningStatus | Status) {
    const nextStatus = typeof status === "string" && status === "hard" ? "difficult" : (status as LearningStatus);
    setLearningStore((current) => {
      const next = { ...current, [key]: nextStatus };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(learningStorageKey, JSON.stringify(next));
      }
      return next;
    });
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedSyllable(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (module !== "dictionary" && module !== "progress") return;
    if (dictionaryManifest) return;
    fetch("/data/hsk-dictionary/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load HSK manifest: ${response.status}`);
        return response.json() as Promise<DictionaryManifest>;
      })
      .then((manifest) => setDictionaryManifest(manifest))
      .catch((error) => console.error(error));
  }, [dictionaryManifest, module]);

  useEffect(() => {
    if (module !== "dictionary" || !dictionaryManifest || dictionaryLoading) return;
    const levelsToLoad = dictionaryLevel === "全部" ? dictionaryManifest.levels.map((item) => item.level) : [dictionaryLevel];
    const missingLevels = levelsToLoad.filter((level) => !dictionaryByLevel[level]);
    if (!missingLevels.length) return;
    setDictionaryLoading(true);
    Promise.all(
      missingLevels.map((level) => {
        const file = dictionaryManifest.levels.find((item) => item.level === level)?.file;
        if (!file) return Promise.resolve([level, [] as HskDictionaryEntry[]] as const);
        return fetch(`/data/hsk-dictionary/${encodeURIComponent(file)}`)
          .then((response) => {
            if (!response.ok) throw new Error(`Failed to load HSK ${level}: ${response.status}`);
            return response.json() as Promise<HskDictionaryEntry[]>;
          })
          .then((entries) => [level, entries] as const);
      }),
    )
      .then((loaded) => {
        setDictionaryByLevel((current) => {
          const next = { ...current };
          loaded.forEach(([level, entries]) => {
            next[level] = entries;
          });
          return next;
        });
      })
      .catch((error) => console.error(error))
      .finally(() => setDictionaryLoading(false));
  }, [dictionaryByLevel, dictionaryLevel, dictionaryLoading, dictionaryManifest, module]);

  function selectSound(item: SoundItem) {
    setSelectedSound(item);
    setSelectedSyllable(null);
    void playPinyinAudio({ audioKey: item.id, fallbackAudioKey: item.samplePinyin, fallbackText: item.speakText, kind: soundKind(item) });
  }

  function selectSyllable(syllable: Syllable) {
    setSelectedSyllable(syllable);
    const matching = [...initials, ...finals].find((item) => item.id === syllable.initial || item.id === syllable.final);
    if (matching) setSelectedSound(matching);
  }

  function playCurrent() {
    if (selectedSyllable) {
      const tone = syllableExample(selectedSyllable, selectedSound);
      void playPinyinAudio({ audioKey: tone.num, fallbackText: tone.full || tone.char, allowFinalFallback: false });
      return;
    }
    void playPinyinAudio({ audioKey: selectedSound.id, fallbackAudioKey: selectedSound.samplePinyin, fallbackText: selectedSound.speakText, kind: soundKind(selectedSound) });
  }

  function playTone(tone: ToneInfo) {
    void playPinyinAudio({ audioKey: tone.num, fallbackText: tone.full || tone.char, allowFinalFallback: false });
  }

  return (
    <main className="app-shell compact-shell">
      <header className="topbar compact-topbar">
        <div className="title-block compact-title">
          <h1>{t.productName}</h1>
          <p>{t.subtitle}</p>
        </div>
        <div className="header-actions">
          <div className="view-switch module-switch" aria-label="Main navigation">
            {modules.map((item) => (
              <button key={item.id} className={module === item.id ? "active" : ""} type="button" onClick={() => setModule(item.id)}>
                {item.id === "pinyin" && <BookOpen size={15} />}
                {item.id === "syllables" && <ChevronRight size={15} />}
                {item.id === "confusingSounds" && <AlertTriangle size={15} />}
                {item.id !== "pinyin" && item.id !== "syllables" && item.id !== "confusingSounds" && <Target size={15} />}
                {t[item.labelKey]}
              </button>
            ))}
          </div>
          <LanguageSwitcher lang={lang} setLang={setLang} />
        </div>
      </header>

      <section className="toolbar-strip">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={module === "dictionary" ? t.dictionarySearch : t.search} />
        </label>
        {module === "syllables" ? <PinyinFilterTabs filter={filter} setFilter={setFilter} lang={lang} /> : <div className="path-strip"><span>{t.sounds}</span><span>{t.syllables}</span><span>{t.confusingSounds}</span><span>{t.dictionary}</span><span>{t.grammar}</span><span>{t.lessons}</span></div>}
        <ProgressSummary lang={lang} learningStore={learningStore} />
      </section>

      {isPinyinWorkbench ? (
        <section className="workbench-layout">
        <section className="center-panel">
          {module === "pinyin" && (
            <section className="sound-sections compact-sounds">
              <div className="section-heading"><h2>{t.initials}</h2><p>{t.initialsDesc}</p></div>
              {Object.entries(initialGroups).map(([group, items]) => <PinyinGroup key={group} group={group} items={items} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />)}
              <div className="section-heading"><h2>{t.finals}</h2><p>{t.finalsDesc}</p></div>
              {Object.entries(finalGroups).map(([group, items]) => <PinyinGroup key={group} group={group} items={items} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />)}
            </section>
          )}
          {module === "syllables" && <SyllableTable lang={lang} query={query} filter={filter} learningStore={learningStore} selectedSyllable={selectedSyllable} hoverCell={hoverCell} setHoverCell={setHoverCell} onSelect={selectSyllable} />}
        </section>

        <PinyinDetailPanel item={selectedSound} syllable={selectedSyllable} lang={lang} status={selectedStatus} onPlay={playCurrent} onPlayTone={playTone} onSetStatus={(status) => setLearningStatus(selectedPinyinKey, status)} />
        </section>
      ) : (
        <>
          {module === "confusingSounds" && <ConfusingSoundsPage lang={lang} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "dictionary" && <DictionaryPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "grammar" && <GrammarPage lang={lang} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "lessons" && <LessonsPage lang={lang} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "progress" && <ProgressPage lang={lang} dictionaryEntries={dictionaryEntries} dictionaryManifest={dictionaryManifest} learningStore={learningStore} onNavigate={setModule} />}
        </>
      )}
    </main>
  );
}

export function App() {
  return <PinyinPage />;
}
