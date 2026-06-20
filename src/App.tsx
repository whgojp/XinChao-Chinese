import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Globe2,
  PenLine,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Target,
  Volume2,
} from "lucide-react";
import HanziWriter, { StrokeData } from "hanzi-writer";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ExpressionModule } from "./components/expression/ExpressionModule";
import { ConfusingSoundPage } from "./components/pronunciation/ConfusingSoundPage";
import { availableSyllableAudio } from "./data/audioAvailability";
import { confusingSoundGroups } from "./data/confusingSounds";
import { grammarNotes } from "./data/grammarNotes";
import pinyinData from "./data/pinyin-syllables.json";
import { finals, initials, SoundItem } from "./data/pinyin";
import { scenarioLessons } from "./data/scenarioLessons";
import { sentencePatterns } from "./data/sentencePatterns";
import { HskDictionaryEntry, LearningRecord, LearningStatus } from "./types/learning";
import { MinimalPair } from "./types/pronunciation";
import { createLearningRecord, isReviewDue, scheduleLearningRecord } from "./utils/reviewScheduler";
import { playPinyinAudio } from "./utils/speech";

type View = "sounds" | "syllables" | "tones" | "confusing";
type Module =
  | "pinyin"
  | "syllables"
  | "confusingSounds"
  | "characters"
  | "characterWords"
  | "dictionary"
  | "grammar"
  | "grammarPoints"
  | "lessons"
  | "mistakes"
  | "progress";
type Lang = "zh" | "en" | "vi";
type Status = "new" | "learning" | "hard" | "mastered";
type Filter = "all" | "high" | "hard" | "mastered" | "rare";
type LearningStore = Record<string, LearningRecord>;
type DictionaryManifest = { total: number; levels: Array<{ level: string; file: string; count: number }> };
type ProgressRecommendation = {
  module: Module;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
};
type ProgressQueueItem = {
  key: string;
  module: Module;
  title: string;
  detail: string;
  status: LearningStatus;
  updatedAt?: string;
  nextReviewAt?: string;
  reviewCount: number;
  mistakeCount: number;
};
type StrokeQuizState = "idle" | "active" | "complete";
const DICTIONARY_PAGE_SIZE = 120;
const CHARACTER_PAGE_SIZE = 120;
const RELATED_WORD_PAGE_SIZE = 24;
const hskCharacterCounts: Record<string, number> = {
  一级: 205,
  二级: 195,
  三级: 171,
  四级: 178,
  五级: 181,
  六级: 200,
  高等: 501,
};
const hskWordCounts: Record<string, number> = {
  一级: 295,
  二级: 576,
  三级: 802,
  四级: 822,
  五级: 890,
  六级: 940,
  高等: 5135,
};
const hskTotalCounts: Record<string, number> = {
  一级: 500,
  二级: 771,
  三级: 973,
  四级: 1000,
  五级: 1071,
  六级: 1140,
  高等: 5636,
};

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
const moduleStorageKey = "xinchao:current-module:v1";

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
    subtitle: "中文发音、识字、表达与复习的一体化入门工具",
    productName: "XinChao Chinese",
    pronunciation: "发音",
    expression: "表达",
    review: "复习",
    sounds: "基础发音",
    syllables: "拼音组合",
    confusingSounds: "易混音",
    characters: "汉字",
    strokes: "汉字笔顺",
    characterWords: "字词关系",
    vocabulary: "词语",
    dictionary: "HSK 字典",
    dictionarySearch: "搜索 爱、爸爸、bàba、一级、动",
    grammar: "句型模板",
    grammarPoints: "语法点",
    lessons: "场景课文",
    progressPage: "学习进度",
    tones: "声调练习",
    confusing: "易混音",
    search: "搜索 p、pa、pà、怕、zh、ang",
    selected: "当前选中",
    currentSound: "当前音",
    meaning: "中文释义",
    vietnameseCue: "学习提示",
    englishCue: "英语提示",
    mistake: "常见错误",
    compare: "发音对比",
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
    reviewQueue: "易错复习",
    reviewQueueTitle: "优先复盘这些内容",
    recentLearning: "最近学习",
    recentLearningTitle: "继续完成当前路径",
    startPractice: "开始练习",
    markLearning: "恢复学习中",
    moduleGoal: "学习目标",
    reserved: "功能入口已预留，下一版可接入练习逻辑。",
    charactersDesc: "从 HSK 单字开始，按等级连接读音、词性、例词和笔画练习。",
    strokesDesc: "笔顺练习已放入学汉字详情页。",
    characterWordsDesc: "从一个汉字出发，查看它能组成哪些 HSK 词语。",
    mistakesDesc: "易错本入口已预留，后续汇总发音、汉字、词汇和句型错题。",
    confusingDesc: "集中训练初学者最容易混淆的中文发音。",
    dictionaryLoadingDesc: "正在加载新版 HSK 字典数据。",
    dictionaryEmptyDesc: "按新版 HSK 词汇标准学习单字和词语。",
    dictionaryDesc: "按新版 HSK 标准学习词语，保留等级、词性、拆字和笔画。",
    grammarDesc: "用句型模板快速造句，替换词语生成自己的句子。",
    grammarPointsDesc: "把常见语法拆成小规则、例句和易错提醒。",
    lessonsDesc: "在真实场景短对话里使用句型、语法和词汇。",
    progressDesc: "根据本机学习状态，给出下一步入门路线。",
  },
  en: {
    langName: "English",
    title: "Chinese Pinyin Syllable Table",
    subtitle: "An entry-level workspace for Mandarin pronunciation, characters, expression, and review.",
    productName: "XinChao Chinese",
    pronunciation: "Pronunciation",
    expression: "Expression",
    review: "Review",
    sounds: "Basic sounds",
    syllables: "Syllables",
    confusingSounds: "Confusing sounds",
    characters: "Characters",
    strokes: "Stroke order",
    characterWords: "Character links",
    vocabulary: "Words",
    dictionary: "HSK Dictionary",
    dictionarySearch: "Search 爱, 爸爸, bàba, 一级, verb",
    grammar: "Sentence Patterns",
    grammarPoints: "Grammar points",
    lessons: "Scenario Lessons",
    progressPage: "Progress",
    tones: "Tone drills",
    confusing: "Confusing pairs",
    search: "Search p, pa, pà, 怕, zh, ang",
    selected: "Selected",
    currentSound: "Current sound",
    meaning: "Meaning",
    vietnameseCue: "Learning cue",
    englishCue: "English cue",
    mistake: "Common mistake",
    compare: "Sound comparison",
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
    reviewQueue: "Difficult review",
    reviewQueueTitle: "Review these first",
    recentLearning: "Recent learning",
    recentLearningTitle: "Continue your current path",
    startPractice: "Start practice",
    markLearning: "Back to learning",
    moduleGoal: "Goal",
    reserved: "Entry reserved. Drill logic can be connected later.",
    charactersDesc: "Start with HSK characters, then connect pronunciation, part of speech, words, and stroke practice.",
    strokesDesc: "Stroke-order practice now lives inside character detail.",
    characterWordsDesc: "Start from one character and see the HSK words it forms.",
    mistakesDesc: "Mistake book is reserved for pronunciation, character, vocabulary, and pattern review.",
    confusingDesc: "Practice the Mandarin sounds beginners most often confuse.",
    dictionaryLoadingDesc: "Loading the new HSK dictionary data.",
    dictionaryEmptyDesc: "Learn characters and words with the new HSK vocabulary standard.",
    dictionaryDesc: "Learn HSK words with levels, parts of speech, and notation tags.",
    grammarDesc: "Use sentence patterns to build your own sentences with substitutions.",
    grammarPointsDesc: "Break common grammar into small rules, examples, and mistake notes.",
    lessonsDesc: "Use short scenario dialogues to connect patterns, grammar, and words.",
    progressDesc: "Use local learning status to recommend the next entry-level step.",
  },
  vi: {
    langName: "Tiếng Việt",
    title: "Bảng âm tiết Pinyin tiếng Trung",
    subtitle: "Công cụ luyện phát âm tiếng Trung cho người Việt.",
    productName: "XinChao Chinese",
    pronunciation: "Phát âm",
    expression: "Diễn đạt",
    review: "Ôn tập",
    sounds: "Âm cơ bản",
    syllables: "Âm tiết",
    confusingSounds: "Âm dễ nhầm",
    characters: "Chữ Hán",
    strokes: "Thứ tự nét",
    characterWords: "Ghép từ",
    vocabulary: "Từ vựng",
    dictionary: "Từ điển HSK",
    dictionarySearch: "Tìm 爱, 爸爸, bàba, 一级, động từ",
    grammar: "Mẫu câu",
    grammarPoints: "Ngữ pháp",
    lessons: "Bài theo ngữ cảnh",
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
    reviewQueue: "Ôn âm dễ sai",
    reviewQueueTitle: "Ôn các mục này trước",
    recentLearning: "Đang học gần đây",
    recentLearningTitle: "Tiếp tục lộ trình hiện tại",
    startPractice: "Bắt đầu luyện",
    markLearning: "Học lại",
    moduleGoal: "Mục tiêu",
    reserved: "Đã chừa chỗ. Có thể nối logic luyện tập ở bản sau.",
    charactersDesc: "Bắt đầu với chữ Hán thường gặp, rồi nối âm đọc, nghĩa và từ ví dụ.",
    strokesDesc: "Mục luyện thứ tự nét đã được chừa chỗ cho chế độ viết từng bước.",
    characterWordsDesc: "Mở rộng từ một chữ sang các từ thường dùng.",
    mistakesDesc: "Sổ lỗi sai đã được chừa chỗ cho phát âm, chữ Hán, từ vựng và mẫu câu.",
    confusingDesc: "Luyện các âm tiếng Trung mà người Việt dễ nhầm nhất.",
    dictionaryLoadingDesc: "Đang tải dữ liệu từ điển HSK mới.",
    dictionaryEmptyDesc: "Học chữ Hán và từ vựng theo chuẩn HSK mới.",
    dictionaryDesc: "Học chữ Hán và từ vựng theo chuẩn HSK mới, kèm cấp độ, từ loại và ký hiệu đặc biệt.",
    grammarDesc: "Dùng mẫu câu và từ thay thế để tự đặt câu.",
    grammarPointsDesc: "Tách ngữ pháp thường gặp thành quy tắc nhỏ, ví dụ và lỗi dễ sai.",
    lessonsDesc: "Dùng hội thoại theo ngữ cảnh để nối mẫu câu, ngữ pháp và từ vựng.",
    progressDesc: "Dựa trên trạng thái học trên máy để gợi ý bước nhập môn tiếp theo.",
  },
} satisfies Record<Lang, Record<string, string>>;

