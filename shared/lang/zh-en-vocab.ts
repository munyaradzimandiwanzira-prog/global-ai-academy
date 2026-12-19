/**
 * Vocabulary for the Chinese ⇄ English courses (Simplified Chinese, Hanyu Pinyin, HSK 1–2 / CEFR A1–A2).
 *
 * Pinyin shows each word's dictionary tones, with neutral tones unmarked (xièxie, péngyou). Tone changes
 * in speech (不是 bú shì, 一个 yí gè, 你好 ní hǎo) are taught in the lesson tips, not written here.
 *
 * STATUS: AI-written. Awaiting review by a native Mandarin-speaking teacher before it is called checked.
 */
export interface LangWord {
  /** Simplified characters; also the word's id. */
  zh: string;
  /** Hanyu Pinyin with tone marks, syllables of one word written together. */
  py: string;
  /** Main English meaning, as taught. */
  en: string;
  /** Other English answers accepted when typing. */
  alt?: string[];
  /** A picture for younger learners (emoji). Only concrete, easy-to-picture words have one. */
  pic?: string;
  /** Grammar word with no stand-alone English equivalent (吗, 了, measure words): not drilled as English vocabulary. */
  gram?: boolean;
}

const w = (zh: string, py: string, en: string, extra: Partial<Omit<LangWord, 'zh' | 'py' | 'en'>> = {}): LangWord => ({ zh, py, en, ...extra });
const g = (zh: string, py: string, en: string): LangWord => ({ zh, py, en, gram: true });

