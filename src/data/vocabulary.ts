import { VocabularyItem } from "../types/learning";

export const vocabulary: VocabularyItem[] = [
  { id: "nihao", word: "你好", pinyin: "nǐ hǎo", vietnameseMeaning: "xin chào", englishMeaning: "hello", category: "自我介绍", sentence: { zh: "你好，我叫 Nam。", pinyin: "Nǐ hǎo, wǒ jiào Nam.", vi: "Xin chào, tôi tên là Nam." }, priority: "P0", status: "mastered" },
  { id: "xiexie", word: "谢谢", pinyin: "xièxie", vietnameseMeaning: "cảm ơn", englishMeaning: "thanks", category: "课堂用语", sentence: { zh: "谢谢老师。", pinyin: "Xièxie lǎoshī.", vi: "Cảm ơn thầy/cô." }, priority: "P0", status: "learning" },
  { id: "zaijian", word: "再见", pinyin: "zàijiàn", vietnameseMeaning: "tạm biệt", englishMeaning: "goodbye", category: "自我介绍", sentence: { zh: "老师，再见！", pinyin: "Lǎoshī, zàijiàn!", vi: "Tạm biệt thầy/cô!" }, priority: "P0", status: "new" },
  { id: "zhongwen", word: "中文", pinyin: "Zhōngwén", vietnameseMeaning: "tiếng Trung", englishMeaning: "Chinese language", category: "学习中文", sentence: { zh: "我会说一点中文。", pinyin: "Wǒ huì shuō yìdiǎn Zhōngwén.", vi: "Tôi biết nói một chút tiếng Trung." }, priority: "P0", status: "difficult" },
  { id: "yuenan", word: "越南", pinyin: "Yuènán", vietnameseMeaning: "Việt Nam", englishMeaning: "Vietnam", category: "国家", sentence: { zh: "我是越南人。", pinyin: "Wǒ shì Yuènán rén.", vi: "Tôi là người Việt Nam." }, priority: "P0", status: "learning" },
  { id: "zhongguo", word: "中国", pinyin: "Zhōngguó", vietnameseMeaning: "Trung Quốc", englishMeaning: "China", category: "国家", sentence: { zh: "我在中国学习。", pinyin: "Wǒ zài Zhōngguó xuéxí.", vi: "Tôi học ở Trung Quốc." }, priority: "P0", status: "difficult" },
  { id: "pengyou", word: "朋友", pinyin: "péngyou", vietnameseMeaning: "bạn bè", englishMeaning: "friend", category: "家庭", sentence: { zh: "她是我的朋友。", pinyin: "Tā shì wǒ de péngyou.", vi: "Cô ấy là bạn của tôi." }, priority: "P1", status: "new" },
  { id: "laoshi", word: "老师", pinyin: "lǎoshī", vietnameseMeaning: "giáo viên", englishMeaning: "teacher", category: "课堂用语", sentence: { zh: "老师好！", pinyin: "Lǎoshī hǎo!", vi: "Chào thầy/cô!" }, priority: "P1", status: "new" },
  { id: "kafei", word: "咖啡", pinyin: "kāfēi", vietnameseMeaning: "cà phê", englishMeaning: "coffee", category: "食物", sentence: { zh: "我想要咖啡。", pinyin: "Wǒ xiǎng yào kāfēi.", vi: "Tôi muốn cà phê." }, priority: "P2", status: "new" },
  { id: "duoshao", word: "多少钱", pinyin: "duōshǎo qián", vietnameseMeaning: "bao nhiêu tiền", englishMeaning: "how much money", category: "买东西", sentence: { zh: "这个多少钱？", pinyin: "Zhège duōshǎo qián?", vi: "Cái này bao nhiêu tiền?" }, priority: "P1", status: "new" },
];