const moduleGroups: Array<{ labelKey: keyof typeof copy.zh; modules: Array<{ id: Module; labelKey: keyof typeof copy.zh }> }> = [
  {
    labelKey: "pronunciation",
    modules: [
      { id: "pinyin", labelKey: "sounds" },
      { id: "syllables", labelKey: "syllables" },
      { id: "confusingSounds", labelKey: "confusingSounds" },
    ],
  },
  {
    labelKey: "characters",
    modules: [
      { id: "characters", labelKey: "characters" },
      { id: "dictionary", labelKey: "vocabulary" },
      { id: "characterWords", labelKey: "characterWords" },
    ],
  },
  {
    labelKey: "expression",
    modules: [
      { id: "grammar", labelKey: "grammar" },
      { id: "grammarPoints", labelKey: "grammarPoints" },
      { id: "lessons", labelKey: "lessons" },
    ],
  },
  {
    labelKey: "review",
    modules: [
      { id: "mistakes", labelKey: "reviewQueue" },
      { id: "progress", labelKey: "progressPage" },
    ],
  },
];

const moduleIds = moduleGroups.flatMap((group) => group.modules.map((item) => item.id));
const initialRows = [
  ["b", "p", "m", "f", "d", "t", "n", "l"],
  ["g", "k", "h", "j", "q", "x", "zh", "ch"],
  ["sh", "r", "z", "c", "s", "y", "w"],
];
const finalRows = [
  ["a", "o", "e", "i", "u", "ü", "ai", "ei"],
  ["ui", "ao", "ou", "iu", "ie", "üe", "er", "an"],
  ["en", "in", "un", "ün", "ang", "eng", "ing", "ong"],
];

function isModule(value: string | null): value is Module {
  return !!value && moduleIds.includes(value as Module);
}

function readCurrentModule(): Module {
  if (typeof window === "undefined") return "syllables";
  const savedModule = window.localStorage.getItem(moduleStorageKey);
  return isModule(savedModule) ? savedModule : "syllables";
}

function moduleIcon(module: Module, size = 15) {
  if (module === "pinyin" || module === "characters" || module === "lessons") return <BookOpen size={size} />;
  if (module === "syllables" || module === "characterWords") return <ChevronRight size={size} />;
  if (module === "confusingSounds" || module === "mistakes") return <AlertTriangle size={size} />;
  if (module === "dictionary" || module === "grammar" || module === "grammarPoints") return <Target size={size} />;
  return <CheckCircle2 size={size} />;
}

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
  p: { status: "hard", commonMistake: "容易读成不送气的 b。", practiceWords: ["怕 pà", "跑 pǎo", "朋友 péngyou"], confusedWith: "b", vietnameseCompare: "p 要有清楚气流，不能读成不送气的 b。" },
  d: { status: "learning", commonMistake: "容易和 t 混淆，d 不送气。", practiceWords: ["的 de", "大 dà", "对 duì"], confusedWith: "t", vietnameseCompare: "d / t：中文 t 需要送气，d 更短。" },
  t: { status: "hard", commonMistake: "容易少送气，听起来像 d。", practiceWords: ["她 tā", "天 tiān", "听 tīng"], confusedWith: "d", vietnameseCompare: "t 需要明显气流，先用纸片测试。" },
  g: { status: "learning", commonMistake: "容易和 k 混淆，g 不送气。", practiceWords: ["哥 gē", "高 gāo", "中国 Zhōngguó"], confusedWith: "k", vietnameseCompare: "g / k：k 送气，g 不送气。" },
  k: { status: "hard", commonMistake: "容易读成不送气的 g。", practiceWords: ["看 kàn", "可以 kěyǐ", "快 kuài"], confusedWith: "g", vietnameseCompare: "k 要有明显气流，和不送气的 g 拉开距离。" },
  zh: { status: "hard", commonMistake: "舌头没有卷起，容易读成 z 或 j。", practiceWords: ["中 zhōng", "知道 zhīdào", "中国 Zhōngguó"], confusedWith: "z / j", vietnameseCompare: "zh/ch/sh/r 是卷舌音：舌尖卷起，发音位置更靠后。" },
  ch: { status: "hard", commonMistake: "卷舌不足，且送气不够。", practiceWords: ["吃 chī", "茶 chá", "超 chāo"], confusedWith: "zh / q", vietnameseCompare: "ch = 卷舌 + 送气，不是普通 ch。" },
  sh: { status: "hard", commonMistake: "容易读成 s 或 x。", practiceWords: ["是 shì", "说 shuō", "什么 shénme"], confusedWith: "s / x", vietnameseCompare: "sh 要卷舌，声音比 s 更靠后。" },
  r: { status: "hard", commonMistake: "容易读成英语 r。", practiceWords: ["人 rén", "热 rè", "如果 rúguǒ"], confusedWith: "zh", vietnameseCompare: "r 是柔和卷舌音，不要卷成英语 r。" },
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
  ü: { status: "hard", commonMistake: "嘴唇不够圆，容易读成 u 或 i。", practiceWords: ["女 nǚ", "去 qù", "绿 lǜ"], confusedWith: "u", vietnameseCompare: "ü：嘴唇像 u 一样圆，舌位接近 i。" },
};

