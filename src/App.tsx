import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Flag,
  Github,
  Globe2,
  Info,
  Moon,
  PenLine,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Target,
  Trees,
  X,
  Volume2,
} from "lucide-react";
import HanziWriter, { StrokeData } from "hanzi-writer";
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExpressionModule } from "./components/expression/ExpressionModule";
import { PronunciationPracticePage } from "./components/pronunciation/PronunciationPracticePage";
import { availableSyllableAudio } from "./data/audioAvailability";
import { confusingSoundGroups } from "./data/confusingSounds";
import { grammarNotes } from "./data/grammarNotes";
import pinyinData from "./data/pinyin-syllables.json";
import { finals, initials, SoundItem } from "./data/pinyin";
import { scenarioLessons } from "./data/scenarioLessons";
import { sentencePatterns } from "./data/sentencePatterns";
import { soundChangeRules } from "./data/soundChangeRules";
import { HskDictionaryEntry, LearningRecord, LearningStatus } from "./types/learning";
import { localizedText, MinimalPair, PronunciationLang } from "./types/pronunciation";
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
type Theme = "default" | "morning" | "ink" | "forest";
type HeaderMenu = "language" | "theme" | null;
type Status = "new" | "learning" | "hard" | "mastered";
type Filter = "all" | "high" | "hard" | "mastered" | "rare";
type LearningStore = Record<string, LearningRecord>;
type DictionaryManifest = { total: number; levels: Array<{ level: string; file: string; count: number }> };
type DictionaryExample = {
  zh: string;
  pinyin?: string;
  en: string;
};
type DictionaryEnrichment = {
  english?: string[];
  traditional?: string;
  classifiers?: string[];
  radical?: string;
  strokeCount?: number;
  structure?: string;
  components?: string[];
  decomposition?: string;
  examples?: DictionaryExample[];
};
type DictionaryEnrichmentPayload = {
  generatedAt: string;
  count: number;
  definitionCount: number;
  exampleCount: number;
  hanziCount: number;
  entries: Record<string, DictionaryEnrichment>;
};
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
const GRAPH_WORD_PAGE_SIZE = 24;
const APP_VERSION = "V1.3";
const GITHUB_REPO_URL = "https://github.com/whgojp/XinChao-Chinese";
const hskLevelKeys = ["一级", "二级", "三级", "四级", "五级", "六级", "高等"];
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
const languageStorageKey = "xinchao:lang:v1.3";
const themeStorageKey = "xinchao:theme:v1";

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
    confusingSounds: "发音训练",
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
    confusing: "发音训练",
    search: "搜索拼音、汉字、词语、句型，例如：爱、ai、你好、我是",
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
    charactersDesc: "按 HSK 等级学习单字、读音和笔画。",
    strokesDesc: "笔顺练习已放入学汉字详情页。",
    characterWordsDesc: "从一个汉字出发，查看它能组成哪些 HSK 词语。",
    mistakesDesc: "易错本入口已预留，后续汇总发音、汉字、词汇和句型错题。",
    confusingDesc: "通过相似音对比、声调练习和音变规则，提升真实中文发音能力。",
    dictionaryLoadingDesc: "正在加载新版 HSK 字典数据。",
    dictionaryEmptyDesc: "按新版 HSK 词汇标准学习单字和词语。",
    dictionaryDesc: "按新版 HSK 标准学习词语，保留等级、词性、拆字和笔画。",
    charactersHint: "HSK 单字：按等级浏览汉字，查看读音、词性、相关词语和笔画练习。",
    vocabularyHint: "HSK 词语：按等级学习词条，查看拼音、词性、拆字和多字笔画。",
    characterWordsHint: "字词关系：从一个汉字出发，查看它能组成的 HSK 词语和关系图谱。",
    grammarDesc: "用句型模板快速造句，替换词语生成自己的句子。",
    grammarPointsDesc: "把常见语法拆成小规则、例句和易错提醒。",
    lessonsDesc: "在真实场景短对话里使用句型、语法和词汇。",
    progressDesc: "根据本机学习状态，给出下一步入门路线。",
    levelAll: "全部",
    level1: "一级",
    level2: "二级",
    level3: "三级",
    level4: "四级",
    level5: "五级",
    level6: "六级",
    levelAdvanced: "高等",
    page: "页",
    previousPage: "上一页",
    nextPage: "下一页",
    firstPage: "第一页",
    lastPage: "最后一页",
    strokeLabel: "笔画",
    strokeAnimation: "笔顺动画",
    strokeAnimationShort: "动画",
    tracingPractice: "描红练习",
    tracingPracticeShort: "描红",
    reset: "重置",
    strokeLoadError: "暂时无法加载这个字的笔画数据。",
    strokeFeedback: "错笔 {count} 次 · 按正确笔顺在格子里书写",
    strokeFeedbackCompact: "错笔 {count}",
    partOfSpeechUnknown: "未标注词性",
    characterEntry: "单字",
    entryShape: "词形",
    order: "序号",
    relatedWords: "相关词语",
    noRelatedWords: "暂无同级词语",
    hskWordsContain: "{count} 个 HSK 词语包含这个汉字",
    wordCount: "{count} 词",
    wordEntry: "词条",
    partOfSpeech: "词性",
    englishDefinition: "英文释义",
    traditionalForm: "繁体",
    classifiers: "量词",
    strokeCount: "笔画数",
    radical: "部首",
    structure: "结构",
    components: "部件",
    decomposition: "字形拆解",
    examples: "例句",
    noEnrichment: "暂无扩展字段",
    githubProject: "GitHub 项目",
    aboutProject: "关于项目",
    close: "关闭",
    aboutTitle: "关于 XinChao Chinese",
    aboutProjectTitle: "项目介绍",
    aboutProjectBody: "XinChao Chinese 是一个开源中文学习工具，帮助初学者从发音、汉字、表达到复习，逐步建立中文学习路径。",
    aboutWhyTitle: "为什么做这个项目",
    aboutWhyBody: "这个项目的初衷是把中文学习做得更结构化、更可视化、更适合练习，而不是只展示知识点。",
    aboutCoversTitle: "项目覆盖",
    aboutOpenSourceTitle: "开源说明",
    aboutOpenSourceBody: "这个项目是开源的，欢迎反馈、贡献内容和提出改进建议。",
    aboutAuthorTitle: "作者",
    aboutAuthorBody: "Created by the XinChao Chinese maintainer.",
    aboutGithubLink: "在 GitHub 查看项目",
    theme: "主题",
    themeDefault: "默认",
    themeMorning: "晨光",
    themeInk: "墨色",
    themeForest: "森林",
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
    confusingSounds: "Pronunciation Practice",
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
    confusing: "Pronunciation Practice",
    search: "Search pinyin, characters, words, or sentence patterns",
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
    charactersDesc: "Study HSK characters by level with pronunciation and strokes.",
    strokesDesc: "Stroke-order practice now lives inside character detail.",
    characterWordsDesc: "Start from one character and see the HSK words it forms.",
    mistakesDesc: "Mistake book is reserved for pronunciation, character, vocabulary, and pattern review.",
    confusingDesc: "Improve real Mandarin pronunciation through similar sound comparison, tone practice, and sound change rules.",
    dictionaryLoadingDesc: "Loading the new HSK dictionary data.",
    dictionaryEmptyDesc: "Learn characters and words with the new HSK vocabulary standard.",
    dictionaryDesc: "Learn HSK words with levels, parts of speech, and notation tags.",
    charactersHint: "HSK characters: browse by level, then review pronunciation, part of speech, related words, and strokes.",
    vocabularyHint: "HSK words: study entries by level with pinyin, part of speech, character breakdown, and multi-character strokes.",
    characterWordsHint: "Character-word links: start from one character and explore the HSK words and graph it forms.",
    grammarDesc: "Use sentence patterns to build your own sentences with substitutions.",
    grammarPointsDesc: "Break common grammar into small rules, examples, and mistake notes.",
    lessonsDesc: "Use short scenario dialogues to connect patterns, grammar, and words.",
    progressDesc: "Use local learning status to recommend the next entry-level step.",
    levelAll: "All",
    level1: "Level 1",
    level2: "Level 2",
    level3: "Level 3",
    level4: "Level 4",
    level5: "Level 5",
    level6: "Level 6",
    levelAdvanced: "Advanced",
    page: "page",
    previousPage: "Previous",
    nextPage: "Next",
    firstPage: "First page",
    lastPage: "Last page",
    strokeLabel: "Strokes",
    strokeAnimation: "Animate strokes",
    strokeAnimationShort: "Animate",
    tracingPractice: "Trace",
    tracingPracticeShort: "Trace",
    reset: "Reset",
    strokeLoadError: "Stroke data is temporarily unavailable for this character.",
    strokeFeedback: "{count} mistakes · Trace in the grid using the correct stroke order.",
    strokeFeedbackCompact: "{count} mistakes",
    partOfSpeechUnknown: "Part of speech not tagged",
    characterEntry: "Character",
    entryShape: "Form",
    order: "Order",
    relatedWords: "Related words",
    noRelatedWords: "No same-level words yet",
    hskWordsContain: "{count} HSK words contain this character",
    wordCount: "{count} words",
    wordEntry: "Entry",
    partOfSpeech: "Part of speech",
    englishDefinition: "English meaning",
    traditionalForm: "Traditional",
    classifiers: "Classifiers",
    strokeCount: "Stroke count",
    radical: "Radical",
    structure: "Structure",
    components: "Components",
    decomposition: "Decomposition",
    examples: "Examples",
    noEnrichment: "No extra fields yet",
    githubProject: "GitHub Repository",
    aboutProject: "About this project",
    close: "Close",
    aboutTitle: "About XinChao Chinese",
    aboutProjectTitle: "About the Project",
    aboutProjectBody: "XinChao Chinese is an open-source Chinese learning toolkit that helps beginners build a structured learning path from pronunciation and characters to expression and review.",
    aboutWhyTitle: "Why I Built This",
    aboutWhyBody: "The goal is to make Chinese learning more structured, visual, and practice-oriented instead of only presenting static knowledge.",
    aboutCoversTitle: "What It Covers",
    aboutOpenSourceTitle: "Open Source",
    aboutOpenSourceBody: "This project is open source. Feedback, contributions, and learning resources are welcome.",
    aboutAuthorTitle: "Author",
    aboutAuthorBody: "Created by the XinChao Chinese maintainer.",
    aboutGithubLink: "View project on GitHub",
    theme: "Theme",
    themeDefault: "Default",
    themeMorning: "Morning",
    themeInk: "Ink",
    themeForest: "Forest",
  },
  vi: {
    langName: "Tiếng Việt",
    title: "Bảng âm tiết Pinyin tiếng Trung",
    subtitle: "Công cụ nhập môn tích hợp phát âm, chữ Hán, diễn đạt và ôn tập tiếng Trung.",
    productName: "XinChao Chinese",
    pronunciation: "Phát âm",
    expression: "Diễn đạt",
    review: "Ôn tập",
    sounds: "Âm cơ bản",
    syllables: "Âm tiết",
    confusingSounds: "Pronunciation Practice",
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
    confusing: "Pronunciation Practice",
    search: "Tìm pinyin, chữ Hán, từ hoặc mẫu câu",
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
    charactersDesc: "Học chữ Hán theo cấp HSK, kèm âm đọc và nét viết.",
    strokesDesc: "Mục luyện thứ tự nét đã được chừa chỗ cho chế độ viết từng bước.",
    characterWordsDesc: "Mở rộng từ một chữ sang các từ thường dùng.",
    mistakesDesc: "Sổ lỗi sai đã được chừa chỗ cho phát âm, chữ Hán, từ vựng và mẫu câu.",
    confusingDesc: "Improve real Mandarin pronunciation through similar sound comparison, tone practice, and sound change rules.",
    dictionaryLoadingDesc: "Đang tải dữ liệu từ điển HSK mới.",
    dictionaryEmptyDesc: "Học chữ Hán và từ vựng theo chuẩn HSK mới.",
    dictionaryDesc: "Học chữ Hán và từ vựng theo chuẩn HSK mới, kèm cấp độ, từ loại và ký hiệu đặc biệt.",
    charactersHint: "Chữ HSK: duyệt theo cấp, xem âm đọc, từ loại, từ liên quan và luyện nét.",
    vocabularyHint: "Từ HSK: học mục từ theo cấp, kèm pinyin, từ loại, tách chữ và luyện nét nhiều chữ.",
    characterWordsHint: "Quan hệ chữ-từ: bắt đầu từ một chữ để xem các từ HSK và sơ đồ liên quan.",
    grammarDesc: "Dùng mẫu câu và từ thay thế để tự đặt câu.",
    grammarPointsDesc: "Tách ngữ pháp thường gặp thành quy tắc nhỏ, ví dụ và lỗi dễ sai.",
    lessonsDesc: "Dùng hội thoại theo ngữ cảnh để nối mẫu câu, ngữ pháp và từ vựng.",
    progressDesc: "Dựa trên trạng thái học trên máy để gợi ý bước nhập môn tiếp theo.",
    levelAll: "Tất cả",
    level1: "Cấp 1",
    level2: "Cấp 2",
    level3: "Cấp 3",
    level4: "Cấp 4",
    level5: "Cấp 5",
    level6: "Cấp 6",
    levelAdvanced: "Nâng cao",
    page: "trang",
    previousPage: "Trước",
    nextPage: "Sau",
    firstPage: "Trang đầu",
    lastPage: "Trang cuối",
    strokeLabel: "Nét",
    strokeAnimation: "Hoạt ảnh nét",
    strokeAnimationShort: "Hoạt ảnh",
    tracingPractice: "Luyện tô",
    tracingPracticeShort: "Tô",
    reset: "Đặt lại",
    strokeLoadError: "Tạm thời không tải được dữ liệu nét của chữ này.",
    strokeFeedback: "{count} lỗi · Viết trong ô theo đúng thứ tự nét.",
    strokeFeedbackCompact: "{count} lỗi",
    partOfSpeechUnknown: "Chưa gắn từ loại",
    characterEntry: "Chữ",
    entryShape: "Dạng chữ",
    order: "Thứ tự",
    relatedWords: "Từ liên quan",
    noRelatedWords: "Chưa có từ cùng cấp",
    hskWordsContain: "{count} từ HSK chứa chữ này",
    wordCount: "{count} từ",
    wordEntry: "Mục từ",
    partOfSpeech: "Từ loại",
    englishDefinition: "Nghĩa tiếng Anh",
    traditionalForm: "Phồn thể",
    classifiers: "Lượng từ",
    strokeCount: "Số nét",
    radical: "Bộ thủ",
    structure: "Cấu trúc",
    components: "Thành phần",
    decomposition: "Tách cấu trúc",
    examples: "Ví dụ",
    noEnrichment: "Chưa có trường mở rộng",
    githubProject: "Dự án GitHub",
    aboutProject: "Về dự án",
    close: "Đóng",
    aboutTitle: "Về XinChao Chinese",
    aboutProjectTitle: "Giới thiệu dự án",
    aboutProjectBody: "XinChao Chinese là một công cụ học tiếng Trung mã nguồn mở, giúp người mới xây dựng lộ trình từ phát âm, chữ Hán đến diễn đạt và ôn tập.",
    aboutWhyTitle: "Vì sao xây dựng dự án này",
    aboutWhyBody: "Mục tiêu là làm việc học tiếng Trung có cấu trúc, trực quan và thiên về luyện tập hơn thay vì chỉ trình bày kiến thức tĩnh.",
    aboutCoversTitle: "Nội dung bao gồm",
    aboutOpenSourceTitle: "Mã nguồn mở",
    aboutOpenSourceBody: "Dự án là mã nguồn mở. Phản hồi, đóng góp và tài nguyên học tập đều được chào đón.",
    aboutAuthorTitle: "Tác giả",
    aboutAuthorBody: "Created by the XinChao Chinese maintainer.",
    aboutGithubLink: "Xem dự án trên GitHub",
    theme: "Giao diện",
    themeDefault: "Mặc định",
    themeMorning: "Ban mai",
    themeInk: "Mực tối",
    themeForest: "Rừng xanh",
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
type SoundTeachingGroup = {
  label: Record<Lang, string>;
  ids: string[];
};

const initialTeachingGroups: SoundTeachingGroup[] = [
  { label: { zh: "双唇音", en: "Bilabial", vi: "Bilabial" }, ids: ["b", "p", "m"] },
  { label: { zh: "唇齿音", en: "Labiodental", vi: "Labiodental" }, ids: ["f"] },
  { label: { zh: "舌尖音", en: "Tongue Tip", vi: "Tongue Tip" }, ids: ["d", "t", "n", "l"] },
  { label: { zh: "舌根音", en: "Back Tongue", vi: "Back Tongue" }, ids: ["g", "k", "h"] },
  { label: { zh: "舌面音", en: "Palatal", vi: "Palatal" }, ids: ["j", "q", "x"] },
  { label: { zh: "卷舌音", en: "Retroflex", vi: "Retroflex" }, ids: ["zh", "ch", "sh", "r"] },
  { label: { zh: "平舌音", en: "Dental", vi: "Dental" }, ids: ["z", "c", "s"] },
  { label: { zh: "半元音", en: "Glides", vi: "Glides" }, ids: ["y", "w"] },
];

const finalTeachingGroups: SoundTeachingGroup[] = [
  { label: { zh: "单韵母", en: "Simple Finals", vi: "Simple Finals" }, ids: ["a", "o", "e", "i", "u", "ü"] },
  { label: { zh: "复韵母", en: "Compound Finals", vi: "Compound Finals" }, ids: ["ai", "ei", "ui", "ao", "ou", "iu", "ie", "üe", "er"] },
  { label: { zh: "前鼻韵母", en: "Front Nasal Finals", vi: "Front Nasal Finals" }, ids: ["an", "en", "in", "un", "ün"] },
  { label: { zh: "后鼻韵母", en: "Back Nasal Finals", vi: "Back Nasal Finals" }, ids: ["ang", "eng", "ing", "ong"] },
];

function isModule(value: string | null): value is Module {
  return !!value && moduleIds.includes(value as Module);
}

function readCurrentModule(): Module {
  if (typeof window === "undefined") return "syllables";
  const savedModule = window.localStorage.getItem(moduleStorageKey);
  return isModule(savedModule) ? savedModule : "syllables";
}

function readCurrentLang(): Lang {
  if (typeof window === "undefined") return "en";
  const savedLang = window.localStorage.getItem(languageStorageKey);
  return savedLang === "en" || savedLang === "vi" || savedLang === "zh" ? savedLang : "en";
}

function readCurrentTheme(): Theme {
  if (typeof window === "undefined") return "default";
  const savedTheme = window.localStorage.getItem(themeStorageKey);
  return savedTheme === "morning" || savedTheme === "ink" || savedTheme === "forest" || savedTheme === "default" ? savedTheme : "default";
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

const themeOptions: Array<{ theme: Theme; labelKey: "themeDefault" | "themeMorning" | "themeInk" | "themeForest"; icon: ReactNode }> = [
  { theme: "default", labelKey: "themeDefault", icon: <Sparkles size={15} /> },
  { theme: "morning", labelKey: "themeMorning", icon: <Sun size={15} /> },
  { theme: "ink", labelKey: "themeInk", icon: <Moon size={15} /> },
  { theme: "forest", labelKey: "themeForest", icon: <Trees size={15} /> },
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

function template(text: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce((result, [key, value]) => result.split(`{${key}}`).join(String(value)), text);
}

function hskLevelLabel(level: string, lang: Lang) {
  const labels: Record<string, keyof typeof copy.zh> = {
    全部: "levelAll",
    一级: "level1",
    二级: "level2",
    三级: "level3",
    四级: "level4",
    五级: "level5",
    六级: "level6",
    高等: "levelAdvanced",
  };
  return copy[lang][labels[level] || "levelAll"] || level;
}

function pageRangeLabel(lang: Lang, page: number, pageCount: number, start: number, end: number, total: number) {
  const range = total ? `${start}-${end}` : "0";
  if (lang === "zh") return `第 ${page} / ${pageCount} 页 · ${range} / ${total}`;
  if (lang === "vi") return `Trang ${page} / ${pageCount} · ${range} / ${total}`;
  return `Page ${page} / ${pageCount} · ${range} / ${total}`;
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

function LanguageSwitcher({ lang, setLang, open, onOpenChange }: { lang: Lang; setLang: (lang: Lang) => void; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = copy[lang];
  return (
    <div className="language-picker compact">
      <button className="language-toggle" type="button" onClick={() => onOpenChange(!open)} aria-expanded={open}>
        <Globe2 size={17} />
        {t.langName}
        <ChevronDown className={open ? "open" : ""} size={16} />
      </button>
      {open && (
        <div className="header-menu language-menu">
          {languageOptions.map((option) => (
            <button
              key={option.lang}
              type="button"
              onClick={() => {
                setLang(option.lang);
                onOpenChange(false);
              }}
            >
              <span className={`lang-dot ${option.dot}`} />
              <span>{copy[option.lang].langName}</span>
              {lang === option.lang && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ThemeSwitcher({ lang, theme, setTheme, open, onOpenChange }: { lang: Lang; theme: Theme; setTheme: (theme: Theme) => void; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = copy[lang];
  const currentTheme = themeOptions.find((option) => option.theme === theme) || themeOptions[0];
  return (
    <div className="theme-picker compact">
      <button className="theme-toggle" type="button" onClick={() => onOpenChange(!open)} title={t.theme} aria-label={t.theme} aria-expanded={open}>
        {currentTheme.icon}
        <span>{t[currentTheme.labelKey]}</span>
        <ChevronDown className={open ? "open" : ""} size={15} />
      </button>
      {open && (
        <div className="header-menu theme-menu">
          {themeOptions.map((option) => (
            <button
              key={option.theme}
              data-theme-option={option.theme}
              type="button"
              onClick={() => {
                setTheme(option.theme);
                onOpenChange(false);
              }}
            >
              {option.icon}
              <span>{t[option.labelKey]}</span>
              {theme === option.theme && <Check size={16} />}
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

function currentModuleGroup(module: Module) {
  return moduleGroups.find((group) => group.modules.some((item) => item.id === module)) || moduleGroups[0];
}

function BrandBlock({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const shortSubtitle = lang === "zh" ? "中文学习工具" : lang === "en" ? "Chinese Learning Toolkit" : "Công cụ học tiếng Trung";
  return (
    <div className="brand-block">
      <h1>
        <span>{t.productName}</span>
        <small>{APP_VERSION.toLowerCase()}</small>
      </h1>
      <p title={t.subtitle}>{shortSubtitle}</p>
    </div>
  );
}

function HeaderSearch({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="search-box header-search">
      <Search size={17} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

function PrimaryNav({ lang, module, onNavigate }: { lang: Lang; module: Module; onNavigate: (module: Module) => void }) {
  const t = copy[lang];
  return (
    <nav className="primary-nav" aria-label="Primary learning navigation">
      {moduleGroups.map((group) => {
        const active = group.modules.some((item) => item.id === module);
        const firstModule = group.modules[0].id;
        return (
          <button key={String(group.labelKey)} className={active ? "active" : ""} type="button" onClick={() => onNavigate(firstModule)}>
            {moduleIcon(firstModule, 16)}
            {t[group.labelKey]}
          </button>
        );
      })}
    </nav>
  );
}

function SecondaryNav({ lang, module, onNavigate }: { lang: Lang; module: Module; onNavigate: (module: Module) => void }) {
  const t = copy[lang];
  const group = currentModuleGroup(module);
  const hints: Partial<Record<Module, string>> = {
    characters: t.charactersHint,
    dictionary: t.vocabularyHint,
    characterWords: t.characterWordsHint,
  };
  return (
    <nav className="secondary-nav" aria-label="Current module navigation">
      {group.modules.map((item) => {
        const hint = hints[item.id];
        return (
          <button
            key={item.id}
            className={module === item.id ? "active" : ""}
            type="button"
            onClick={() => onNavigate(item.id)}
            title={hint || t[item.labelKey]}
            aria-label={hint ? `${t[item.labelKey]}：${hint}` : t[item.labelKey]}
            data-tooltip={hint}
          >
            {moduleIcon(item.id, 15)}
            {t[item.labelKey]}
          </button>
        );
      })}
    </nav>
  );
}

function HeaderActions({ lang, setLang, theme, setTheme, onOpenAbout }: { lang: Lang; setLang: (lang: Lang) => void; theme: Theme; setTheme: (theme: Theme) => void; onOpenAbout: () => void }) {
  const [openMenu, setOpenMenu] = useState<HeaderMenu>(null);
  const t = copy[lang];
  return (
    <div className="global-actions">
      <a className="icon-action" href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" title={t.githubProject} aria-label={t.githubProject}>
        <Github size={17} />
        <span>GitHub</span>
      </a>
      <button className="icon-action" type="button" onClick={onOpenAbout} title={t.aboutProject} aria-label={t.aboutProject}>
        <Info size={17} />
        <span>About</span>
      </button>
      <LanguageSwitcher lang={lang} setLang={setLang} open={openMenu === "language"} onOpenChange={(open) => setOpenMenu(open ? "language" : null)} />
      <ThemeSwitcher lang={lang} theme={theme} setTheme={setTheme} open={openMenu === "theme"} onOpenChange={(open) => setOpenMenu(open ? "theme" : null)} />
    </div>
  );
}

function AboutProjectDialog({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const t = copy[lang];
  const covered = [
    t.pronunciation,
    t.characters,
    t.expression,
    t.review,
    t.dictionary,
    t.strokeAnimation,
    t.grammar,
    t.lessons,
  ];

  return (
    <div className="about-backdrop" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={onClose}>
      <section className="about-dialog" onClick={(event) => event.stopPropagation()}>
        <header>
          <div>
            <span className="panel-kicker">XinChao Chinese</span>
            <h2 id="about-title">{t.aboutTitle}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </header>
        <div className="about-dialog-body">
          <section>
            <h3>{t.aboutProjectTitle}</h3>
            <p>{t.aboutProjectBody}</p>
          </section>
          <section>
            <h3>{t.aboutWhyTitle}</h3>
            <p>{t.aboutWhyBody}</p>
          </section>
          <section>
            <h3>{t.aboutCoversTitle}</h3>
            <div className="about-chip-list">
              {covered.map((item) => <span key={item}>{item}</span>)}
            </div>
          </section>
          <section>
            <h3>{t.aboutOpenSourceTitle}</h3>
            <p>{t.aboutOpenSourceBody}</p>
          </section>
          <section>
            <h3>{t.aboutAuthorTitle}</h3>
            <p>{t.aboutAuthorBody}</p>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">{t.aboutGithubLink}</a>
          </section>
        </div>
      </section>
    </div>
  );
}

function PinyinCard({ item, selected, lang, status, onSelect }: { item: SoundItem; selected: boolean; lang: Lang; status: Status; onSelect: (item: SoundItem) => void }) {
  return (
    <button className={["sound-card", `status-${status}`, selected ? "active" : ""].join(" ")} type="button" onClick={() => onSelect(item)}>
      <span className="status-dot" aria-label={statusLabels[status][lang]} title={statusLabels[status][lang]} />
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

function SoundAlphabetPanel({ title, subtitle, groups, items, selectedSound, lang, learningStore, onSelect }: { title: string; subtitle: string; groups: SoundTeachingGroup[]; items: SoundItem[]; selectedSound: SoundItem; lang: Lang; learningStore: LearningStore; onSelect: (item: SoundItem) => void }) {
  const itemById = new Map(items.map((item) => [item.id, item]));
  const visibleGroups = groups
    .map((group) => ({ ...group, items: group.ids.map((id) => itemById.get(id)).filter(Boolean) as SoundItem[] }))
    .filter((group) => group.items.length > 0);
  return (
    <section className="alphabet-panel">
      <div className="section-heading alphabet-heading">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="alphabet-board">
        {visibleGroups.map((group) => (
          <div className="alphabet-row" key={`${title}-${group.label.zh}`}>
            <span className="alphabet-row-label">{group.label[lang]}</span>
            <div className="alphabet-cells">
              {group.items.map((item) => {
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

function HskLevelTabs({ lang, manifest, selectedLevel, setSelectedLevel, countsByLevel }: { lang: Lang; manifest: DictionaryManifest | null; selectedLevel: string; setSelectedLevel: (level: string) => void; countsByLevel?: Record<string, number> }) {
  const levels = ["全部", ...(manifest?.levels.map((item) => item.level) || ["一级", "二级", "三级", "四级", "五级", "六级", "高等"])];
  return (
    <div className="category-row level-tabs">
      {levels.map((item) => (
        <button key={item} className={selectedLevel === item ? "active" : ""} type="button" onClick={() => setSelectedLevel(item)}>
          {hskLevelLabel(item, lang)}{item !== "全部" ? ` ${countsByLevel?.[item] ?? manifest?.levels.find((levelItem) => levelItem.level === item)?.count ?? ""}` : ""}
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
  const t = copy[lang];

  return (
    <section className={compact ? "stroke-panel compact-stroke-panel" : "stroke-panel"}>
      <div className="stroke-panel-header">
        <div>
          <span className="panel-kicker">{t.strokeLabel}</span>
        </div>
        <span className={`stroke-state ${quizState}`}>{stateLabel}</span>
      </div>
      <div className="writer-box" ref={targetRef} aria-label={`Stroke order practice for ${hanzi}`} />
      {loadError && <p className="stroke-error">{t.strokeLoadError}</p>}
      <div className="stroke-actions">
        <button type="button" onClick={animate}><Play size={15} />{compact ? t.strokeAnimationShort : t.strokeAnimation}</button>
        <button type="button" onClick={startQuiz}><PenLine size={15} />{compact ? t.tracingPracticeShort : t.tracingPractice}</button>
        <button type="button" onClick={reset}><RotateCcw size={15} />{t.reset}</button>
      </div>
      <p className="stroke-feedback">{template(compact ? t.strokeFeedbackCompact : t.strokeFeedback, { count: mistakes })}</p>
    </section>
  );
}

function MultiStrokePanel({ text, lang }: { text: string; lang: Lang }) {
  const chars = hanziChars(text);
  const t = copy[lang];
  if (!chars.length) return null;
  return (
    <section className="multi-stroke-panel">
      <div className="compact-section-title">
        <strong>{t.strokeLabel}</strong>
        <span>{chars.length}</span>
      </div>
      <div className="multi-stroke-grid">
        {chars.map((char) => <HanziStrokePanel key={char} character={char} lang={lang} compact />)}
      </div>
    </section>
  );
}

function CharactersPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus, enrichmentById, summary }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; enrichmentById: Record<string, DictionaryEnrichment>; summary?: ReactNode }) {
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
  const activeEnrichment = activeEntry ? enrichmentById[activeEntry.id] : undefined;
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
      <HskLevelTabs lang={lang} manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>{pageRangeLabel(lang, safePage, pageCount, pageStart + 1, pageStart + visibleCharacters.length, characterEntries.length)}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label={t.firstPage}><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>{t.previousPage}</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>{t.nextPage}</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label={t.lastPage}><SkipForward size={15} /></button>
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
                  <p>{hskLevelLabel(item.hskLevel, lang)} · {item.partOfSpeech || t.characterEntry}</p>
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
              <p><strong>{activeEntry.pinyin}</strong> · {activeEntry.partOfSpeech || t.partOfSpeechUnknown}</p>
            </div>
            <span className={`status-pill ${normalizeStatus(selectedStatus)}`}>{statusLabels[normalizeStatus(selectedStatus)][lang]}</span>
          </div>
          <HanziStrokePanel character={activeEntry.cleanEntry} lang={lang} />
          <div className="compact-meta-grid">
            <div><span>HSK</span><strong>{activeEntry.hskLevel}</strong></div>
            <div><span>{t.order}</span><strong>{activeEntry.order}</strong></div>
            <div><span>{t.entryShape}</span><strong>{displayDictionaryShape(activeEntry)}</strong></div>
          </div>
          <EnrichmentPanel lang={lang} enrichment={activeEnrichment} />
          <ComponentRelationMiniGraph entry={activeEntry} enrichment={activeEnrichment} lang={lang} />
          <button className="primary-action" type="button" onClick={() => void playPinyinAudio({ audioKey: activeEntry.pinyin, fallbackText: activeEntry.cleanEntry })}><Volume2 size={17} />{t.playAudio}</button>
          <div className="detail-action-grid detail-status-grid">
            <button type="button" onClick={() => onSetStatus(selectedKey, "mastered")}><CheckCircle2 size={16} />{t.markMastered}</button>
            <button type="button" onClick={() => onSetStatus(selectedKey, "difficult")}><Flag size={16} />{t.markHard}</button>
          </div>
          <button className="secondary-learning-action" type="button" onClick={() => onSetStatus(selectedKey, "learning")}><BookOpen size={16} />{t.markLearning}</button>
          <div className="compact-section">
            <div className="compact-section-title">
              <strong>{t.relatedWords}</strong>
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
                : <button type="button">{t.noRelatedWords}</button>}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

type GraphNode = {
  id: string;
  label: string;
  sublabel?: string;
  kind: "center" | "group" | "word";
  x: number;
  y: number;
  word?: HskDictionaryEntry;
  count?: number;
  level?: string;
};

type GraphNodePosition = {
  x: number;
  y: number;
};

function groupWordsByLevel(words: HskDictionaryEntry[]) {
  const groups = new Map<string, HskDictionaryEntry[]>();
  words.forEach((word) => {
    const group = groups.get(word.hskLevel) || [];
    group.push(word);
    groups.set(word.hskLevel, group);
  });
  return Array.from(groups.entries()).sort((a, b) => hskLevelOrder(a[0]) - hskLevelOrder(b[0]));
}

function hskLevelOrder(level: string) {
  return hskLevelKeys.indexOf(level) === -1 ? 999 : hskLevelKeys.indexOf(level);
}

function createGraphNodes(character: string, words: HskDictionaryEntry[], expandedLevel: string | null): GraphNode[] {
  const centerX = 360;
  const centerY = 260;
  const levelGroups = groupWordsByLevel(words);
  const nodes: GraphNode[] = [{ id: `char:${character}`, label: character || "-", kind: "center", x: centerX, y: centerY, count: words.length }];
  const ringRadius = 180;
  levelGroups.forEach(([level, levelWords], index) => {
    const angle = (Math.PI * 2 * index) / Math.max(levelGroups.length, 1) - Math.PI / 2;
    nodes.push({
      id: `level:${level}`,
      label: level,
      sublabel: `${levelWords.length} 词`,
      kind: "group",
      x: centerX + Math.cos(angle) * ringRadius,
      y: centerY + Math.sin(angle) * ringRadius,
      count: levelWords.length,
      level,
    });
  });
  if (expandedLevel) {
    const expandedWords = levelGroups.find(([level]) => level === expandedLevel)?.[1] || [];
    const visibleWords = expandedWords.slice(0, 48);
    const wordRadius = 270;
    visibleWords.forEach((word, index) => {
      const angle = (Math.PI * 2 * index) / Math.max(visibleWords.length, 1) - Math.PI / 2;
      nodes.push({
        id: `word:${word.id}`,
        label: word.cleanEntry,
        sublabel: word.pinyin,
        kind: "word",
        x: centerX + Math.cos(angle) * wordRadius,
        y: centerY + Math.sin(angle) * wordRadius,
        word,
        level: word.hskLevel,
      });
    });
  }
  return nodes;
}

function CharacterGraphCard({ character, words, lang, onOpen }: { character: string; words: HskDictionaryEntry[]; lang: Lang; onOpen: () => void }) {
  const levelGroups = groupWordsByLevel(words);
  const text = {
    kicker: lang === "zh" ? "关系图谱" : "Word Network",
    title: lang === "zh" ? `${character || "-"} 的词语网络` : `HSK word network for ${character || "-"}`,
    description: lang === "zh" ? "从当前汉字出发，按 HSK 等级展开关联词。" : "Start from this character and expand related words by HSK level.",
    related: lang === "zh" ? "关联词" : "related words",
    levels: lang === "zh" ? `${levelGroups.length} 个等级` : `${levelGroups.length} levels`,
    open: lang === "zh" ? "打开图谱" : "Open Network",
  };
  return (
    <section className="graph-entry-card">
      <div>
        <span className="panel-kicker">{text.kicker}</span>
        <h4>{text.title}</h4>
        <p>{text.description}</p>
      </div>
      <div className="graph-entry-stats">
        <strong>{words.length}</strong>
        <span>{text.related}</span>
        <em>{text.levels}</em>
      </div>
      <button type="button" onClick={onOpen}><Target size={16} />{text.open}</button>
    </section>
  );
}

function CharacterGraphModal({ character, words, lang, open, onClose }: { character: string; words: HskDictionaryEntry[]; lang: Lang; open: boolean; onClose: () => void }) {
  const [expandedLevel, setExpandedLevel] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<HskDictionaryEntry | null>(null);
  const [wordPage, setWordPage] = useState(1);
  const [nodePositions, setNodePositions] = useState<Record<string, GraphNodePosition>>({});
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragOffsetRef = useRef<GraphNodePosition>({ x: 0, y: 0 });
  const dragMovedRef = useRef(false);
  const levelGroups = useMemo(() => groupWordsByLevel(words), [words]);
  const baseNodes = useMemo(() => createGraphNodes(character, words, expandedLevel), [character, expandedLevel, words]);
  const nodes = useMemo(
    () => baseNodes.map((node) => {
      const moved = nodePositions[node.id];
      return moved ? { ...node, x: moved.x, y: moved.y } : node;
    }),
    [baseNodes, nodePositions],
  );
  const centerNode = nodes.find((node) => node.kind === "center") || { x: 360, y: 260 };
  const expandedWords = expandedLevel ? levelGroups.find(([level]) => level === expandedLevel)?.[1] || [] : [];
  const selected = selectedWord || expandedWords[0] || words[0] || null;
  const graphWords = expandedWords.length ? expandedWords : words;
  const wordPageCount = Math.max(1, Math.ceil(graphWords.length / GRAPH_WORD_PAGE_SIZE));
  const safeWordPage = Math.min(wordPage, wordPageCount);
  const wordPageStart = (safeWordPage - 1) * GRAPH_WORD_PAGE_SIZE;
  const visibleGraphWords = graphWords.slice(wordPageStart, wordPageStart + GRAPH_WORD_PAGE_SIZE);

  useEffect(() => {
    if (!open) return;
    setExpandedLevel(levelGroups[0]?.[0] || null);
    setSelectedWord(null);
    setWordPage(1);
    setNodePositions({});
  }, [character, levelGroups, open]);

  useEffect(() => {
    setWordPage(1);
    setDraggingNodeId(null);
  }, [expandedLevel]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;
  const text = {
    graph: lang === "zh" ? "关系图谱" : "Word Network",
    modalTitle: lang === "zh" ? `${character} 的 HSK 词语网络` : `HSK word network for ${character}`,
    modalDescription: lang === "zh" ? `${words.length} 个词语包含这个汉字。先按等级聚合，点击等级展开词语节点。` : `${words.length} words contain this character. Start with HSK levels, then open a level to explore word nodes.`,
    export: lang === "zh" ? "导出图谱为 PNG" : "Export network as PNG",
    close: lang === "zh" ? "关闭图谱" : "Close network",
    canvas: lang === "zh" ? `${character} 关系图谱画布` : `${character} word network canvas`,
    word: lang === "zh" ? "词语" : "word",
    index: lang === "zh" ? "序号" : "Index",
    components: lang === "zh" ? "拆字" : "Components",
    playAudio: lang === "zh" ? "播放音频" : "Play audio",
    levelWords: lang === "zh" ? "词语" : "words",
    relatedWords: lang === "zh" ? "关联词语" : "Related words",
    page: lang === "zh" ? "第" : "Page",
    of: lang === "zh" ? "/" : "of",
    firstPage: lang === "zh" ? "第一页" : "First page",
    previousPage: lang === "zh" ? "上一页" : "Previous",
    nextPage: lang === "zh" ? "下一页" : "Next",
    lastPage: lang === "zh" ? "最后一页" : "Last page",
    fullListHint: lang === "zh" ? "画布保留重点节点，完整关联词可在这里翻页浏览。" : "The canvas keeps the key nodes; browse the full related-word list here.",
  };

  const pointFromEvent = (event: PointerEvent) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const transformed = point.matrixTransform(matrix.inverse());
    return {
      x: Math.min(670, Math.max(50, transformed.x)),
      y: Math.min(470, Math.max(50, transformed.y)),
    };
  };

  const beginNodeDrag = (event: PointerEvent<SVGGElement>, node: GraphNode) => {
    if (event.button !== 0) return;
    const point = pointFromEvent(event);
    if (!point) return;
    dragOffsetRef.current = { x: point.x - node.x, y: point.y - node.y };
    dragMovedRef.current = false;
    setDraggingNodeId(node.id);
  };

  const moveNode = (event: PointerEvent<SVGSVGElement>) => {
    if (!draggingNodeId) return;
    const point = pointFromEvent(event);
    if (!point) return;
    const next = {
      x: Math.min(670, Math.max(50, point.x - dragOffsetRef.current.x)),
      y: Math.min(470, Math.max(50, point.y - dragOffsetRef.current.y)),
    };
    setNodePositions((current) => {
      const previous = current[draggingNodeId];
      if (!previous || Math.abs(previous.x - next.x) > 1 || Math.abs(previous.y - next.y) > 1) {
        dragMovedRef.current = true;
      }
      return { ...current, [draggingNodeId]: next };
    });
  };

  const endNodeDrag = () => {
    setDraggingNodeId(null);
  };

  const exportGraphImage = () => {
    if (typeof document === "undefined") return;
    const scale = 2;
    const width = 1200;
    const height = 860;
    const titleHeight = 58;
    const padding = 42;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.scale(scale, scale);
    context.fillStyle = "#fbfdff";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = "#eef2f7";
    context.lineWidth = 1;
    for (let x = 0; x <= width; x += 32) {
      context.beginPath();
      context.moveTo(x, titleHeight);
      context.lineTo(x, height);
      context.stroke();
    }
    for (let y = titleHeight; y <= height; y += 32) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }

    const roundRect = (x: number, y: number, w: number, h: number, radius: number) => {
      context.beginPath();
      context.moveTo(x + radius, y);
      context.lineTo(x + w - radius, y);
      context.quadraticCurveTo(x + w, y, x + w, y + radius);
      context.lineTo(x + w, y + h - radius);
      context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      context.lineTo(x + radius, y + h);
      context.quadraticCurveTo(x, y + h, x, y + h - radius);
      context.lineTo(x, y + radius);
      context.quadraticCurveTo(x, y, x + radius, y);
      context.closePath();
    };

    const nodeSize = (node: GraphNode) => {
      if (node.kind === "center") return { width: 72, height: 72, radius: 36 };
      return { width: 104, height: 46, radius: 23 };
    };
    const graphBounds = nodes.reduce(
      (bounds, node) => {
        const size = nodeSize(node);
        return {
          minX: Math.min(bounds.minX, node.x - size.width / 2),
          minY: Math.min(bounds.minY, node.y - size.height / 2),
          maxX: Math.max(bounds.maxX, node.x + size.width / 2),
          maxY: Math.max(bounds.maxY, node.y + size.height / 2),
        };
      },
      { minX: Number.POSITIVE_INFINITY, minY: Number.POSITIVE_INFINITY, maxX: Number.NEGATIVE_INFINITY, maxY: Number.NEGATIVE_INFINITY },
    );
    const graphWidth = graphBounds.maxX - graphBounds.minX || 1;
    const graphHeight = graphBounds.maxY - graphBounds.minY || 1;
    const targetWidth = width - padding * 2;
    const targetHeight = height - titleHeight - padding * 2;
    const fitScale = Math.min(targetWidth / graphWidth, targetHeight / graphHeight);
    const offsetX = padding + (targetWidth - graphWidth * fitScale) / 2 - graphBounds.minX * fitScale;
    const offsetY = titleHeight + padding + (targetHeight - graphHeight * fitScale) / 2 - graphBounds.minY * fitScale;
    const project = (point: GraphNodePosition) => ({
      x: point.x * fitScale + offsetX,
      y: point.y * fitScale + offsetY,
    });
    const projectedCenter = project(centerNode);

    context.fillStyle = "#344050";
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.font = "700 20px Inter, system-ui, sans-serif";
    context.fillText(`XinChao Chinese · ${character} ${text.graph}`, padding, 34);
    context.fillStyle = "#667085";
    context.font = "700 12px Inter, system-ui, sans-serif";
    context.fillText(lang === "zh" ? `${words.length} 个 HSK 词语 · 当前展开 ${expandedLevel || "全部"}` : `${words.length} HSK words · Current level ${expandedLevel || "All"}`, padding, 52);

    context.lineWidth = 2;
    nodes.filter((node) => node.kind !== "center").forEach((node) => {
      const projectedNode = project(node);
      context.beginPath();
      context.moveTo(projectedCenter.x, projectedCenter.y);
      context.lineTo(projectedNode.x, projectedNode.y);
      context.strokeStyle = node.kind === "group" ? "#8b5cf6" : "#94a3b8";
      context.setLineDash(node.kind === "group" ? [6, 5] : []);
      context.stroke();
    });
    context.setLineDash([]);

    nodes.forEach((node) => {
      const isCenter = node.kind === "center";
      const projectedNode = project(node);
      const size = nodeSize(node);
      const w = size.width * fitScale;
      const h = size.height * fitScale;
      const x = projectedNode.x - w / 2;
      const y = projectedNode.y - h / 2;
      const active = expandedLevel === node.level;
      context.lineWidth = isCenter ? 2.5 : 2;
      context.fillStyle = isCenter || active ? "#f5f3ff" : node.kind === "group" ? "#f0fdf4" : "#eff6ff";
      context.strokeStyle = isCenter || active ? "#8b5cf6" : node.kind === "group" ? "#22c55e" : "#60a5fa";
      if (isCenter) {
        context.beginPath();
        context.arc(projectedNode.x, projectedNode.y, size.radius * fitScale, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      } else {
        roundRect(x, y, w, h, Math.min(24, h / 2));
        context.fill();
        context.stroke();
      }
      context.fillStyle = isCenter || active ? "#4c1d95" : node.kind === "group" ? "#166534" : "#1d4ed8";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = isCenter ? `${Math.max(22, 30 * fitScale)}px Inter, system-ui, sans-serif` : `700 ${Math.max(12, 16 * fitScale)}px Inter, system-ui, sans-serif`;
      context.fillText(node.label, projectedNode.x, projectedNode.y - (node.sublabel ? 7 * fitScale : 0), w - 12);
      if (node.sublabel) {
        context.fillStyle = "#667085";
        context.font = `700 ${Math.max(9, 10 * fitScale)}px Inter, system-ui, sans-serif`;
        context.fillText(node.sublabel, projectedNode.x, projectedNode.y + 13 * fitScale, w - 12);
      }
    });

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `xinchao-${character || "character"}-graph.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }, "image/png");
  };

  const modal = (
    <div className="graph-modal-backdrop" role="dialog" aria-modal="true" aria-label={`${character} ${text.graph}`} onClick={onClose}>
      <section className="graph-modal" onClick={(event) => event.stopPropagation()}>
        <header className="graph-modal-header">
          <div>
            <span className="panel-kicker">{text.graph}</span>
            <h3>{text.modalTitle}</h3>
            <p>{text.modalDescription}</p>
          </div>
          <div className="graph-modal-actions">
            <button type="button" onClick={exportGraphImage} aria-label={text.export}><Download size={17} /></button>
            <button type="button" onClick={onClose} aria-label={text.close}><X size={18} /></button>
          </div>
        </header>

        <div className="graph-modal-body">
          <div className="graph-canvas">
            <svg
              ref={svgRef}
              viewBox="0 0 720 520"
              role="img"
              aria-label={text.canvas}
              onPointerMove={moveNode}
              onPointerUp={endNodeDrag}
              onPointerLeave={endNodeDrag}
            >
              {nodes.filter((node) => node.kind !== "center").map((node) => (
                <line
                  key={`edge-${node.id}`}
                  x1={centerNode.x}
                  y1={centerNode.y}
                  x2={node.x}
                  y2={node.y}
                  className={node.kind === "group" ? "graph-edge group-edge" : "graph-edge word-edge"}
                />
              ))}
              {nodes.map((node) => (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`} onPointerDown={(event) => beginNodeDrag(event, node)}>
                  <foreignObject x={node.kind === "center" ? -44 : -62} y={node.kind === "center" ? -44 : -28} width={node.kind === "center" ? 88 : 124} height={node.kind === "center" ? 88 : 56}>
                    <button
                      className={`graph-node ${node.kind} ${expandedLevel === node.level ? "active" : ""} ${draggingNodeId === node.id ? "dragging" : ""}`}
                      type="button"
                      onClick={() => {
                        if (dragMovedRef.current) {
                          dragMovedRef.current = false;
                          return;
                        }
                        if (node.kind === "group") {
                          setExpandedLevel(node.level || null);
                          setSelectedWord(null);
                        }
                        if (node.kind === "word" && node.word) setSelectedWord(node.word);
                      }}
                    >
                      <span>{node.label}</span>
                      {node.sublabel && <small>{node.sublabel}</small>}
                    </button>
                  </foreignObject>
                </g>
              ))}
            </svg>
          </div>

          <aside className="graph-side-panel">
            <div className="graph-level-tabs">
              {levelGroups.map(([level, levelWords]) => (
                <button key={level} className={expandedLevel === level ? "active" : ""} type="button" onClick={() => { setExpandedLevel(level); setSelectedWord(null); setWordPage(1); }}>
                  {level}<span>{levelWords.length}</span>
                </button>
              ))}
            </div>
            {selected && (
              <div className="graph-word-detail">
                <span className="panel-kicker">{selected.hskLevel} · {selected.partOfSpeech || text.word}</span>
                <h4>{selected.entry}</h4>
                <p>{selected.pinyin}</p>
                <div className="compact-meta-grid">
                  <div><span>HSK</span><strong>{selected.hskLevel}</strong></div>
                  <div><span>{text.index}</span><strong>{selected.order}</strong></div>
                  <div><span>{text.components}</span><strong>{hanziChars(selected.cleanEntry).join(" + ")}</strong></div>
                </div>
                <button className="primary-action" type="button" onClick={() => void playPinyinAudio({ audioKey: selected.pinyin, fallbackText: selected.cleanEntry, allowFinalFallback: true })}>
                  <Volume2 size={17} />{text.playAudio}
                </button>
              </div>
            )}
            <div className="graph-word-list">
              <strong>{expandedLevel ? `${expandedLevel} ${text.levelWords}` : text.relatedWords}</strong>
              {graphWords.length > GRAPH_WORD_PAGE_SIZE && (
                <div className="graph-word-pagination">
                  <span>{lang === "zh" ? `第 ${safeWordPage} / ${wordPageCount} 页` : `${text.page} ${safeWordPage} ${text.of} ${wordPageCount}`} · {wordPageStart + 1}-{wordPageStart + visibleGraphWords.length} / {graphWords.length}</span>
                  <div>
                    <button type="button" onClick={() => setWordPage(1)} disabled={safeWordPage === 1} aria-label={text.firstPage}><SkipBack size={14} /></button>
                    <button type="button" onClick={() => setWordPage((current) => Math.max(1, current - 1))} disabled={safeWordPage === 1}>{text.previousPage}</button>
                    <button type="button" onClick={() => setWordPage((current) => Math.min(wordPageCount, current + 1))} disabled={safeWordPage === wordPageCount}>{text.nextPage}</button>
                    <button type="button" onClick={() => setWordPage(wordPageCount)} disabled={safeWordPage === wordPageCount} aria-label={text.lastPage}><SkipForward size={14} /></button>
                  </div>
                </div>
              )}
              <div>
                {visibleGraphWords.map((word) => (
                  <button key={word.id} className={selected?.id === word.id ? "active" : ""} type="button" onClick={() => setSelectedWord(word)}>
                    <span>{word.entry}</span>
                    <small>{word.pinyin}</small>
                  </button>
                ))}
              </div>
              {graphWords.length > GRAPH_WORD_PAGE_SIZE && <p>{text.fullListHint}</p>}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );

  return typeof document === "undefined" ? modal : createPortal(modal, document.body);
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
  const [graphOpen, setGraphOpen] = useState(false);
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
      <HskLevelTabs lang={lang} manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>{pageRangeLabel(lang, safePage, pageCount, pageStart + 1, pageStart + visibleCharacters.length, charactersFromEntries.length)}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label={t.firstPage}><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>{t.previousPage}</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>{t.nextPage}</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label={t.lastPage}><SkipForward size={15} /></button>
            </div>
          </div>
          <div className="learning-grid character-entry-grid">
            {visibleCharacters.map((item) => (
              <button key={item.character} className={activeCharacter === item.character ? "character-card active" : "character-card"} type="button" onClick={() => setSelected(item.character)}>
                <strong>{item.character}</strong>
                <span>{template(t.wordCount, { count: item.count })}</span>
              </button>
            ))}
          </div>
        </div>
        <aside className="learning-detail">
          {summary}
          <span className="panel-kicker">{t.characterWords}</span>
          <h3 className="big-character">{activeCharacter || "-"}</h3>
          <p>{template(t.hskWordsContain, { count: relatedWords.length })}</p>
          {relatedWords.length > RELATED_WORD_PAGE_SIZE && (
            <div className="pagination-bar compact-pagination">
              <span>{pageRangeLabel(lang, safeRelatedPage, relatedPageCount, relatedPageStart + 1, relatedPageStart + visibleRelatedWords.length, relatedWords.length)}</span>
              <div>
                <button type="button" onClick={() => setRelatedPage(1)} disabled={safeRelatedPage === 1} aria-label={t.firstPage}><SkipBack size={14} /></button>
                <button type="button" onClick={() => setRelatedPage((current) => Math.max(1, current - 1))} disabled={safeRelatedPage === 1}>{t.previousPage}</button>
                <button type="button" onClick={() => setRelatedPage((current) => Math.min(relatedPageCount, current + 1))} disabled={safeRelatedPage === relatedPageCount}>{t.nextPage}</button>
                <button type="button" onClick={() => setRelatedPage(relatedPageCount)} disabled={safeRelatedPage === relatedPageCount} aria-label={t.lastPage}><SkipForward size={14} /></button>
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
          <CharacterGraphCard character={activeCharacter} words={relatedWords} lang={lang} onOpen={() => setGraphOpen(true)} />
          <CharacterGraphModal character={activeCharacter} words={relatedWords} lang={lang} open={graphOpen} onClose={() => setGraphOpen(false)} />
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

function decompositionLabel(value?: string) {
  if (!value) return "";
  return value
    .replace(/？/g, "?")
    .replace(/⿰/g, "左右 ")
    .replace(/⿱/g, "上下 ")
    .replace(/⿲/g, "左中右 ")
    .replace(/⿳/g, "上中下 ")
    .replace(/⿴/g, "全包围 ")
    .replace(/⿵/g, "上三包围 ")
    .replace(/⿶/g, "下三包围 ")
    .replace(/⿷/g, "左三包围 ")
    .replace(/⿸/g, "左上包围 ")
    .replace(/⿹/g, "右上包围 ")
    .replace(/⿺/g, "左下包围 ")
    .replace(/⿻/g, "穿插 ")
    .replace(/\s+/g, " ")
    .trim();
}

function EnrichmentPanel({ lang, enrichment }: { lang: Lang; enrichment?: DictionaryEnrichment }) {
  const t = copy[lang];
  const hasMeaning = !!enrichment?.english?.length;
  const hasMeta = !!(enrichment?.traditional || enrichment?.classifiers?.length || enrichment?.strokeCount || enrichment?.radical || enrichment?.structure || enrichment?.components?.length || enrichment?.decomposition);
  const hasExamples = !!enrichment?.examples?.length;
  if (!hasMeaning && !hasMeta && !hasExamples) return null;

  return (
    <section className="enrichment-panel">
      {hasMeaning && (
        <div className="enrichment-block">
          <span>{t.englishDefinition}</span>
          <div className="definition-list">
            {enrichment.english!.map((meaning) => <p key={meaning}>{meaning}</p>)}
          </div>
        </div>
      )}
      {hasMeta && (
        <div className="enrichment-meta-grid">
          {enrichment.traditional && <div><span>{t.traditionalForm}</span><strong>{enrichment.traditional}</strong></div>}
          {enrichment.classifiers?.length ? <div><span>{t.classifiers}</span><strong>{enrichment.classifiers.join(" / ")}</strong></div> : null}
          {enrichment.strokeCount && <div><span>{t.strokeCount}</span><strong>{enrichment.strokeCount}</strong></div>}
          {enrichment.radical && <div><span>{t.radical}</span><strong>{enrichment.radical}</strong></div>}
          {enrichment.structure && <div><span>{t.structure}</span><strong>{enrichment.structure}</strong></div>}
          {enrichment.components?.length ? (
            <div className="components-meta-cell">
              <span>{t.components}</span>
              <strong>{enrichment.components.join(" ")}</strong>
            </div>
          ) : null}
          {enrichment.decomposition && <div><span>{t.decomposition}</span><strong>{decompositionLabel(enrichment.decomposition)}</strong></div>}
        </div>
      )}
      {hasExamples && (
        <div className="enrichment-block">
          <span>{t.examples}</span>
          <div className="example-list">
            {enrichment.examples!.map((example) => (
              <div key={`${example.zh}-${example.en}`} className="example-item">
                <strong>{example.zh}</strong>
                {example.pinyin && <small>{example.pinyin}</small>}
                <p>{example.en}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function ComponentRelationMiniGraph({ entry, enrichment, lang }: { entry: HskDictionaryEntry; enrichment?: DictionaryEnrichment; lang: Lang }) {
  const t = copy[lang];
  const components = enrichment?.components || [];
  if (entry.type !== "character" || !components.length) return null;
  return (
    <section className="component-graph-mini" aria-label={`${entry.cleanEntry} ${t.components}`}>
      <div className="compact-section-title">
        <strong>{t.components}</strong>
        <span>{components.length}</span>
      </div>
      <div className="component-graph-body">
        <div className="component-center-node">{entry.cleanEntry}</div>
        <div className="component-node-list">
          {components.map((component) => (
            <span key={component} className="component-node">{component}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function DictionaryPage({ lang, query, entries, manifest, loading, selectedLevel, setSelectedLevel, learningStore, onSetStatus, enrichmentById, summary }: { lang: Lang; query: string; entries: HskDictionaryEntry[]; manifest: DictionaryManifest | null; loading: boolean; selectedLevel: string; setSelectedLevel: (level: string) => void; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; enrichmentById: Record<string, DictionaryEnrichment>; summary?: ReactNode }) {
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
  const activeEnrichment = activeEntry ? enrichmentById[activeEntry.id] : undefined;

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
      <HskLevelTabs lang={lang} manifest={manifest} selectedLevel={selectedLevel} setSelectedLevel={setSelectedLevel} countsByLevel={levelCounts} />
      <div className="learning-layout">
        <div className="dictionary-list-panel">
          <div className="pagination-bar">
            <span>{pageRangeLabel(lang, safePage, pageCount, pageStart + 1, pageStart + visibleEntries.length, filteredEntries.length)}</span>
            <div>
              <button type="button" onClick={() => setPage(1)} disabled={safePage === 1} aria-label={t.firstPage}><SkipBack size={15} /></button>
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>{t.previousPage}</button>
              <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage === pageCount}>{t.nextPage}</button>
              <button type="button" onClick={() => setPage(pageCount)} disabled={safePage === pageCount} aria-label={t.lastPage}><SkipForward size={15} /></button>
            </div>
          </div>
          <div className="learning-grid dictionary-grid">
            {visibleEntries.map((entry) => {
              const itemStatus = statusForKey(learningStore, statusKey("dictionary", entry.id), entry.status);
              return (
                <button key={entry.id} className={activeEntry.id === entry.id ? "learning-card active" : "learning-card"} type="button" onClick={() => setSelected(entry)}>
                  <span>{entry.entry}</span>
                  <strong>{entry.pinyin}</strong>
                  <p>{hskLevelLabel(entry.hskLevel, lang)} · {entry.partOfSpeech || t.wordEntry}</p>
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
              <span className="panel-kicker">{hskLevelLabel(activeEntry.hskLevel, lang)} · {t.vocabulary}</span>
              <h3>{activeEntry.entry}</h3>
              <p><strong>{activeEntry.pinyin}</strong> · {activeEntry.partOfSpeech || t.partOfSpeechUnknown}</p>
            </div>
            <span className={`status-pill ${normalizeStatus(selectedStatus)}`}>{statusLabels[normalizeStatus(selectedStatus)][lang]}</span>
          </div>
          <MultiStrokePanel text={activeEntry.cleanEntry} lang={lang} />
          <div className="compact-meta-grid">
            <div><span>HSK</span><strong>{activeEntry.hskLevel}</strong></div>
            <div><span>{t.order}</span><strong>{activeEntry.order}</strong></div>
            <div><span>{t.partOfSpeech}</span><strong>{activeEntry.partOfSpeech || t.wordEntry}</strong></div>
          </div>
          <EnrichmentPanel lang={lang} enrichment={activeEnrichment} />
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
        zh: "进入发音训练",
        en: "Move into pronunciation practice",
        vi: "Move into pronunciation practice",
      },
      description: {
        zh: "你的易错内容比较多，先用相似音对比、声调和音变规则做发音复盘，比继续堆新词更有效。",
        en: "You have several difficult items. Review pronunciation through similar sound comparison, tones, and sound change rules before adding more vocabulary.",
        vi: "You have several difficult items. Review pronunciation through similar sound comparison, tones, and sound change rules before adding more vocabulary.",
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
    ...soundChangeRules.map((item) => learningStatusForKey(learningStore, statusKey("sound-change", item.id), item.status)),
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
        detail: localizedText(item.summary, lang === "zh" ? "zh" : "en"),
        status: record.status,
        updatedAt: record.updatedAt,
        nextReviewAt: record.nextReviewAt,
        reviewCount: record.reviewCount,
        mistakeCount: record.mistakeCount,
      };
    }),
    ...soundChangeRules.map((item) => {
      const key = statusKey("sound-change", item.id);
      const record = learningRecordForKey(learningStore, key, item.status);
      const pronunciationLang: PronunciationLang = lang === "zh" ? "zh" : "en";
      return {
        key,
        module: "confusingSounds" as Module,
        title: localizedText(item.title, pronunciationLang),
        detail: localizedText(item.summary, pronunciationLang),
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
  const [lang, setLang] = useState<Lang>(() => readCurrentLang());
  const [theme, setTheme] = useState<Theme>(() => readCurrentTheme());
  const [aboutOpen, setAboutOpen] = useState(false);
  const [selectedSound, setSelectedSound] = useState<SoundItem>(initials[1]);
  const [selectedSyllable, setSelectedSyllable] = useState<Syllable | null>(null);
  const [hoverCell, setHoverCell] = useState<{ initial: string; final: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [learningStore, setLearningStore] = useState<LearningStore>(() => readLearningStore());
  const [dictionaryManifest, setDictionaryManifest] = useState<DictionaryManifest | null>(null);
  const [dictionaryByLevel, setDictionaryByLevel] = useState<Record<string, HskDictionaryEntry[]>>({});
  const [dictionaryEnrichment, setDictionaryEnrichment] = useState<Record<string, DictionaryEnrichment>>({});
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
    window.localStorage.setItem(languageStorageKey, lang);
  }, [lang]);

  useEffect(() => {
    window.localStorage.setItem(themeStorageKey, theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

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
    if (!usesDictionaryData || Object.keys(dictionaryEnrichment).length) return;
    fetch("/data/hsk-enrichment/index.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load HSK enrichment: ${response.status}`);
        return response.json() as Promise<DictionaryEnrichmentPayload>;
      })
      .then((payload) => setDictionaryEnrichment(payload.entries || {}))
      .catch((error) => console.error(error));
  }, [dictionaryEnrichment, usesDictionaryData]);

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

  const searchPlaceholder = t.search;

  return (
    <main className="app-shell compact-shell" data-theme={theme}>
      <header className="learning-header">
        <div className="header-row header-main-row">
          <BrandBlock lang={lang} />
          <HeaderSearch value={query} onChange={setQuery} placeholder={searchPlaceholder} />
          <HeaderActions lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} onOpenAbout={() => setAboutOpen(true)} />
        </div>
        <div className="header-row">
          <PrimaryNav lang={lang} module={module} onNavigate={setModule} />
        </div>
        <div className="header-row header-context-row">
          <div className={`context-nav-wrap ${module === "syllables" ? "has-filters" : ""}`}>
            <SecondaryNav lang={lang} module={module} onNavigate={setModule} />
            {module === "syllables" && <PinyinFilterTabs filter={filter} setFilter={setFilter} lang={lang} />}
          </div>
          <ProgressSummary lang={lang} learningStore={learningStore} />
        </div>
      </header>
      {aboutOpen && <AboutProjectDialog lang={lang} onClose={() => setAboutOpen(false)} />}

      {isPinyinWorkbench ? (
        <section className="workbench-layout">
          <section className="center-panel">
            {module === "pinyin" && (
              <section className="sound-combo-card compact-sounds">
                <SoundAlphabetPanel title={t.initials} subtitle={t.initialsDesc} groups={initialTeachingGroups} items={visibleInitials} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />
                <SoundAlphabetPanel title={t.finals} subtitle={t.finalsDesc} groups={finalTeachingGroups} items={visibleFinals} selectedSound={selectedSound} lang={lang} learningStore={learningStore} onSelect={selectSound} />
              </section>
            )}
            {module === "syllables" && <SyllableTable lang={lang} query={query} filter={filter} learningStore={learningStore} selectedSyllable={selectedSyllable} hoverCell={hoverCell} setHoverCell={setHoverCell} onSelect={selectSyllable} />}
          </section>

          <aside className="detail-rail">
            {module === "syllables" && !selectedSyllable ? (
              <EmptyPinyinDetail lang={lang} />
            ) : (
              <PinyinDetailPanel item={selectedSound} syllable={selectedSyllable} lang={lang} status={selectedStatus} onPlay={playCurrent} onPlayTone={playTone} onSetStatus={(status) => setLearningStatus(selectedPinyinKey, status)} />
            )}
          </aside>
        </section>
      ) : (
        <>
          {module === "confusingSounds" && <PronunciationPracticePage lang={lang === "zh" ? "zh" : "en"} learningStore={learningStore} onSetStatus={setLearningStatus} onPlayPair={playMinimalPair} />}
          {module === "characters" && <CharactersPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} enrichmentById={dictionaryEnrichment} />}
          {module === "characterWords" && <CharacterWordsPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "mistakes" && <ReservedModulePage lang={lang} module={module} />}
          {module === "dictionary" && <DictionaryPage lang={lang} query={query} entries={dictionaryEntries} manifest={dictionaryManifest} loading={dictionaryLoading} selectedLevel={dictionaryLevel} setSelectedLevel={setDictionaryLevel} learningStore={learningStore} onSetStatus={setLearningStatus} enrichmentById={dictionaryEnrichment} />}
          {module === "grammar" && <ExpressionModule lang={lang} initialSection="patterns" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "grammarPoints" && <ExpressionModule lang={lang} initialSection="grammar" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "lessons" && <ExpressionModule lang={lang} initialSection="lessons" query={query} learningStore={learningStore} onSetStatus={setLearningStatus} />}
          {module === "progress" && <ProgressPage lang={lang} dictionaryEntries={dictionaryEntries} dictionaryManifest={dictionaryManifest} learningStore={learningStore} onNavigate={setModule} />}
        </>
      )}
    </main>
  );
}

export function App() {
  return <PinyinPage />;
}