export const VOCAB: LangWord[] = [
  // Unit 1 · Hello
  w('你好', 'nǐhǎo', 'hello', { pic: '👋', alt: ['hi'] }), w('你', 'nǐ', 'you'), w('我', 'wǒ', 'I', { alt: ['me'] }), w('好', 'hǎo', 'good', { alt: ['well', 'fine', 'OK'], pic: '👍' }),
  g('吗', 'ma', 'yes/no question word'), w('很', 'hěn', 'very'), w('谢谢', 'xièxie', 'thank you', { alt: ['thanks'], pic: '🙏' }), w('再见', 'zàijiàn', 'goodbye', { alt: ['bye'] }),
  w('叫', 'jiào', 'to be called', { alt: ['call'] }), w('什么', 'shénme', 'what'), w('名字', 'míngzi', 'name'), w('他', 'tā', 'he', { alt: ['him'] }), w('她', 'tā', 'she', { alt: ['her'] }),
  g('呢', 'ne', 'and …? (question word)'),
  w('是', 'shì', 'to be', { alt: ['am', 'is', 'are', 'yes'] }), w('老师', 'lǎoshī', 'teacher', { pic: '👩‍🏫' }), w('学生', 'xuésheng', 'student', { pic: '🧑‍🎓', alt: ['pupil'] }),
  w('不', 'bù', 'not', { alt: ['no'] }), w('也', 'yě', 'also', { alt: ['too'] }), w('认识', 'rènshi', 'to know (someone)', { alt: ['meet', 'know'] }), w('高兴', 'gāoxìng', 'happy', { alt: ['glad', 'pleased'], pic: '😊' }),
  w('您', 'nín', 'you (polite)', { alt: ['you'] }), w('对不起', 'duìbuqǐ', 'sorry'), w('没关系', 'méiguānxi', "it's OK", { alt: ["it doesn't matter", 'never mind'] }), w('不客气', 'bùkèqi', "you're welcome"),
  // Unit 2 · People and places
  w('中国', 'Zhōngguó', 'China', { pic: '🇨🇳' }), w('人', 'rén', 'person', { alt: ['people'], pic: '🧍' }), w('哪', 'nǎ', 'which'), w('国', 'guó', 'country'),
  w('英国', 'Yīngguó', 'Britain', { alt: ['UK', 'England'], pic: '🇬🇧' }), w('美国', 'Měiguó', 'America', { alt: ['USA', 'the US'], pic: '🇺🇸' }), w('津巴布韦', 'Jīnbābùwéi', 'Zimbabwe', { pic: '🇿🇼' }),
  w('说', 'shuō', 'to speak', { alt: ['speak', 'say'] }), w('汉语', 'Hànyǔ', 'Chinese (language)', { alt: ['Chinese', 'Mandarin'] }), w('英语', 'Yīngyǔ', 'English'), w('会', 'huì', 'can (know how to)', { alt: ['can', 'will'] }),
  w('一点儿', 'yīdiǎnr', 'a little', { alt: ['a bit'] }), w('学', 'xué', 'to learn', { alt: ['learn', 'study'] }), w('中文', 'Zhōngwén', 'Chinese', { alt: ['Chinese language'] }),
  w('朋友', 'péngyou', 'friend', { pic: '🧑‍🤝‍🧑' }), w('这', 'zhè', 'this'), w('那', 'nà', 'that'), w('谁', 'shéi', 'who'), g('的', 'de', "'s (belongs to)"), w('我们', 'wǒmen', 'we', { alt: ['us'] }), w('他们', 'tāmen', 'they', { alt: ['them'] }),
  w('住', 'zhù', 'to live', { alt: ['live'] }), w('在', 'zài', 'at', { alt: ['in', 'on', 'be at'] }), w('哪儿', 'nǎr', 'where'), w('北京', 'Běijīng', 'Beijing'), w('家', 'jiā', 'home', { alt: ['family', 'house'], pic: '🏠' }),
  // Unit 3 · Numbers
  w('一', 'yī', 'one', { pic: '1️⃣' }), w('二', 'èr', 'two', { pic: '2️⃣' }), w('三', 'sān', 'three', { pic: '3️⃣' }), w('四', 'sì', 'four', { pic: '4️⃣' }), w('五', 'wǔ', 'five', { pic: '5️⃣' }), g('个', 'gè', 'measure word for people and things'),
  w('六', 'liù', 'six', { pic: '6️⃣' }), w('七', 'qī', 'seven', { pic: '7️⃣' }), w('八', 'bā', 'eight', { pic: '8️⃣' }), w('九', 'jiǔ', 'nine', { pic: '9️⃣' }), w('十', 'shí', 'ten', { pic: '🔟' }),
  w('两', 'liǎng', 'two (of something)', { alt: ['two'] }), w('有', 'yǒu', 'to have', { alt: ['have', 'has', 'there is', 'there are'] }), w('几', 'jǐ', 'how many', { alt: ['which'] }),
  w('岁', 'suì', 'years old', { alt: ['year old'] }), w('多大', 'duōdà', 'how old', { alt: ['how big'] }), w('今年', 'jīnnián', 'this year'),
  w('百', 'bǎi', 'hundred', { alt: ['one hundred'] }), w('号码', 'hàomǎ', 'number'), w('电话', 'diànhuà', 'phone', { alt: ['telephone', 'phone call'], pic: '☎️' }), w('多少', 'duōshao', 'how many', { alt: ['how much'] }),
  // Unit 4 · Family
  w('爸爸', 'bàba', 'dad', { alt: ['father'], pic: '👨' }), w('妈妈', 'māma', 'mum', { alt: ['mom', 'mother'], pic: '👩' }), g('口', 'kǒu', 'measure word for family members'), w('和', 'hé', 'and'),
  w('哥哥', 'gēge', 'older brother', { alt: ['big brother', 'brother'], pic: '👦' }), w('姐姐', 'jiějie', 'older sister', { alt: ['big sister', 'sister'], pic: '👧' }),
  w('弟弟', 'dìdi', 'younger brother', { alt: ['little brother', 'brother'] }), w('妹妹', 'mèimei', 'younger sister', { alt: ['little sister', 'sister'] }),
  w('没有', 'méiyǒu', "don't have", { alt: ['not have', 'there is no', 'no'] }), w('都', 'dōu', 'all', { alt: ['both'] }),
  w('高', 'gāo', 'tall', { alt: ['high'] }), w('漂亮', 'piàoliang', 'beautiful', { alt: ['pretty'] }), w('小', 'xiǎo', 'small', { alt: ['little', 'young'] }), w('大', 'dà', 'big', { alt: ['large', 'old'] }),
  w('非常', 'fēicháng', 'very', { alt: ['extremely', 'really'] }), w('可爱', "kě'ài", 'cute', { alt: ['lovely', 'adorable'] }),
  w('猫', 'māo', 'cat', { pic: '🐱' }), w('狗', 'gǒu', 'dog', { pic: '🐶' }), g('只', 'zhī', 'measure word for animals'), w('喜欢', 'xǐhuan', 'to like', { alt: ['like'] }), w('孩子', 'háizi', 'child', { alt: ['children', 'kid'], pic: '🧒' }),
  // Unit 5 · Food and drink
  w('喝', 'hē', 'to drink', { alt: ['drink'] }), w('水', 'shuǐ', 'water', { pic: '💧' }), w('茶', 'chá', 'tea', { pic: '🍵' }), w('咖啡', 'kāfēi', 'coffee', { pic: '☕' }), w('牛奶', 'niúnǎi', 'milk', { pic: '🥛' }), w('杯', 'bēi', 'cup', { alt: ['glass'], pic: '🥤' }),
  w('吃', 'chī', 'to eat', { alt: ['eat'] }), w('米饭', 'mǐfàn', 'rice', { alt: ['cooked rice'], pic: '🍚' }), w('面条', 'miàntiáo', 'noodles', { pic: '🍜' }), w('菜', 'cài', 'dish', { alt: ['food', 'vegetables'], pic: '🥬' }),
  w('要', 'yào', 'to want', { alt: ['want', 'will', 'need'] }), w('想', 'xiǎng', 'would like', { alt: ['want', 'think', 'miss'] }), w('你们', 'nǐmen', 'you (plural)', { alt: ['you'] }),
  w('苹果', 'píngguǒ', 'apple', { pic: '🍎' }), w('香蕉', 'xiāngjiāo', 'banana', { pic: '🍌' }), w('水果', 'shuǐguǒ', 'fruit', { pic: '🍇' }), w('好吃', 'hǎochī', 'delicious', { alt: ['tasty'], pic: '😋' }),
  w('甜', 'tián', 'sweet', { pic: '🍬' }), w('太', 'tài', 'too', { alt: ['so'] }), g('了', 'le', 'change or completed action'),
  w('饭店', 'fàndiàn', 'restaurant', { alt: ['hotel'], pic: '🍽️' }), w('服务员', 'fúwùyuán', 'waiter', { alt: ['waitress', 'server'] }), w('请', 'qǐng', 'please'), w('给', 'gěi', 'to give', { alt: ['give', 'for'] }), w('买单', 'mǎidān', 'the bill', { alt: ['bill', 'check', 'pay the bill'], pic: '🧾' }),
  // Unit 6 · Time
  w('现在', 'xiànzài', 'now'), w('点', 'diǎn', "o'clock", { alt: ['hour'] }), w('分', 'fēn', 'minute', { alt: ['minutes'] }), w('半', 'bàn', 'half'),
  w('今天', 'jīntiān', 'today'), w('明天', 'míngtiān', 'tomorrow'), w('昨天', 'zuótiān', 'yesterday'), w('星期', 'xīngqī', 'week'),
  w('星期五', 'xīngqīwǔ', 'Friday'), w('星期六', 'xīngqīliù', 'Saturday'), w('星期天', 'xīngqītiān', 'Sunday'),
  w('月', 'yuè', 'month'), w('号', 'hào', 'date (day of the month)', { alt: ['day', 'number'] }), w('生日', 'shēngrì', 'birthday', { pic: '🎂' }), w('年', 'nián', 'year'),
  w('早上', 'zǎoshang', 'morning', { alt: ['early morning'], pic: '🌅' }), w('中午', 'zhōngwǔ', 'noon', { alt: ['midday', 'lunchtime'] }), w('晚上', 'wǎnshang', 'evening', { alt: ['night'], pic: '🌙' }),
  w('时候', 'shíhou', 'time', { alt: ['when'] }), w('上课', 'shàngkè', 'to have class', { alt: ['go to class', 'attend class'] }), w('睡觉', 'shuìjiào', 'to sleep', { alt: ['sleep', 'go to bed'], pic: '😴' }),
  // Unit 7 · Places
  w('学校', 'xuéxiào', 'school', { pic: '🏫' }), w('医院', 'yīyuàn', 'hospital', { pic: '🏥' }), w('商店', 'shāngdiàn', 'shop', { alt: ['store'], pic: '🏪' }), w('去', 'qù', 'to go', { alt: ['go'] }), w('来', 'lái', 'to come', { alt: ['come'] }), w('这儿', 'zhèr', 'here'),
  w('书', 'shū', 'book', { pic: '📕' }), w('桌子', 'zhuōzi', 'table', { alt: ['desk'] }), w('椅子', 'yǐzi', 'chair', { pic: '🪑' }), w('上', 'shàng', 'on', { alt: ['up', 'above'] }), w('下面', 'xiàmian', 'under', { alt: ['below', 'underneath'] }), w('里', 'lǐ', 'in', { alt: ['inside'] }),
  w('前面', 'qiánmian', 'in front', { alt: ['front', 'ahead'] }), w('后面', 'hòumian', 'behind', { alt: ['back'] }), w('左边', 'zuǒbian', 'left', { alt: ['the left'], pic: '⬅️' }), w('右边', 'yòubian', 'right', { alt: ['the right'], pic: '➡️' }),
  w('旁边', 'pángbiān', 'next to', { alt: ['beside'] }), w('离', 'lí', 'from (distance)', { alt: ['from', 'away from'] }), w('近', 'jìn', 'near', { alt: ['close'] }), w('远', 'yuǎn', 'far'),
  w('坐', 'zuò', 'to sit', { alt: ['sit', 'take (a bus)', 'go by'] }), w('出租车', 'chūzūchē', 'taxi', { alt: ['cab'], pic: '🚕' }), w('公共汽车', 'gōnggòngqìchē', 'bus', { pic: '🚌' }),
  w('飞机', 'fēijī', 'plane', { alt: ['aeroplane', 'airplane'], pic: '✈️' }), w('火车', 'huǒchē', 'train', { pic: '🚆' }), w('怎么', 'zěnme', 'how'),
  // Unit 8 · Shopping
  w('买', 'mǎi', 'to buy', { alt: ['buy'], pic: '🛍️' }), w('东西', 'dōngxi', 'things', { alt: ['thing', 'stuff'] }), w('卖', 'mài', 'to sell', { alt: ['sell'] }), w('钱', 'qián', 'money', { pic: '💰' }), w('块', 'kuài', 'yuan', { alt: ['kuai', 'dollar'] }),
  w('衣服', 'yīfu', 'clothes', { pic: '👕' }), g('件', 'jiàn', 'measure word for clothes'), w('裤子', 'kùzi', 'trousers', { alt: ['pants'], pic: '👖' }), w('鞋', 'xié', 'shoes', { alt: ['shoe'], pic: '👟' }),
  w('双', 'shuāng', 'pair', { alt: ['a pair of'] }), w('穿', 'chuān', 'to wear', { alt: ['wear', 'put on'] }),
  w('贵', 'guì', 'expensive'), w('便宜', 'piányi', 'cheap'), w('颜色', 'yánsè', 'colour', { alt: ['color'], pic: '🎨' }),
  w('红色', 'hóngsè', 'red', { pic: '🔴' }), w('蓝色', 'lánsè', 'blue', { pic: '🔵' }), w('白色', 'báisè', 'white', { pic: '⚪' }), w('黑色', 'hēisè', 'black', { pic: '⚫' }),
  w('可以', 'kěyǐ', 'can (may)', { alt: ['can', 'may'] }), w('手机', 'shǒujī', 'mobile phone', { alt: ['phone', 'cell phone', 'mobile'], pic: '📱' }), w('支付', 'zhīfù', 'to pay', { alt: ['pay'] }),
  w('找', 'zhǎo', 'to give change', { alt: ['look for', 'find'] }), w('一共', 'yīgòng', 'altogether', { alt: ['in total'] }), w('用', 'yòng', 'to use', { alt: ['use', 'with'] }),
  // Unit 9 · Daily life
  w('起床', 'qǐchuáng', 'to get up', { alt: ['get up', 'wake up'], pic: '⏰' }), w('工作', 'gōngzuò', 'to work', { alt: ['work', 'job'], pic: '💼' }), w('学习', 'xuéxí', 'to study', { alt: ['study', 'learn'] }),
  w('每天', 'měitiān', 'every day', { alt: ['daily'] }), w('回家', 'huíjiā', 'to go home', { alt: ['go home', 'come home'] }),
  w('看', 'kàn', 'to watch', { alt: ['watch', 'look', 'read', 'see'], pic: '👀' }), w('电视', 'diànshì', 'TV', { alt: ['television'], pic: '📺' }), w('听', 'tīng', 'to listen', { alt: ['listen', 'hear'], pic: '👂' }),
  w('音乐', 'yīnyuè', 'music', { pic: '🎵' }), w('唱歌', 'chànggē', 'to sing', { alt: ['sing', 'singing'], pic: '🎤' }), w('跳舞', 'tiàowǔ', 'to dance', { alt: ['dance', 'dancing'], pic: '💃' }),
  w('跑步', 'pǎobù', 'to run', { alt: ['run', 'running', 'jog'], pic: '🏃' }), w('游泳', 'yóuyǒng', 'to swim', { alt: ['swim', 'swimming'], pic: '🏊' }), w('打', 'dǎ', 'to play (with hands)', { alt: ['play', 'hit'] }),
  w('篮球', 'lánqiú', 'basketball', { pic: '🏀' }), w('踢', 'tī', 'to kick', { alt: ['kick', 'play (football)'] }), w('足球', 'zúqiú', 'football', { alt: ['soccer'], pic: '⚽' }), w('能', 'néng', 'can (be able to)', { alt: ['can', 'be able to'] }),
  w('一起', 'yīqǐ', 'together'), g('吧', 'ba', "let's … (suggestion)"), w('时间', 'shíjiān', 'time', { pic: '⏳' }), w('有空', 'yǒukòng', 'free (have time)', { alt: ['free', 'available'] }), w('电影', 'diànyǐng', 'film', { alt: ['movie'], pic: '🎬' }),
  // Unit 10 · Weather and travel
  w('天气', 'tiānqì', 'weather', { pic: '🌦️' }), w('热', 'rè', 'hot', { pic: '🥵' }), w('冷', 'lěng', 'cold', { pic: '🥶' }), w('下雨', 'xiàyǔ', 'to rain', { alt: ['rain', 'raining'], pic: '🌧️' }),
  w('怎么样', 'zěnmeyàng', 'how is it', { alt: ['how', 'what … like'] }), w('冬天', 'dōngtiān', 'winter', { pic: '❄️' }),
  w('去年', 'qùnián', 'last year'), w('已经', 'yǐjīng', 'already'), w('旅游', 'lǚyóu', 'to travel', { alt: ['travel', 'tour', 'trip'], pic: '🧳' }), w('上海', 'Shànghǎi', 'Shanghai'), w('饭', 'fàn', 'meal', { alt: ['food', 'rice'] }), w('没', 'méi', 'not (did not)', { alt: ['not', "didn't", "haven't"] }),
  g('过', 'guo', 'have ever (done)'), w('比', 'bǐ', 'than', { alt: ['compared with'] }), w('觉得', 'juéde', 'to think', { alt: ['think', 'feel'] }), w('有意思', 'yǒuyìsi', 'interesting', { alt: ['fun'] }), w('最', 'zuì', 'most', { alt: ['the most'] }),
  w('因为', 'yīnwèi', 'because'), w('所以', 'suǒyǐ', 'so', { alt: ['therefore'] }), w('下', 'xià', 'next', { alt: ['down', 'below'] }), w('准备', 'zhǔnbèi', 'to prepare', { alt: ['prepare', 'get ready'] }),
  w('考试', 'kǎoshì', 'exam', { alt: ['test'], pic: '📝' }), w('为什么', 'wèishénme', 'why'),
];

export const WORD: Record<string, LangWord> = Object.fromEntries(VOCAB.map((v) => [v.zh, v]));

/** Names and places used in sentences without being taught as vocabulary. */
export const NAMES: Record<string, { py: string; en: string }> = {
  李明: { py: 'Lǐ Míng', en: 'Li Ming' },
  大卫: { py: 'Dàwèi', en: 'David' },
  安娜: { py: 'Ānnà', en: 'Anna' },
  哈拉雷: { py: 'Hālāléi', en: 'Harare' },
};