const defaultMeta: SoundMeta = {
  status: "new" as Status,
  commonMistake: "先听标准音，再模仿口型和气流。",
  practiceWords: ["听一遍", "跟读三遍", "放进一句话"],
  vietnameseCompare: "注意普通话的声调、送气、舌位和前后鼻音。",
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
];

function readLearningStore(): LearningStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(learningStorageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LearningStatus | LearningRecord>;
    return Object.fromEntries(
      Object.entries(parsed).map(([key, value]) => [
        key,
        typeof value === "string" ? createLearningRecord(value) : { ...createLearningRecord(value.status), ...value },
      ]),
    );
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
  return normalizeStatus(store[key]?.status || fallback);
}

function learningStatusForKey(store: LearningStore, key: string, fallback: LearningStatus = "new"): LearningStatus {
  return store[key]?.status || fallback;
}

function learningRecordForKey(store: LearningStore, key: string, fallback: LearningStatus = "new"): LearningRecord {
  return store[key] || createLearningRecord(fallback);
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

function normalizeSearchText(text: string) {
  return stripTone(text).replace(/[·\-∣∥（）(),.，。;；:：/\\\s]+/g, "");
}

function matchesSearch(haystackParts: Array<string | number | undefined | null>, query: string) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;
  const rawHaystack = haystackParts.filter(Boolean).join(" ").toLowerCase();
  return rawHaystack.includes(query.trim().toLowerCase()) || normalizeSearchText(rawHaystack).includes(normalizedQuery);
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
  return matchesSearch([item.label, item.sample, item.samplePinyin, meaningFor(item, lang), item.meaning, item.group], query);
}

function matchesSyllable(item: Syllable, query: string) {
  return matchesSearch([item.pinyin, item.initial, item.final, item.bopomofo, ...item.syllables.flatMap((tone) => [tone.full, tone.num, tone.char])], query);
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
  const records = Object.values(learningStore);
  const dueToday = records.filter((record) => isReviewDue(record)).length;
  const mastered = records.filter((record) => record.status === "mastered").length;
  const difficult = records.filter((record) => record.status === "difficult").length;
  return (
    <section className="progress-summary" aria-label={t.progress}>
      <div>
        <span>{t.today}</span>
        <strong>{dueToday}</strong>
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

function SoundAlphabetPanel({ title, subtitle, rows, items, selectedSound, lang, learningStore, onSelect }: { title: string; subtitle: string; rows: string[][]; items: SoundItem[]; selectedSound: SoundItem; lang: Lang; learningStore: LearningStore; onSelect: (item: SoundItem) => void }) {
  const itemById = new Map(items.map((item) => [item.id, item]));
  return (
    <section className="alphabet-panel">
      <div className="section-heading alphabet-heading">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="alphabet-board">
        {rows.map((row, index) => (
          <div className="alphabet-row" key={`${title}-${index}`}>
            <span className="alphabet-row-label">{lang === "en" ? `Row ${index + 1}` : `第 ${index + 1} 行`}</span>
            <div className="alphabet-cells">
              {row.map((id) => {
                const item = itemById.get(id);
                if (!item) return <span className="sound-card placeholder" key={id} />;
                return (
                  <PinyinCard
                    key={item.id}
                    item={item}
                    selected={selectedSound.id === item.id}
                    lang={lang}
                    status={statusForKey(learningStore, statusKey("pinyin", item.id), metaFor(item).status)}
                    onSelect={onSelect}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PinyinDetailPanel({ item, syllable, lang, status, onPlay, onPlayTone, onSetStatus }: { item: SoundItem; syllable: Syllable | null; lang: Lang; status: Status; onPlay: () => void; onPlayTone: (tone: ToneInfo) => void; onSetStatus: (status: Status) => void }) {
  const t = copy[lang];
  const meta = metaFor(item);
  const exampleTone = syllable ? syllableExample(syllable, item) : null;
  const validTones = syllable?.syllables.filter((tone) => tone.valid && (hasSyllableAudio(tone.num) || tone.num.endsWith("5"))) || [];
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

function EmptyPinyinDetail({ lang }: { lang: Lang }) {
  const text = {
    zh: {
      title: "未选择",
      body: "点击左侧任意拼音组合后，这里会显示发音、声调和学习操作。",
    },
    en: {
      title: "Nothing selected",
      body: "Select any syllable on the left to review its pronunciation, tones, and actions.",
    },
    vi: {
      title: "Chưa chọn",
      body: "Chọn một âm tiết bên trái để xem phát âm, thanh điệu và thao tác học.",
    },
  }[lang];
  return (
    <aside className="right-panel empty-detail-panel">
      <section className="detail-section selected-section">
        <span className="panel-kicker">{text.title}</span>
        <div className="empty-detail-hero">
          <strong>--</strong>
          <span>{text.body}</span>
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
                    <td
                      key={`${initial}-${final}`}
                      className={[
                        syllable ? "has-syllable" : "empty-cell",
                        highlighted && syllable ? "cell-highlight" : "",
                        selectedSyllable && syllable && selectedSyllable.pinyin === syllable.pinyin ? "cell-selected" : "",
                      ].join(" ")}
                      onClick={() => syllable && onSelect(syllable)}
                    >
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

function HskLevelTabs({ manifest, selectedLevel, setSelectedLevel, countsByLevel }: { manifest: DictionaryManifest | null; selectedLevel: string; setSelectedLevel: (level: string) => void; countsByLevel?: Record<string, number> }) {
  const levels = ["全部", ...(manifest?.levels.map((item) => item.level) || ["一级", "二级", "三级", "四级", "五级", "六级", "高等"])];
  return (
    <div className="category-row level-tabs">
      {levels.map((item) => (
        <button key={item} className={selectedLevel === item ? "active" : ""} type="button" onClick={() => setSelectedLevel(item)}>
          {item}{item !== "全部" ? ` ${countsByLevel?.[item] ?? manifest?.levels.find((levelItem) => levelItem.level === item)?.count ?? ""}` : ""}
        </button>
      ))}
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

function firstHanzi(text: string) {
  return Array.from(text).find((char) => /\p{Script=Han}/u.test(char)) || "";
}

function hanziChars(text: string) {
  return Array.from(new Set(Array.from(text).filter((char) => /\p{Script=Han}/u.test(char))));
}

function containsHanziWord(entry: HskDictionaryEntry, character: string) {
  return entry.type === "word" && hanziChars(entry.cleanEntry).includes(character);
}

function HanziStrokePanel({ character, lang, compact = false }: { character: string; lang: Lang; compact?: boolean }) {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [quizState, setQuizState] = useState<StrokeQuizState>("idle");
  const [mistakes, setMistakes] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const hanzi = firstHanzi(character);
  const writerSize = compact ? 132 : 220;
  const writerPadding = compact ? 12 : 18;

  useEffect(() => {
    if (!targetRef.current || !hanzi) return;

    setQuizState("idle");
    setMistakes(0);
    setLoadError(false);
    targetRef.current.replaceChildren();

    const writer = HanziWriter.create(targetRef.current, hanzi, {
      width: writerSize,
      height: writerSize,
      padding: writerPadding,
      showOutline: true,
      showCharacter: false,
      strokeAnimationSpeed: 1.1,
      delayBetweenStrokes: 260,
      strokeColor: "#17201f",
      outlineColor: "#cbd5e1",
      highlightColor: "#3b82f6",
      drawingColor: "#e94f64",
      onLoadCharDataError: () => setLoadError(true),
    });

    writerRef.current = writer;
    void writer.showOutline({ duration: 200 });

    return () => {
      writer.cancelQuiz();
      writerRef.current = null;
      targetRef.current?.replaceChildren();
    };
  }, [hanzi, writerPadding, writerSize]);

  if (!hanzi) return null;

  const animate = () => {
    setQuizState("idle");
    setMistakes(0);
    writerRef.current?.cancelQuiz();
    void writerRef.current?.animateCharacter();
  };

  const startQuiz = () => {
    setQuizState("active");
    setMistakes(0);
    void writerRef.current?.quiz({
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onMistake: (strokeData: StrokeData) => setMistakes(strokeData.totalMistakes),
      onCorrectStroke: (strokeData: StrokeData) => setMistakes(strokeData.totalMistakes),
      onComplete: (summary: { character: string; totalMistakes: number }) => {
        setMistakes(summary.totalMistakes);
        setQuizState("complete");
      },
    });
  };

  const reset = () => {
    writerRef.current?.cancelQuiz();
    setQuizState("idle");
    setMistakes(0);
    void writerRef.current?.hideCharacter({ duration: 120 });
    void writerRef.current?.showOutline({ duration: 120 });
  };

  const stateLabel = {
    zh: quizState === "complete" ? "描红完成" : quizState === "active" ? "描红中" : "笔顺准备",
    en: quizState === "complete" ? "Quiz complete" : quizState === "active" ? "Tracing" : "Ready",
    vi: quizState === "complete" ? "Hoàn thành" : quizState === "active" ? "Đang viết" : "Sẵn sàng",
  }[lang];

  return (
    <section className={compact ? "stroke-panel compact-stroke-panel" : "stroke-panel"}>
      <div className="stroke-panel-header">
        <div>
          <span className="panel-kicker">笔画</span>
        </div>
        <span className={`stroke-state ${quizState}`}>{stateLabel}</span>
      </div>
      <div className="writer-box" ref={targetRef} aria-label={`Stroke order practice for ${hanzi}`} />
      {loadError && <p className="stroke-error">暂时无法加载这个字的笔画数据。</p>}
      <div className="stroke-actions">
        <button type="button" onClick={animate}><Play size={15} />{compact ? "动画" : "笔顺动画"}</button>
        <button type="button" onClick={startQuiz}><PenLine size={15} />{compact ? "描红" : "描红练习"}</button>
        <button type="button" onClick={reset}><RotateCcw size={15} />重置</button>
      </div>
      <p className="stroke-feedback">{compact ? `错笔 ${mistakes}` : `错笔 ${mistakes} 次 · 按正确笔顺在格子里书写`}</p>
    </section>
  );
}

function MultiStrokePanel({ text, lang }: { text: string; lang: Lang }) {
  const chars = hanziChars(text);
  if (!chars.length) return null;
  return (
    <section className="multi-stroke-panel">
      <div className="compact-section-title">
        <strong>笔画</strong>
        <span>{chars.length}</span>
      </div>
      <div className="multi-stroke-grid">
        {chars.map((char) => <HanziStrokePanel key={char} character={char} lang={lang} compact />)}
      </div>
    </section>
  );
}

function CharactersPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus, summary }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; summary?: ReactNode }) {
  const t = copy[lang];
  const characterEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.type === "character")
        .filter((entry) => matchesSearch([entry.entry, entry.cleanEntry, entry.pinyin, entry.partOfSpeech, entry.hskLevel], query)),
    [entries, query],
  );
  const wordEntries = useMemo(() => entries.filter((entry) => entry.type === "word"), [entries]);
  const levelCounts = hskCharacterCounts;
  const [selected, setSelected] = useState<HskDictionaryEntry | null>(null);
  const [page, setPage] = useState(1);
  const activeEntry = selected && characterEntries.some((entry) => entry.id === selected.id) ? selected : characterEntries[0] || null;
  const relatedWords = activeEntry ? wordEntries.filter((entry) => containsHanziWord(entry, activeEntry.cleanEntry)).slice(0, 12) : [];
  const selectedKey = activeEntry ? statusKey("dictionary", activeEntry.id) : "";
  const selectedStatus = activeEntry ? learningStatusForKey(learningStore, selectedKey, activeEntry.status) : "new";
  const pageCount = Math.max(1, Math.ceil(characterEntries.length / CHARACTER_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * CHARACTER_PAGE_SIZE;
  const visibleCharacters = characterEntries.slice(pageStart, pageStart + CHARACTER_PAGE_SIZE);

  useEffect(() => {
    if (characterEntries.length && (!selected || !characterEntries.some((entry) => entry.id === selected.id))) {
      setSelected(characterEntries[0]);
    }
  }, [characterEntries, selected]);

  useEffect(() => {
    setPage(1);
  }, [query, selectedLevel]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  if (loading && !entries.length) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.characters} description={t.dictionaryLoadingDesc} progress="Loading" />
        <div className="reserved-panel"><p>Loading HSK dictionary...</p></div>
      </section>
    );
  }

  if (!activeEntry) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.characters} description={t.charactersDesc} progress="0 characters" />
        <div className="reserved-panel"><p>没有可显示的 HSK 汉字。</p></div>
      </section>
    );
  }

  return (
    <section className="learning-page">
      <ModuleHeader title={t.characters} description={t.charactersDesc} progress={`${characterEntries.length} characters`} />
      <HskLevelTabs manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>第 {safePage} / {pageCount} 页 · {characterEntries.length ? `${pageStart + 1}-${pageStart + visibleCharacters.length}` : "0"} / {characterEntries.length}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label="第一页"><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>上一页</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>下一页</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label="最后一页"><SkipForward size={15} /></button>
            </div>
          </div>
          <div className="learning-grid character-entry-grid">
            {visibleCharacters.map((item) => {
              const itemStatus = learningStatusForKey(learningStore, statusKey("dictionary", item.id), item.status);
              const normalizedItemStatus = normalizeStatus(itemStatus);
              return (
                <button key={item.id} className={activeEntry.id === item.id ? "character-card active" : "character-card"} type="button" onClick={() => setSelected(item)}>
                  <strong>{item.entry}</strong>
                  <span>{item.pinyin}</span>
                  <p>{item.hskLevel} · {item.partOfSpeech || "单字"}</p>
                  <small className={`status-pill ${normalizedItemStatus}`}>{statusLabels[normalizedItemStatus][lang]}</small>
                </button>
              );
            })}
          </div>
        </div>
        <aside className="learning-detail">
          {summary}
          <div className="character-detail-head">
            <div>
              <span className="panel-kicker">{t.characters}</span>
              <h3 className="big-character">{activeEntry.entry}</h3>
              <p><strong>{activeEntry.pinyin}</strong> · {activeEntry.partOfSpeech || "未标注词性"}</p>
            </div>
            <span className={`status-pill ${normalizeStatus(selectedStatus)}`}>{statusLabels[normalizeStatus(selectedStatus)][lang]}</span>
          </div>
          <HanziStrokePanel character={activeEntry.cleanEntry} lang={lang} />
          <div className="compact-meta-grid">
            <div><span>HSK</span><strong>{activeEntry.hskLevel}</strong></div>
            <div><span>序号</span><strong>{activeEntry.order}</strong></div>
            <div><span>词形</span><strong>{displayDictionaryShape(activeEntry)}</strong></div>
          </div>
          <button className="primary-action" type="button" onClick={() => void playPinyinAudio({ audioKey: activeEntry.pinyin, fallbackText: activeEntry.cleanEntry })}><Volume2 size={17} />播放</button>
          <div className="detail-action-grid detail-status-grid">
            <button type="button" onClick={() => onSetStatus(selectedKey, "mastered")}><CheckCircle2 size={16} />已掌握</button>
            <button type="button" onClick={() => onSetStatus(selectedKey, "difficult")}><Flag size={16} />易错</button>
          </div>
          <button className="secondary-learning-action" type="button" onClick={() => onSetStatus(selectedKey, "learning")}><BookOpen size={16} />恢复学习中</button>
          <div className="compact-section">
            <div className="compact-section-title">
              <strong>相关词语</strong>
              <span>{relatedWords.length}</span>
            </div>
            <div className="practice-list">
              {relatedWords.length
                ? relatedWords.slice(0, 8).map((word) => (
                  <button className="word-chip" key={word.id} type="button" onClick={() => void playPinyinAudio({ audioKey: word.pinyin, fallbackText: word.cleanEntry, allowFinalFallback: true })}>
                    <strong>{word.entry}</strong>
                    <span>{word.pinyin}</span>
                  </button>
                ))
                : <button type="button">暂无同级词语</button>}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

function CharacterWordsPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus, summary }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; summary?: ReactNode }) {
  const t = copy[lang];
  const levelCounts = hskWordCounts;
  const charactersFromEntries = useMemo(() => {
    const counts = new Map<string, number>();
    entries
      .filter((entry) => entry.type === "word")
      .forEach((entry) => {
        hanziChars(entry.cleanEntry).forEach((char) => counts.set(char, (counts.get(char) || 0) + 1));
      });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans-CN"))
      .filter(([character]) => matchesSearch([character], query))
      .map(([character, count]) => ({ character, count }));
  }, [entries, query]);
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(1);
  const [relatedPage, setRelatedPage] = useState(1);
  const activeCharacter = selected && charactersFromEntries.some((item) => item.character === selected) ? selected : charactersFromEntries[0]?.character || "";
  const pageCount = Math.max(1, Math.ceil(charactersFromEntries.length / CHARACTER_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * CHARACTER_PAGE_SIZE;
  const visibleCharacters = charactersFromEntries.slice(pageStart, pageStart + CHARACTER_PAGE_SIZE);
  const relatedWords = useMemo(
    () => entries.filter((entry) => activeCharacter && containsHanziWord(entry, activeCharacter)),
    [activeCharacter, entries],
  );
  const relatedPageCount = Math.max(1, Math.ceil(relatedWords.length / RELATED_WORD_PAGE_SIZE));
  const safeRelatedPage = Math.min(relatedPage, relatedPageCount);
  const relatedPageStart = (safeRelatedPage - 1) * RELATED_WORD_PAGE_SIZE;
  const visibleRelatedWords = relatedWords.slice(relatedPageStart, relatedPageStart + RELATED_WORD_PAGE_SIZE);

  useEffect(() => {
    if (charactersFromEntries.length && (!selected || !charactersFromEntries.some((item) => item.character === selected))) {
      setSelected(charactersFromEntries[0].character);
    }
  }, [charactersFromEntries, selected]);

  useEffect(() => {
    setPage(1);
  }, [query, selectedLevel]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  useEffect(() => {
    setRelatedPage(1);
  }, [activeCharacter, selectedLevel]);

  useEffect(() => {
    if (relatedPage > relatedPageCount) setRelatedPage(relatedPageCount);
  }, [relatedPage, relatedPageCount]);

  if (loading && !entries.length) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.characterWords} description={t.dictionaryLoadingDesc} progress="Loading" />
        <div className="reserved-panel"><p>Loading HSK dictionary...</p></div>
      </section>
    );
  }

  return (
    <section className="learning-page">
      <ModuleHeader title={t.characterWords} description={t.characterWordsDesc} progress={`${charactersFromEntries.length} characters`} />
      <HskLevelTabs manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>第 {safePage} / {pageCount} 页 · {charactersFromEntries.length ? `${pageStart + 1}-${pageStart + visibleCharacters.length}` : "0"} / {charactersFromEntries.length}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label="第一页"><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>上一页</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>下一页</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label="最后一页"><SkipForward size={15} /></button>
            </div>
          </div>
          <div className="learning-grid character-entry-grid">
            {visibleCharacters.map((item) => (
              <button key={item.character} className={activeCharacter === item.character ? "character-card active" : "character-card"} type="button" onClick={() => setSelected(item.character)}>
                <strong>{item.character}</strong>
                <span>{item.count} 词</span>
              </button>
            ))}
          </div>
        </div>
        <aside className="learning-detail">
          {summary}
          <span className="panel-kicker">{t.characterWords}</span>
          <h3 className="big-character">{activeCharacter || "-"}</h3>
          <p>{relatedWords.length} 个 HSK 词语包含这个汉字</p>
          {relatedWords.length > RELATED_WORD_PAGE_SIZE && (
            <div className="pagination-bar compact-pagination">
              <span>第 {safeRelatedPage} / {relatedPageCount} 页 · {relatedPageStart + 1}-{relatedPageStart + visibleRelatedWords.length} / {relatedWords.length}</span>
              <div>
                <button type="button" onClick={() => setRelatedPage(1)} disabled={safeRelatedPage === 1} aria-label="第一页"><SkipBack size={14} /></button>
                <button type="button" onClick={() => setRelatedPage((current) => Math.max(1, current - 1))} disabled={safeRelatedPage === 1}>上一页</button>
                <button type="button" onClick={() => setRelatedPage((current) => Math.min(relatedPageCount, current + 1))} disabled={safeRelatedPage === relatedPageCount}>下一页</button>
                <button type="button" onClick={() => setRelatedPage(relatedPageCount)} disabled={safeRelatedPage === relatedPageCount} aria-label="最后一页"><SkipForward size={14} /></button>
              </div>
            </div>
          )}
          <div className="practice-list relation-word-list">
            {visibleRelatedWords.map((word) => (
              <button className="word-chip" key={word.id} type="button" onClick={() => void playPinyinAudio({ audioKey: word.pinyin, fallbackText: word.cleanEntry, allowFinalFallback: true })}>
                <strong>{word.entry}</strong>
                <span>{word.pinyin}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

function ReservedModulePage({ lang, module }: { lang: Lang; module: Module }) {
  const t = copy[lang];
  const titleMap: Partial<Record<Module, string>> = {
    mistakes: t.reviewQueue,
  };
  const descMap: Partial<Record<Module, string>> = {
    mistakes: t.mistakesDesc,
  };
  return (
    <section className="learning-page">
      <ModuleHeader title={titleMap[module] || t.moduleGoal} description={descMap[module] || t.reserved} progress="Reserved" />
      <section className="reserved-panel module-reserved-panel">
        <div className="reserved-icon">{moduleIcon(module, 28)}</div>
        <h2>{titleMap[module] || t.moduleGoal}</h2>
        <p>{descMap[module] || t.reserved}</p>
      </section>
    </section>
  );
}

function displayDictionaryShape(entry: HskDictionaryEntry) {
  return entry.entry
    .replace(/∣/g, " / ")
    .replace(/∥/g, " + ")
    .replace(/·/g, "")
    .replace(/[（）()]/g, "");
}

function DictionaryPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus, summary }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; summary?: ReactNode }) {
  const t = copy[lang];
  const [selected, setSelected] = useState<HskDictionaryEntry | null>(null);
  const [page, setPage] = useState(1);
  const levelCounts = hskWordCounts;
  const filteredEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.type === "word")
        .filter((entry) => matchesSearch([entry.entry, entry.cleanEntry, entry.pinyin, entry.partOfSpeech, entry.hskLevel], query)),
    [entries, query],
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
  }, [query, selectedLevel]);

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
        <ModuleHeader title={t.dictionary} description={t.dictionaryLoadingDesc} progress="Loading" />
        <div className="reserved-panel"><p>Loading HSK dictionary...</p></div>
      </section>
    );
  }

  if (!activeEntry) {
    return (
      <section className="learning-page">
        <ModuleHeader title={t.vocabulary} description={t.dictionaryEmptyDesc} progress="0 entries" />
        <div className="reserved-panel"><p>没有匹配的词条。</p></div>
      </section>
    );
  }

  return (
    <section className="learning-page">
      <ModuleHeader title={t.vocabulary} description={t.dictionaryDesc} progress={`${filteredEntries.length} words`} />
      <HskLevelTabs manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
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
            {visibleEntries.map((entry) => {
              const itemStatus = statusForKey(learningStore, statusKey("dictionary", entry.id), entry.status);
              return (
                <button key={entry.id} className={activeEntry.id === entry.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(entry)}>
                  <span>{entry.entry}</span>
                  <strong>{entry.pinyin}</strong>
                  <p>{entry.hskLevel} · {entry.partOfSpeech || "词条"}</p>
                  <small className={`status-pill ${itemStatus}`}>{statusLabels[itemStatus][lang]}</small>
                </button>
              );
            })}
          </div>
        </div>
        <aside className="learning-detail">
          {summary}
          <div className="character-detail-head">
            <div>
              <span className="panel-kicker">{activeEntry.hskLevel} · 词语</span>
              <h3>{activeEntry.entry}</h3>
              <p><strong>{activeEntry.pinyin}</strong> · {activeEntry.partOfSpeech || "未标注词性"}</p>
            </div>
            <span className={`status-pill ${normalizeStatus(selectedStatus)}`}>{statusLabels[normalizeStatus(selectedStatus)][lang]}</span>
          </div>
          <MultiStrokePanel text={activeEntry.cleanEntry} lang={lang} />
          <div className="compact-meta-grid">
            <div><span>HSK</span><strong>{activeEntry.hskLevel}</strong></div>
            <div><span>序号</span><strong>{activeEntry.order}</strong></div>
            <div><span>词性</span><strong>{activeEntry.partOfSpeech || "词条"}</strong></div>
          </div>
          <button className="primary-action" type="button" onClick={() => void playPinyinAudio({ audioKey: activeEntry.pinyin, fallbackText: activeEntry.cleanEntry })}><Volume2 size={17} />{t.playAudio}</button>
          <div className="detail-action-grid detail-status-grid">
            <button type="button" onClick={() => onSetStatus(selectedKey, "mastered")}><CheckCircle2 size={16} />{t.markMastered}</button>
            <button type="button" onClick={() => onSetStatus(selectedKey, "difficult")}><Flag size={16} />{t.markHard}</button>
          </div>
          <button className="secondary-learning-action" type="button" onClick={() => onSetStatus(selectedKey, "learning")}><BookOpen size={16} />{t.markLearning}</button>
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
      title: {
        zh: "先稳定拼音基础",
        en: "Stabilize pinyin first",
        vi: "Ổn định nền tảng pinyin trước",
      },
      description: {
        zh: "先把声母、韵母和声调的听读感觉打牢。初学者尤其要注意送气、卷舌和前后鼻音。",
        en: "Build a solid ear for initials, finals, and tones first. Beginners should focus on aspiration, retroflex sounds, and nasal endings.",
        vi: "Trước hết hãy luyện chắc thanh mẫu, vận mẫu và thanh điệu. Người Việt nên chú ý bật hơi, âm uốn lưỡi và âm mũi trước/sau.",
      },
    };
  }
  if (difficult >= 5) {
    return {
      module: "confusingSounds",
      title: {
        zh: "集中处理易混音",
        en: "Focus on confusing sounds",
        vi: "Tập trung xử lý âm dễ nhầm",
      },
      description: {
        zh: "你的易错内容比较多，先练 b/p、d/t、g/k、卷舌音和鼻音对比，比继续堆新词更有效。",
        en: "You have several difficult items. Practice b/p, d/t, g/k, retroflex sounds, and nasal contrasts before adding more vocabulary.",
        vi: "Bạn có khá nhiều mục dễ sai. Hãy luyện b/p, d/t, g/k, âm uốn lưỡi và âm mũi trước khi học thêm nhiều từ mới.",
      },
    };
  }
  if (dictionaryMastered < 20) {
    return {
      module: "dictionary",
      title: {
        zh: "进入 HSK 高频字词",
        en: "Move into HSK high-frequency words",
        vi: "Chuyển sang chữ và từ HSK tần suất cao",
      },
      description: {
        zh: "拼音有基础后，开始把发音连到真实汉字和词语。优先学一级词条和常用社交词。",
        en: "Once pinyin feels familiar, connect sounds to real characters and words. Start with HSK level 1 and common social phrases.",
        vi: "Khi đã quen pinyin, hãy nối âm với chữ Hán và từ thật. Ưu tiên HSK cấp 1 và các từ giao tiếp thường dùng.",
      },
    };
  }
  if (grammarMastered < 5) {
    return {
      module: "grammar",
      title: {
        zh: "用基础句型开始造句",
        en: "Start making sentences",
        vi: "Bắt đầu đặt câu bằng mẫu cơ bản",
      },
      description: {
        zh: "把已学词汇放进「我是」「我会」「我想要」这些模板里，尽快从认识词过渡到能表达。",
        en: "Put known words into patterns like 我是, 我会, and 我想要 so you can move from recognizing words to expressing ideas.",
        vi: "Đưa từ đã học vào các mẫu như 我是, 我会, 我想要 để chuyển từ nhận biết từ sang tự diễn đạt.",
      },
    };
  }
  if (lessonMastered < 3) {
    return {
      module: "lessons",
      title: {
        zh: "用短对话串起来",
        en: "Connect everything with short dialogues",
        vi: "Ghép kiến thức bằng hội thoại ngắn",
      },
      description: {
        zh: "现在适合进入打招呼、自我介绍、问名字和点餐，把拼音、词汇和句型放进真实聊天里。",
        en: "Now practice greetings, self-introduction, asking names, and ordering so pinyin, words, and patterns become real chat.",
        vi: "Bây giờ hãy luyện chào hỏi, tự giới thiệu, hỏi tên và gọi món để pinyin, từ vựng và mẫu câu đi vào hội thoại thật.",
      },
    };
  }
  return {
    module: "syllables",
    title: {
      zh: "回到拼音组合做复盘",
      en: "Review with the syllable table",
      vi: "Ôn lại bằng bảng âm tiết",
    },
    description: {
      zh: "你已经走完入门路径的一轮，可以回到音节表查漏补缺，并把易错音重新标出来。",
      en: "You have completed one entry-level pass. Return to the syllable table, find weak spots, and mark difficult sounds again.",
      vi: "Bạn đã đi qua một vòng nhập môn. Hãy quay lại bảng âm tiết, tìm điểm còn yếu và đánh dấu lại âm dễ sai.",
    },
  };
}

function ProgressPage({ lang, dictionaryEntries, dictionaryManifest, learningStore, onNavigate }: { lang: Lang; dictionaryEntries: HskDictionaryEntry[]; dictionaryManifest: DictionaryManifest | null; learningStore: LearningStore; onNavigate: (module: Module) => void }) {
  const t = copy[lang];
  const now = new Date();
  const pinyinStatuses = [
    ...initials.map((item) => learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status))),
    ...finals.map((item) => learningStatusForKey(learningStore, statusKey("pinyin", item.id), toLearningStatus(metaFor(item).status))),
    ...data.table.map((item) => learningStatusForKey(learningStore, statusKey("syllable", item.pinyin), toLearningStatus(syllableStatus(item)))),
  ];
  const dictionaryStatuses = dictionaryEntries.map((item) => learningStatusForKey(learningStore, statusKey("dictionary", item.id), item.status));
  const patternStatuses = sentencePatterns.map((item) => learningStatusForKey(learningStore, statusKey("expression-pattern", item.id), item.status));
  const grammarPointStatuses = grammarNotes.map((item) => learningStatusForKey(learningStore, statusKey("expression-grammar", item.id), item.status));
  const lessonStatuses = scenarioLessons.map((item) => learningStatusForKey(learningStore, statusKey("expression-lesson", item.id), item.status));
  const allStatuses: LearningStatus[] = [
    ...pinyinStatuses,
    ...confusingSoundGroups.map((item) => learningStatusForKey(learningStore, statusKey("confusing", item.id), item.status)),
    ...dictionaryStatuses,
    ...patternStatuses,
    ...grammarPointStatuses,
    ...lessonStatuses,
  ];
  const queueItems: ProgressQueueItem[] = [
    ...initials.map((item) => {
      const key = statusKey("pinyin", item.id);
      const record = learningRecordForKey(learningStore, key, toLearningStatus(metaFor(item).status));
      return {
        key,
        module: "pinyin" as Module,
        title: item.label,
        detail: `${item.sample} ${item.samplePinyin}`,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...finals.map((item) => {
      const key = statusKey("pinyin", item.id);
      const record = learningRecordForKey(learningStore, key, toLearningStatus(metaFor(item).status));
      return {
        key,
        module: "pinyin" as Module,
        title: item.label,
        detail: `${item.sample} ${item.samplePinyin}`,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...confusingSoundGroups.map((item) => {
      const key = statusKey("confusing", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      return {
        key,
        module: "confusingSounds" as Module,
        title: item.title,
        detail: item.summary,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...dictionaryEntries.slice(0, 80).map((item) => {
      const key = statusKey("dictionary", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      return {
        key,
        module: "dictionary" as Module,
        title: item.cleanEntry,
        detail: `${item.pinyin} · ${item.hskLevel}`,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...sentencePatterns.map((item) => {
      const key = statusKey("expression-pattern", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      return {
        key,
        module: "grammar" as Module,
        title: item.title,
        detail: item.function,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...grammarNotes.map((item) => {
      const key = statusKey("expression-grammar", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      return {
        key,
        module: "grammarPoints" as Module,
        title: item.title,
        detail: item.explanation,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...scenarioLessons.map((item) => {
      const key = statusKey("expression-lesson", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      return {
        key,
        module: "lessons" as Module,
        title: item.title,
        detail: item.scenario,
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
  ];
  const mastered = allStatuses.filter((status) => status === "mastered").length;
  const difficult = allStatuses.filter((status) => status === "difficult").length;
  const dueToday = Object.values(learningStore).filter((record) => isReviewDue(record, now)).length;
  const reviewQueue = queueItems
    .filter((item) => {
      const record = learningStore[item.key];
      return record ? isReviewDue(record, now) : item.status === "difficult";
    })
    .sort((a, b) => {
      if (a.status === "difficult" && b.status !== "difficult") return -1;
      if (b.status === "difficult" && a.status !== "difficult") return 1;
      return new Date(a.nextReviewAt || 0).getTime() - new Date(b.nextReviewAt || 0).getTime();
    })
    .slice(0, 6);
  const recentQueue = queueItems
    .filter((item) => item.reviewCount > 0)
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, 6);
  const recommendation = buildProgressRecommendation({
    pinyinMastered: pinyinStatuses.filter((status) => status === "mastered").length,
    difficult,
    dictionaryMastered: dictionaryStatuses.filter((status) => status === "mastered").length,
    grammarMastered: [...patternStatuses, ...grammarPointStatuses].filter((status) => status === "mastered").length,
    lessonMastered: lessonStatuses.filter((status) => status === "mastered").length,
  });
  return (
    <section className="learning-page">
      <ModuleHeader title={t.progressPage} description={t.progressDesc} progress={t.nextStep} />
      <div className="progress-dashboard">
        <div><span>{t.today}</span><strong>{dueToday}</strong></div>
        <div><span>{t.mastered}</span><strong>{mastered}</strong></div>
        <div><span>{t.hard}</span><strong>{difficult}</strong></div>
        <div><span>{t.localRecords}</span><strong>{Object.keys(learningStore).length}</strong></div>
        <div><span>{t.dictionary}</span><strong>{dictionaryManifest?.total || dictionaryEntries.length}</strong></div>
        <div><span>HSK</span><strong>1-9</strong></div>
        <div><span>{t.grammarPoints}</span><strong>{grammarNotes.length}</strong></div>
        <div><span>{t.lessons}</span><strong>{scenarioLessons.length}</strong></div>
      </div>
      <div className="recommend-card">
        <span className="panel-kicker">{t.nextStep}</span>
        <h3>{recommendation.title[lang]}</h3>
        <p>{recommendation.description[lang]}</p>
        <button className="primary-action" type="button" onClick={() => onNavigate(recommendation.module)}><Target size={17} />{t.startPractice}</button>
      </div>
      <div className="progress-queues">
        <div className="progress-queue-card">
          <span className="panel-kicker">{t.reviewQueue}</span>
          <h3>{t.reviewQueueTitle}</h3>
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
          <span className="panel-kicker">{t.recentLearning}</span>
          <h3>{t.recentLearningTitle}</h3>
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
  const [module, setModule] = useState<Module>(() => readCurrentModule());
  const [lang, setLang] = useState<Lang>("zh");
  const [selectedSound, setSelectedSound] = useState<SoundItem>(initials[1]);
  const [selectedSyllable, setSelectedSyllable] = useState<Syllable | null>(null);
  const [hoverCell, setHoverCell] = useState<{ initial: string; final: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [learningStore, setLearningStore] = useState<LearningStore>(() => readLearningStore());
  const [dictionaryManifest, setDictionaryManifest] = useState<DictionaryManifest | null>(null);
  const [dictionaryByLevel, setDictionaryByLevel] = useState<Record<string, HskDictionaryEntry[]>>({});
  const [dictionaryLevel, setDictionaryLevel] = useState("一级");
  const [dictionaryLoading, setDictionaryLoading] = useState(false);

  const visibleInitials = useMemo(() => initials.filter((item) => matchesSound(item, query, lang)), [query, lang]);
  const visibleFinals = useMemo(() => finals.filter((item) => matchesSound(item, query, lang)), [query, lang]);
  const t = copy[lang];
  const isPinyinWorkbench = module === "pinyin" || module === "syllables";
  const usesDictionaryData = module === "pinyin" || module === "characters" || module === "characterWords" || module === "dictionary" || module === "progress";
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
      const next = { ...current, [key]: scheduleLearningRecord(current[key], nextStatus) };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(learningStorageKey, JSON.stringify(next));
      }
      return next;
    });
  }

  useEffect(() => {
    window.localStorage.setItem(moduleStorageKey, module);
  }, [module]);

  useEffect(() => {
    if (module !== "syllables") return;
    setSelectedSyllable(null);
    setHoverCell(null);
  }, [module]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedSyllable(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!usesDictionaryData) return;
    if (dictionaryManifest) return;
    fetch("/data/hsk-dictionary/manifest.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load HSK manifest: ${response.status}`);
        return response.json() as Promise<DictionaryManifest>;
      })
      .then((manifest) => setDictionaryManifest(manifest))
      .catch((error) => console.error(error));
  }, [dictionaryManifest, usesDictionaryData]);

  useEffect(() => {
    if (!usesDictionaryData || !dictionaryManifest || dictionaryLoading) return;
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
  }, [dictionaryByLevel, dictionaryLevel, dictionaryLoading, dictionaryManifest, usesDictionaryData]);

function selectSound(item: SoundItem) {
    setSelectedSound(item);
    setSelectedSyllable(null);
    void playPinyinAudio({ audioKey: item.audioKey || item.id, fallbackAudioKey: item.samplePinyin, fallbackText: item.speakText, kind: soundKind(item) });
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
    void playPinyinAudio({ audioKey: selectedSound.audioKey || selectedSound.id, fallbackAudioKey: selectedSound.samplePinyin, fallbackText: selectedSound.speakText, kind: soundKind(selectedSound) });
  }

  function playTone(tone: ToneInfo) {
    void playPinyinAudio({ audioKey: tone.num, fallbackText: tone.full || tone.char, allowFinalFallback: false });
  }

  function playMinimalPair(pair: MinimalPair) {
    void playPinyinAudio({ audioKey: pair.left, fallbackText: pair.leftWord || pair.left, allowFinalFallback: true });
  }

  const searchPlaceholder = module === "dictionary"
    ? t.dictionarySearch
    : module === "characters"
      ? "搜索 爱、ài、ai、一级、动"
      : module === "characterWords"
        ? "搜索 爱、不、人、ai"
        : t.search;

  return (
    <main className="app-shell compact-shell">
      <header className="topbar compact-topbar">
        <div className="title-block compact-title">
          <h1>{t.productName}</h1>
          <p>{t.subtitle}</p>
        </div>
        <div className="header-actions">
          <nav className="module-groups" aria-label="Main navigation">
            {moduleGroups.map((group) => (
              <section
                key={String(group.labelKey)}
                className={group.modules.some((item) => item.id === module) ? "module-group active" : "module-group"}
                tabIndex={0}
                onClick={() => setModule(group.modules[0].id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setModule(group.modules[0].id);
                  }
                }}
              >
                <strong>{t[group.labelKey]}</strong>
                <div>
                  {group.modules.map((item) => (
                    <button
                      key={item.id}
                      className={module === item.id ? "active" : ""}
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setModule(item.id);
                      }}
                    >
                      {moduleIcon(item.id)}
                      {t[item.labelKey]}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </nav>
          <LanguageSwitcher lang={lang} setLang={setLang} />
        </div>
      </header>

      <section className="toolbar-strip">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={searchPlaceholder} />
        </label>
        {module === "syllables" ? <PinyinFilterTabs filter={filter} setFilter={setFilter} lang={lang} /> : <div className="path-strip">{moduleGroups.map((group) => <span key={String(group.labelKey)}>{t[group.labelKey]}</span>)}</div>}
      </section>

      {isPinyinWorkbench ? (
        <section className="workbench-layout">
          <section className="center-panel">
            {module === "pinyin" && (
              <section className="sound-combo-card compact-sounds">
                <SoundAlphabetPanel title={t.initials} subtitle={t.initialsDesc} rows={initialRows} items={visibleInitials} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />
                <SoundAlphabetPanel title={t.finals} subtitle={t.finalsDesc} rows={finalRows} items={visibleFinals} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />
              </section>
            )}
            {module === "syllables" && <SyllableTable lang={lang} query={query} filter={filter} learningStore={learningStore} selectedSyllable={selectedSyllable} hoverCell={hoverCell} setHoverCell={setHoverCell} onSelect={selectSyllable} />}
          </section>

          <aside className="detail-rail">
            <ProgressSummary lang={lang} learningStore={learningStore} />
            {module === "syllables" && !selectedSyllable ? (
              <EmptyPinyinDetail lang={lang} />
            ) : (
              <PinyinDetailPanel item={selectedSound} syllable={selectedSyllable} lang={lang} status={selectedStatus} onPlay={playCurrent} onPlayTone={playTone} onSetStatus={(status) => setLearningStatus(selectedPinyinKey, status)} />
            )}
          </aside>
        </section>
      ) : (
        <>
          {module === "confusingSounds" && <ConfusingSoundPage learningStore={learningStore} onSetStatus={setLearningStatus} onPlayPair={playMinimalPair} />}
          {module === "characters" && <CharactersPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} summary={<ProgressSummary lang={lang} learningStore={learningStore} />} />}
          {module === "characterWords" && <CharacterWordsPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} summary={<ProgressSummary lang={lang} learningStore={learningStore} />} />}
          {module === "mistakes" && <ReservedModulePage lang={lang} module={module} />}
          {module === "dictionary" && <DictionaryPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} summary={<ProgressSummary lang={lang} learningStore={learningStore} />} />}
          {module === "grammar" && <ExpressionModule initialSection="patterns" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "grammarPoints" && <ExpressionModule initialSection="grammar" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "lessons" && <ExpressionModule initialSection="lessons" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "progress" && <ProgressPage lang={lang} dictionaryEntries={dictionaryEntries} dictionaryManifest={dictionaryManifest} learningStore={learningStore} onNavigate={setModule} />}
        </>
      )}
    </main>
  );
}

export function App() {
  return <PinyinPage />;
}
