/**
 * The Chinese ⇄ English course path: one parallel corpus that powers both directions.
 *   'zh-for-en'  English speakers learn Mandarin (tips in English)
 *   'en-for-zh'  Chinese speakers learn English (tips in Simplified Chinese)
 *
 * A sentence is written as tokens 'characters/pinyin' (underscores are spaces inside a pinyin token) and
 * punctuation tokens on their own. The tokens become the word tiles; the pinyin rides on each tile.
 *
 * STATUS: AI-written, awaiting review by native Mandarin- and English-speaking teachers.
 */
import { NAMES, WORD, type LangWord } from './zh-en-vocab';

export type LangCourseId = 'zh-for-en' | 'en-for-zh';
export type Bi = { en: string; zh: string };

export interface LangToken { zh: string; py: string; punct?: boolean }
export interface LangSentence {
  id: string;
  tokens: LangToken[];
  /** The English sentence, exactly as taught (also the English tiles). */
  en: string;
  /** Other accepted English translations (typing and speaking). */
  enAlt: string[];
}
export interface LangLesson {
  id: string;
  unit: number;
  n: number;
  title: Bi;
  /** New words, by their characters. */
  words: string[];
  sentences: LangSentence[];
  /** Tip for English speakers learning Chinese (written in English). */
  tipZh: string;
  /** Tip for Chinese speakers learning English (written in Chinese). */
  tipEn: string;
}
export interface LangUnit {
  n: number;
  title: Bi;
  pic: string;
  hsk: 1 | 2;
  cefr: 'A1' | 'A2';
  lessons: LangLesson[];
  /** The role-play Zuva runs at the end of the unit. */
  talk: { scene: Bi; goals: Bi[] };
}

const PUNCT = new Set(['。', '？', '！', '，', '、', '：']);

function tokens(src: string): LangToken[] {
  return src.trim().split(/\s+/).map((t) => {
    if (PUNCT.has(t)) return { zh: t, py: '', punct: true };
    const [zh, py] = t.split('/');
    if (!zh || !py) throw new Error(`Bad token "${t}" in "${src}"`);
    return { zh, py: py.replace(/_/g, ' ') };
  });
}

let sentenceCount = 0;
const S = (src: string, en: string, enAlt: string[] = []): Omit<LangSentence, 'id'> => {
  sentenceCount++;
  return { tokens: tokens(src), en, enAlt };
};
const L = (title: Bi, words: string, sentences: Omit<LangSentence, 'id'>[], tipZh: string, tipEn: string) => ({ title, words: words.split(' '), sentences, tipZh, tipEn });
const U = (n: number, title: Bi, pic: string, hsk: 1 | 2, cefr: 'A1' | 'A2', talk: LangUnit['talk'], lessons: ReturnType<typeof L>[]): LangUnit => ({
  n, title, pic, hsk, cefr, talk,
  lessons: lessons.map((l, i) => ({ ...l, id: `u${n}l${i + 1}`, unit: n, n: i + 1, sentences: l.sentences.map((s, j) => ({ ...s, id: `u${n}l${i + 1}s${j + 1}` })) })),
});

export const UNITS: LangUnit[] = [
  U(1, { en: 'Hello', zh: '你好' }, '👋', 1, 'A1', {
    scene: { en: 'You meet a new classmate on the first day of class.', zh: '开学第一天，你认识了一位新同学。' },
    goals: [{ en: 'Say hello and ask how they are', zh: '打招呼，问对方好不好' }, { en: 'Ask and give names', zh: '问名字，说自己的名字' }, { en: 'Say you are a student and say goodbye', zh: '说你是学生，然后说再见' }],
  }, [
    L({ en: 'Greetings', zh: '打招呼' }, '你好 你 我 好 吗 很 谢谢 再见', [
      S('你好/nǐhǎo ！', 'Hello!', ['Hi!']),
      S('你/nǐ 好/hǎo 吗/ma ？', 'How are you?'),
      S('我/wǒ 很/hěn 好/hǎo ， 谢谢/xièxie 。', "I'm fine, thank you.", ["I'm very well, thank you.", "I'm good, thanks.", "I'm fine, thanks."]),
      S('再见/zàijiàn ！', 'Goodbye!', ['Bye!']),
    ],
    '吗 turns a statement into a yes/no question: 你好 (hello) → 你好吗? (how are you?). Chinese has no verb "to be" before adjectives: say 我很好, not 我是好. 很 ("very") is often just glue here, so 我很好 simply means "I\'m fine". Tones: when two third tones meet, the first becomes a rising tone, so 你好 is said ní hǎo.',
    '英语打招呼：Hello! / Hi!。问别人好不好：How are you? 回答：I\'m fine, thank you.（I\'m = I am）。注意：I（我）永远大写，句首字母也要大写。'),
    L({ en: 'Names', zh: '名字' }, '叫 什么 名字 他 她 呢', [
      S('你/nǐ 叫/jiào 什么/shénme 名字/míngzi ？', "What's your name?", ['What is your name?']),
      S('我/wǒ 叫/jiào 李明/Lǐ_Míng 。', 'My name is Li Ming.', ["I'm Li Ming.", "I am called Li Ming."]),
      S('她/tā 叫/jiào 什么/shénme 名字/míngzi ？', "What's her name?", ['What is her name?']),
      S('我/wǒ 叫/jiào 大卫/Dàwèi ， 你/nǐ 呢/ne ？', 'My name is David. And you?', ["I'm David, and you?", 'My name is David, and you?']),
    ],
    'Question words stay where the answer goes: 我叫李明 → 你叫什么? There is no word-order change. 呢 at the end means "and you?" or "what about …?". 他 (he) and 她 (she) sound the same: tā.',
    '问名字：What\'s your name? 回答：My name is … 或 I\'m …。英语疑问词（what、who、where）放在句首，跟中文语序不同：你叫什么名字 → What\'s your name? he = 他，she = 她，读音不一样，别混用。'),
    L({ en: 'Teachers and students', zh: '老师和学生' }, '是 老师 学生 不 也 认识 高兴', [
      S('我/wǒ 是/shì 学生/xuésheng 。', 'I am a student.', ["I'm a student."]),
      S('她/tā 是/shì 老师/lǎoshī 吗/ma ？', 'Is she a teacher?'),
      S('他/tā 不/bù 是/shì 老师/lǎoshī ， 他/tā 是/shì 学生/xuésheng 。', "He isn't a teacher, he is a student.", ['He is not a teacher, he is a student.', "He's not a teacher, he's a student."]),
      S('我/wǒ 也/yě 是/shì 学生/xuésheng 。', 'I am a student too.', ["I'm a student too.", 'I am also a student.']),
      S('认识/rènshi 你/nǐ 很/hěn 高兴/gāoxìng ！', 'Nice to meet you!', ['Pleased to meet you!', 'Glad to meet you!']),
    ],
    '是 links two nouns (我是学生, I am a student), but never an adjective. 不 makes it negative: 不是. Before a fourth tone, 不 changes to a rising tone, so 不是 is said bú shì. 也 (also) always goes before the verb: 我也是学生.',
    '冠词 a / an：一个学生 = a student，一位老师 = a teacher（元音开头用 an：an apple）。be 动词：I am, you are, he / she is。否定在 be 后面加 not：He is not (isn\'t) a teacher。“也”放句尾用 too：I am a student too.'),
    L({ en: 'Being polite', zh: '礼貌用语' }, '您 对不起 没关系 不客气', [
      S('谢谢/xièxie 你/nǐ ！', 'Thank you!', ['Thanks!', 'Thank you very much!']),
      S('不客气/bùkèqi 。', "You're welcome.", ['You are welcome.', 'No problem.']),
      S('对不起/duìbuqǐ ！', 'Sorry!', ["I'm sorry!"]),
      S('没关系/méiguānxi 。', "It's OK.", ["That's OK.", "It doesn't matter.", 'Never mind.']),
      S('老师/lǎoshī ， 您/nín 好/hǎo ！', 'Hello, teacher!', ['Hello, sir!', 'Hello, miss!']),
    ],
    '您 is the polite "you" for teachers, older people and customers. The title comes first and the greeting after: 老师好! 对不起 (sorry) is answered with 没关系 (it\'s OK); 谢谢 is answered with 不客气 (you\'re welcome).',
    '道歉：Sorry! / I\'m sorry. 回答：That\'s OK. / No problem. 感谢：Thank you! 回答：You\'re welcome. 英语没有“您”，对老师说 Good morning, Mr / Ms + 姓，例如 Good morning, Ms Moyo.'),
  ]),

  U(2, { en: 'People and places', zh: '国家和朋友' }, '🌍', 1, 'A1', {
    scene: { en: 'You are at a party for international students.', zh: '你在一个国际学生聚会上。' },
    goals: [{ en: 'Ask which country someone is from', zh: '问对方是哪国人' }, { en: 'Say which languages you speak', zh: '说说你会说什么语言' }, { en: 'Say where you live', zh: '说说你住在哪儿' }],
  }, [
    L({ en: 'Countries', zh: '国家' }, '中国 人 哪 国 英国 美国 津巴布韦', [
      S('你/nǐ 是/shì 哪/nǎ 国/guó 人/rén ？', 'Where are you from?', ['What nationality are you?', 'Which country are you from?']),
      S('我/wǒ 是/shì 中国/Zhōngguó 人/rén 。', 'I am Chinese.', ["I'm Chinese.", "I'm from China.", 'I am from China.']),
      S('他/tā 是/shì 英国/Yīngguó 人/rén 吗/ma ？', 'Is he British?', ['Is he from the UK?', 'Is he English?']),
      S('她/tā 是/shì 津巴布韦/Jīnbābùwéi 人/rén 。', 'She is Zimbabwean.', ["She's Zimbabwean.", "She's from Zimbabwe.", 'She is from Zimbabwe.']),
    ],
    'Nationality is simply country + 人 (person): 中国人 Chinese, 美国人 American, 津巴布韦人 Zimbabwean. 哪 means "which" and is only used in questions: 哪国人?',
    '国籍是形容词，首字母大写：China → Chinese，Britain → British，America → American，Zimbabwe → Zimbabwean。问哪国人：Where are you from? 回答：I\'m from China. 或 I\'m Chinese.'),
    L({ en: 'Languages', zh: '语言' }, '说 汉语 英语 会 一点儿 学 中文', [
      S('你/nǐ 会/huì 说/shuō 汉语/Hànyǔ 吗/ma ？', 'Can you speak Chinese?', ['Do you speak Chinese?', 'Can you speak Mandarin?']),
      S('我/wǒ 会/huì 说/shuō 一点儿/yīdiǎnr 汉语/Hànyǔ 。', 'I can speak a little Chinese.', ['I speak a little Chinese.', 'I can speak a bit of Chinese.']),
      S('我/wǒ 学/xué 中文/Zhōngwén 。', 'I study Chinese.', ['I learn Chinese.', "I'm learning Chinese."]),
      S('她/tā 不/bù 会/huì 说/shuō 英语/Yīngyǔ 。', "She can't speak English.", ['She cannot speak English.', "She doesn't speak English."]),
    ],
    '会 means "can" for skills you have learnt: 我会说汉语. Its negative is 不会. 汉语 and 中文 both mean Chinese; 汉语 is the spoken language, 中文 also covers writing. 一点儿 (a little) goes before the noun; in Beijing it ends with an "r" sound.',
    'can + 动词原形，表示会做某事：I can speak English. 否定：can\'t / cannot。问句把 can 提前：Can you speak Chinese? 回答：Yes, I can. / No, I can\'t. 语言名称首字母大写：English、Chinese。'),
    L({ en: 'Friends', zh: '朋友' }, '朋友 这 那 谁 的 我们 他们', [
      S('这/zhè 是/shì 我/wǒ 的/de 朋友/péngyou 。', 'This is my friend.'),
      S('那/nà 是/shì 谁/shéi ？', 'Who is that?', ["Who's that?"]),
      S('他/tā 是/shì 我们/wǒmen 的/de 老师/lǎoshī 。', 'He is our teacher.', ["He's our teacher."]),
      S('他们/tāmen 是/shì 我/wǒ 的/de 朋友/péngyou 。', 'They are my friends.', ["They're my friends."]),
    ],
    '的 shows who something belongs to, like "\'s": 我的朋友 (my friend), 老师的书 (the teacher\'s book). Add 们 to make a pronoun plural: 我们 we, 你们 you all, 他们 they. Nouns do not change for plural: 朋友 is friend or friends.',
    '物主代词：my, your, his, her, our, their（不加 of）。this（这）/ that（那）。问人：Who is that? 名词复数一般加 -s：friend → friends。they 是“他们 / 她们 / 它们”。'),
    L({ en: 'Where do you live?', zh: '你住在哪儿？' }, '住 在 哪儿 北京 家', [
      S('你/nǐ 住/zhù 在/zài 哪儿/nǎr ？', 'Where do you live?'),
      S('我/wǒ 住/zhù 在/zài 北京/Běijīng 。', 'I live in Beijing.'),
      S('我/wǒ 的/de 家/jiā 在/zài 哈拉雷/Hālāléi 。', 'My home is in Harare.', ['My family is in Harare.', 'My house is in Harare.']),
      S('是/shì ， 我/wǒ 是/shì 学生/xuésheng 。', 'Yes, I am a student.', ["Yes, I'm a student."]),
    ],
    'To say where something is, use 在 + place: 我家在哈拉雷. With 住 (live), the place comes right after: 住在北京. Chinese has no single word for "yes": repeat the verb instead. Q: 你是学生吗? A: 是 (yes) or 不是 (no).',
    '住在某地：live in + 城市 / 国家：I live in Harare. 第三人称单数动词加 -s：She lives in Beijing. 回答一般疑问句：Yes, I am. / No, I\'m not.'),
  ]),

  U(3, { en: 'Numbers', zh: '数字' }, '🔢', 1, 'A1', {
    scene: { en: 'A new friend wants your age and phone number.', zh: '一个新朋友想知道你的年龄和电话号码。' },
    goals: [{ en: 'Count and use measure words', zh: '用数字和量词' }, { en: 'Ask and say ages', zh: '问年龄，说年龄' }, { en: 'Give a phone number', zh: '说电话号码' }],
  }, [
    L({ en: 'One to five', zh: '一到五' }, '一 二 三 四 五 个', [
      S('一/yī 、 二/èr 、 三/sān ！', 'One, two, three!'),
      S('一/yī 个/gè 老师/lǎoshī 。', 'One teacher.', ['A teacher.']),
      S('三/sān 个/gè 学生/xuésheng 。', 'Three students.'),
      S('五/wǔ 个/gè 朋友/péngyou 。', 'Five friends.'),
    ],
    'Between a number and a noun Chinese needs a measure word. 个 is the most common: 三个学生 (three students). Nouns never take a plural ending. Tone change: 一 is said yí before a fourth tone (一个 yí gè) and yì before other tones.',
    '英语名词复数一般加 -s：three students, five friends。数字后面不需要量词：three students（不说 three piece students）。one 可以换成 a：a teacher。'),
    L({ en: 'Six to ten', zh: '六到十' }, '六 七 八 九 十 两 有 几', [
      S('我/wǒ 有/yǒu 两/liǎng 个/gè 朋友/péngyou 。', 'I have two friends.'),
      S('她/tā 有/yǒu 十/shí 个/gè 学生/xuésheng 。', 'She has ten students.'),
      S('你/nǐ 有/yǒu 几/jǐ 个/gè 中国/Zhōngguó 朋友/péngyou ？', 'How many Chinese friends do you have?'),
      S('八/bā 个/gè 人/rén 。', 'Eight people.'),
    ],
    'Before a measure word, "two" is 两, not 二: 两个朋友. (二 is for counting and in numbers like 十二.) 几 asks "how many" when the answer is probably under ten, and it needs a measure word too: 几个?',
    'have / has：I / you / we / they have，he / she has。问数量：How many + 复数名词 + do you have? person 的复数是 people（不规则）：eight people.'),
    L({ en: 'How old are you?', zh: '你多大？' }, '岁 多大 今年', [
      S('你/nǐ 今年/jīnnián 多大/duōdà ？', 'How old are you?', ['How old are you this year?']),
      S('我/wǒ 今年/jīnnián 十八/shíbā 岁/suì 。', 'I am eighteen.', ["I'm eighteen.", 'I am eighteen years old.', "I'm 18 this year."]),
      S('他/tā 几/jǐ 岁/suì ？', 'How old is he?'),
      S('我/wǒ 的/de 朋友/péngyou 二十/èrshí 岁/suì 。', 'My friend is twenty.', ['My friend is twenty years old.']),
    ],
    'Ages need no verb: 我十八岁 (I am eighteen). Ask children 几岁? and teenagers or adults 多大? Bigger numbers are built like maths: 十八 = 10 + 8, 二十 = 2 × 10, 二十五 = 25.',
    '说年龄用 be 动词：I am eighteen (years old)。千万不要说 I have eighteen years。问年龄：How old are you? 注意 thirteen（13）和 thirty（30）的重音不同：thir-TEEN, THIR-ty。'),
    L({ en: 'Phone numbers', zh: '电话号码' }, '百 号码 电话 多少', [
      S('你/nǐ 的/de 电话/diànhuà 号码/hàomǎ 是/shì 多少/duōshao ？', "What's your phone number?", ['What is your phone number?']),
      S('我/wǒ 的/de 电话/diànhuà 号码/hàomǎ 是/shì 八/bā 六/liù 五/wǔ 二/èr 七/qī 。', 'My phone number is 86527.', ['My phone number is eight six five two seven.']),
      S('一百/yībǎi 个/gè 学生/xuésheng 。', 'One hundred students.', ['A hundred students.', '100 students.']),
      S('多少/duōshao 个/gè 人/rén ？', 'How many people?'),
    ],
    '多少 asks "how many / how much" for any size of number and can skip the measure word; 几 is for small numbers. Phone numbers are read digit by digit, and 1 is often said yāo so it is not confused with 七 qī.',
    '电话号码逐个数字读：8 6 5 2 7 = eight six five two seven。0 常读作 oh，两个相同数字可说 double：33 = double three。100 = one hundred 或 a hundred。'),
  ]),

  U(4, { en: 'Family', zh: '家人' }, '👨‍👩‍👧', 1, 'A1', {
    scene: { en: 'You are showing a friend photos of your family.', zh: '你在给朋友看你的家庭照片。' },
    goals: [{ en: 'Say how many people are in your family', zh: '说你家有几口人' }, { en: 'Describe family members', zh: '描述你的家人' }, { en: 'Talk about pets and what you like', zh: '聊聊宠物和你喜欢的东西' }],
  }, [
    L({ en: 'Mum and dad', zh: '爸爸妈妈' }, '爸爸 妈妈 口 和', [
      S('这/zhè 是/shì 我/wǒ 爸爸/bàba 。', 'This is my dad.', ['This is my father.']),
      S('我/wǒ 妈妈/māma 是/shì 老师/lǎoshī 。', 'My mum is a teacher.', ['My mom is a teacher.', 'My mother is a teacher.']),
      S('你/nǐ 家/jiā 有/yǒu 几/jǐ 口/kǒu 人/rén ？', 'How many people are there in your family?', ['How many people are in your family?']),
      S('我/wǒ 家/jiā 有/yǒu 三/sān 口/kǒu 人/rén ： 爸爸/bàba 、 妈妈/māma 和/hé 我/wǒ 。', 'There are three people in my family: Dad, Mum and me.', ['There are three people in my family: my dad, my mum and me.']),
    ],
    'With family and close relationships you can drop 的: 我爸爸, 我妈妈, 我家. Family members are counted with 口 ("mouths"): 三口人. 和 (and) joins nouns only, never two sentences.',
    '家里有几口人：There are three people in my family. dad / mum 是口语（美国英语写作 mom）。and 连接最后两项：Dad, Mum and me。'),
    L({ en: 'Brothers and sisters', zh: '兄弟姐妹' }, '哥哥 姐姐 弟弟 妹妹 没有 都', [
      S('我/wǒ 有/yǒu 一/yī 个/gè 哥哥/gēge 和/hé 一/yī 个/gè 妹妹/mèimei 。', 'I have an older brother and a younger sister.', ['I have a big brother and a little sister.']),
      S('你/nǐ 有/yǒu 姐姐/jiějie 吗/ma ？', 'Do you have an older sister?', ['Have you got an older sister?', 'Do you have a big sister?']),
      S('我/wǒ 没有/méiyǒu 弟弟/dìdi 。', "I don't have a younger brother.", ['I do not have a younger brother.', "I haven't got a little brother.", "I don't have a little brother."]),
      S('他们/tāmen 都/dōu 是/shì 学生/xuésheng 。', 'They are all students.', ["They're all students."]),
    ],
    'Chinese always says whether a brother or sister is older or younger: 哥哥, 姐姐, 弟弟, 妹妹. The negative of 有 is 没有, never 不有. 都 (all) goes before the verb: 他们都是学生.',
    '英语 brother / sister 不分大小，需要时加 older / younger（或 big / little）。问“有没有”：Do you have …? 否定：I don\'t have … all 放在 be 动词后面：They are all students.'),
    L({ en: 'What are they like?', zh: '他们怎么样？' }, '高 漂亮 小 大 非常 可爱', [
      S('我/wǒ 哥哥/gēge 很/hěn 高/gāo 。', 'My older brother is tall.', ['My big brother is very tall.', 'My older brother is very tall.']),
      S('你/nǐ 妹妹/mèimei 非常/fēicháng 可爱/kě\'ài ！', 'Your younger sister is really cute!', ['Your little sister is very cute!', 'Your younger sister is very cute!']),
      S('她/tā 的/de 家/jiā 很/hěn 大/dà 。', 'Her home is big.', ['Her house is big.', 'Her house is very big.']),
      S('我/wǒ 姐姐/jiějie 很/hěn 漂亮/piàoliang 。', 'My older sister is beautiful.', ['My big sister is very pretty.', 'My older sister is pretty.']),
    ],
    'Adjectives work like verbs: no 是 is needed. Put 很 or 非常 in front: 哥哥很高. A bare 哥哥高 sounds like a comparison ("he is the taller one"), so 很 is added even when you don\'t mean "very".',
    'be 动词 + 形容词：My brother is tall. very / really 放在形容词前：She is very pretty. 形容词没有单复数变化：They are tall.'),
    L({ en: 'Pets', zh: '宠物' }, '猫 狗 只 喜欢 孩子', [
      S('我/wǒ 家/jiā 有/yǒu 一/yī 只/zhī 猫/māo 。', 'We have a cat.', ['My family has a cat.', 'There is a cat in my house.']),
      S('你/nǐ 喜欢/xǐhuan 狗/gǒu 吗/ma ？', 'Do you like dogs?'),
      S('我/wǒ 很/hěn 喜欢/xǐhuan 狗/gǒu 。', 'I really like dogs.', ['I like dogs very much.', 'I like dogs a lot.']),
      S('他们/tāmen 有/yǒu 两/liǎng 个/gè 孩子/háizi 。', 'They have two children.', ['They have two kids.']),
    ],
    'Animals are counted with 只: 一只猫, 两只狗. 很喜欢 means "really like". 喜欢 can be followed by a noun (喜欢狗) or a verb (喜欢学中文).',
    '泛指喜欢某类东西用复数：I like dogs.（不说 I like dog）。a cat / two cats。child 的复数是 children（不规则）。'),
  ]),

  U(5, { en: 'Food and drink', zh: '吃和喝' }, '🍜', 1, 'A1', {
    scene: { en: 'You are ordering lunch in a small restaurant.', zh: '你在一家小饭店点午饭。' },
    goals: [{ en: 'Order food and a drink', zh: '点菜和饮料' }, { en: 'Say what you like and don\'t like', zh: '说你喜欢和不喜欢的东西' }, { en: 'Ask for the bill', zh: '买单' }],
  }, [
    L({ en: 'Drinks', zh: '饮料' }, '喝 水 茶 咖啡 牛奶 杯', [
      S('你/nǐ 喝/hē 什么/shénme ？', 'What would you like to drink?', ['What do you drink?', 'What are you drinking?']),
      S('我/wǒ 喝/hē 茶/chá 。', "I'll have tea.", ['I drink tea.', 'Tea, please.']),
      S('妈妈/māma 喝/hē 咖啡/kāfēi ， 爸爸/bàba 喝/hē 茶/chá 。', 'Mum drinks coffee and Dad drinks tea.', ['Mom drinks coffee, Dad drinks tea.']),
      S('一/yī 杯/bēi 牛奶/niúnǎi 。', 'A glass of milk.', ['A cup of milk.', 'One glass of milk.']),
    ],
    'Verbs never change in Chinese: 我喝, 她喝, 他们喝 all use 喝. Time and tense come from other words. 杯 (cup, glass) is a measure word: 一杯茶 a cup of tea.',
    '一般现在时第三人称单数动词加 -s：Mum drinks coffee. 不可数名词（water, tea, milk, coffee）没有复数，用 a cup of / a glass of 计量。点饮料常说：I\'ll have tea. / Tea, please.'),
    L({ en: 'Rice and noodles', zh: '米饭和面条' }, '吃 米饭 面条 菜 要 想 你们', [
      S('我/wǒ 想/xiǎng 吃/chī 面条/miàntiáo 。', "I'd like to eat noodles.", ['I want to eat noodles.', "I'd like some noodles."]),
      S('你/nǐ 要/yào 米饭/mǐfàn 吗/ma ？', 'Do you want rice?', ['Would you like some rice?', 'Do you want some rice?']),
      S('我/wǒ 不/bù 吃/chī 米饭/mǐfàn 。', "I don't eat rice.", ['I do not eat rice.']),
      S('你们/nǐmen 想/xiǎng 吃/chī 什么/shénme ？', 'What would you like to eat?', ['What do you want to eat?']),
    ],
    '想 is the polite "would like"; 要 is the direct "want" and is fine when ordering. 不 makes habits and wishes negative: 我不吃米饭 (I don\'t eat rice). 你们 is "you" for more than one person.',
    'want / would like + to + 动词：I\'d like to eat noodles. I\'d like = I would like，比 I want 更礼貌。否定习惯用 don\'t / doesn\'t：I don\'t eat rice.'),
    L({ en: 'Fruit', zh: '水果' }, '苹果 香蕉 水果 好吃 甜 太 了', [
      S('我/wǒ 喜欢/xǐhuan 吃/chī 水果/shuǐguǒ 。', 'I like eating fruit.', ['I like fruit.', 'I like to eat fruit.']),
      S('这/zhè 个/gè 苹果/píngguǒ 很/hěn 甜/tián 。', 'This apple is very sweet.', ['This apple is sweet.']),
      S('香蕉/xiāngjiāo 太/tài 甜/tián 了/le ！', 'The banana is too sweet!', ['Bananas are too sweet!']),
      S('中国/Zhōngguó 菜/cài 很/hěn 好吃/hǎochī 。', 'Chinese food is delicious.', ['Chinese food is very tasty.', 'Chinese food is very good.']),
    ],
    '太 … 了 means "too …" (or "so …!"): 太甜了. 这个 is "this one"; put the noun after it: 这个苹果. 好吃 is for food that tastes good; for drinks say 好喝.',
    'like + -ing / to do：I like eating fruit. this + 单数，these + 复数：this apple, these apples。too + 形容词表示“太”：too sweet。'),
    L({ en: 'At the restaurant', zh: '在饭店' }, '饭店 服务员 请 给 买单', [
      S('服务员/fúwùyuán ， 请/qǐng 给/gěi 我/wǒ 一/yī 杯/bēi 水/shuǐ 。', 'Excuse me, could I have a glass of water, please?', ['Waiter, a glass of water, please.', 'Waiter, please give me a glass of water.']),
      S('你们/nǐmen 要/yào 什么/shénme ？', 'What would you like?', ['What do you want?', 'What can I get you?']),
      S('我/wǒ 要/yào 一/yī 个/gè 菜/cài 和/hé 一/yī 杯/bēi 茶/chá 。', "I'd like a dish and a cup of tea.", ['I want one dish and a cup of tea.']),
      S('服务员/fúwùyuán ， 买单/mǎidān ！', 'Can we have the bill, please?', ['The bill, please!', 'Check, please!']),
    ],
    'Call staff with 服务员 (waiter). 请 (please) goes at the start: 请给我… 给 means "give" and also "to / for". 买单 is how you ask for the bill.',
    '点餐：Can I have …, please? / I\'d like …。叫服务员常说 Excuse me。结账：The bill, please.（英式）/ Check, please.（美式）。'),
  ]),

  U(6, { en: 'Time', zh: '时间' }, '⏰', 1, 'A1', {
    scene: { en: 'You and a friend are planning when to meet this week.', zh: '你和朋友在商量这个星期什么时候见面。' },
    goals: [{ en: 'Ask and tell the time', zh: '问时间，说时间' }, { en: 'Talk about days and dates', zh: '说星期和日期' }, { en: 'Say when you do things', zh: '说你什么时候做事' }],
  }, [
    L({ en: "What's the time?", zh: '现在几点？' }, '现在 点 分 半', [
      S('现在/xiànzài 几/jǐ 点/diǎn ？', 'What time is it now?', ['What time is it?']),
      S('现在/xiànzài 三/sān 点/diǎn 。', "It's three o'clock.", ["It's three o'clock now.", 'It is three.']),
      S('现在/xiànzài 两/liǎng 点/diǎn 半/bàn 。', "It's half past two.", ["It's two thirty.", 'It is half past two.']),
      S('现在/xiànzài 十/shí 点/diǎn 十/shí 分/fēn 。', "It's ten past ten.", ["It's ten ten.", 'It is ten past ten.']),
    ],
    'Time goes from big to small: hour, then minutes: 十点十分. Two o\'clock is 两点, not 二点. 半 is "half past".',
    '整点：It\'s three o\'clock. 半点：half past two（英式），two thirty（美式也常用）。几分：ten past ten / ten ten。'),
    L({ en: 'Days of the week', zh: '星期' }, '今天 明天 昨天 星期 星期五 星期六 星期天', [
      S('今天/jīntiān 星期/xīngqī 几/jǐ ？', 'What day is it today?', ["What's the day today?"]),
      S('今天/jīntiān 星期六/xīngqīliù 。', 'Today is Saturday.', ["It's Saturday today."]),
      S('明天/míngtiān 星期天/xīngqītiān 。', 'Tomorrow is Sunday.'),
      S('昨天/zuótiān 星期五/xīngqīwǔ 。', 'Yesterday was Friday.'),
    ],
    'Monday to Saturday are 星期 + 1 to 6 (星期一 … 星期六). Sunday is 星期天. Chinese verbs have no tenses, so 昨天 alone tells you it was in the past. Dates need no 是: 今天星期六.',
    '星期首字母大写：Monday … Sunday。过去用 was：Yesterday was Friday. 表示“在星期几”用 on：on Saturday。'),
    L({ en: 'Dates and birthdays', zh: '日期和生日' }, '月 号 生日 年', [
      S('今天/jīntiān 几/jǐ 月/yuè 几/jǐ 号/hào ？', "What's the date today?", ['What is the date today?']),
      S('今天/jīntiān 十二/shí\'èr 月/yuè 十九/shíjiǔ 号/hào 。', 'Today is December the nineteenth.', ['Today is the nineteenth of December.', "It's December 19th today."]),
      S('你/nǐ 的/de 生日/shēngrì 是/shì 几/jǐ 月/yuè 几/jǐ 号/hào ？', 'When is your birthday?', ["When's your birthday?"]),
      S('我/wǒ 的/de 生日/shēngrì 是/shì 五/wǔ 月/yuè 八/bā 号/hào 。', 'My birthday is on the eighth of May.', ['My birthday is May 8th.', 'My birthday is on May the eighth.']),
    ],
    'Months are numbers + 月: 一月 January … 十二月 December. Dates go year → month → day: 2026年12月19号. 号 is used in speech; 日 in writing.',
    '月份首字母大写：January … December。日期用序数词：the nineteenth of December（英式）/ December 19th（美式）。生日在某天用 on：My birthday is on May 8th.'),
    L({ en: 'Morning and evening', zh: '早上和晚上' }, '早上 中午 晚上 时候 上课 睡觉', [
      S('你/nǐ 什么/shénme 时候/shíhou 上课/shàngkè ？', 'When do you have class?', ['When are your classes?', 'What time do you have class?']),
      S('我/wǒ 早上/zǎoshang 八/bā 点/diǎn 上课/shàngkè 。', 'I have class at eight in the morning.', ['My class is at 8 in the morning.']),
      S('我/wǒ 晚上/wǎnshang 十/shí 点/diǎn 睡觉/shuìjiào 。', 'I go to bed at ten in the evening.', ['I go to sleep at ten at night.', 'I sleep at ten in the evening.']),
      S('中午/zhōngwǔ 你/nǐ 吃/chī 什么/shénme ？', 'What do you eat for lunch?', ['What do you have for lunch?', 'What do you eat at noon?']),
    ],
    'When something happens goes BEFORE the verb: 我晚上十点睡觉 (I evening ten o\'clock sleep). Never put the time at the end as in English. 什么时候 means "when".',
    '英语时间状语通常放句尾：I go to bed at ten. 钟点前用 at，一天中的时段用 in：in the morning, in the evening（但 at night）。'),
  ]),

  U(7, { en: 'Places', zh: '地方' }, '🗺️', 1, 'A1', {
    scene: { en: 'You are lost and ask someone how to get to the hospital.', zh: '你迷路了，向别人问去医院怎么走。' },
    goals: [{ en: 'Ask where a place is', zh: '问一个地方在哪儿' }, { en: 'Understand left, right, near and far', zh: '听懂左边、右边、近和远' }, { en: 'Say how you will get there', zh: '说你怎么去' }],
  }, [
    L({ en: 'Going places', zh: '去哪儿' }, '学校 医院 商店 去 来 这儿', [
      S('你/nǐ 去/qù 哪儿/nǎr ？', 'Where are you going?'),
      S('我/wǒ 去/qù 学校/xuéxiào 。', "I'm going to school.", ['I go to school.']),
      S('他/tā 去/qù 医院/yīyuàn 。', "He's going to the hospital.", ['He goes to the hospital.']),
      S('请/qǐng 来/lái 这儿/zhèr 。', 'Please come here.', ['Come here, please.']),
    ],
    '去 (go) and 来 (come) take the place directly, with no word for "to": 去学校. 这儿 (here) and 那儿 (there) are everyday Beijing forms.',
    'go to + 地点：I\'m going to school. 注意：go to school / go home（home 前不加 to）。正在去：I\'m going …（现在进行时）。'),
    L({ en: 'Where is it?', zh: '在哪儿？' }, '书 桌子 椅子 上 下面 里', [
      S('书/shū 在/zài 哪儿/nǎr ？', 'Where is the book?', ['Where are the books?']),
      S('书/shū 在/zài 桌子/zhuōzi 上/shàng 。', 'The book is on the table.', ['The books are on the table.', 'The book is on the desk.']),
      S('猫/māo 在/zài 椅子/yǐzi 下面/xiàmian 。', 'The cat is under the chair.'),
      S('我/wǒ 的/de 书/shū 在/zài 家/jiā 里/lǐ 。', 'My book is at home.', ['My books are at home.']),
    ],
    'Thing + 在 + place + position word: 书在桌子上 (book at table-on). The position word (上 on, 下面 under, 里 in) comes AFTER the place.',
    '介词放在地点前面：on the table, under the chair, in the box。at home（不加 the）。问在哪儿：Where is …?'),
    L({ en: 'Left and right', zh: '左边和右边' }, '前面 后面 左边 右边 旁边 离 近 远', [
      S('医院/yīyuàn 在/zài 学校/xuéxiào 前面/qiánmian 。', 'The hospital is in front of the school.'),
      S('商店/shāngdiàn 在/zài 左边/zuǒbian 。', 'The shop is on the left.', ['The store is on the left.']),
      S('我/wǒ 家/jiā 离/lí 学校/xuéxiào 很/hěn 近/jìn 。', 'My home is near the school.', ['My house is close to the school.', 'My home is very close to school.']),
      S('饭店/fàndiàn 在/zài 医院/yīyuàn 旁边/pángbiān 。', 'The restaurant is next to the hospital.'),
    ],
    'A 离 B 很近 / 很远 = A is close to / far from B. Position words follow the place: 学校前面 (in front of the school), 医院旁边 (next to the hospital).',
    '方位：in front of（在…前面）、behind（在…后面）、next to（在…旁边）、on the left / right。距离：near / close to（近），far from（远）。'),
    L({ en: 'Getting there', zh: '怎么去' }, '坐 出租车 公共汽车 飞机 火车 怎么', [
      S('你/nǐ 怎么/zěnme 去/qù 学校/xuéxiào ？', 'How do you get to school?', ['How do you go to school?']),
      S('我/wǒ 坐/zuò 公共汽车/gōnggòngqìchē 去/qù 学校/xuéxiào 。', 'I go to school by bus.', ['I take the bus to school.']),
      S('我们/wǒmen 坐/zuò 飞机/fēijī 去/qù 北京/Běijīng 。', "We're flying to Beijing.", ['We go to Beijing by plane.', 'We are going to Beijing by plane.']),
      S('他/tā 坐/zuò 出租车/chūzūchē 来/lái 。', "He's coming by taxi.", ['He comes by taxi.', 'He is taking a taxi.']),
    ],
    'How you travel comes before where you go: 坐飞机去北京 (sit plane go Beijing). 坐 ("sit") is used for buses, trains, planes and taxis. 怎么 + verb asks "how": 怎么去?',
    '交通方式：by bus / by train / by plane / by taxi（by 后不加 a / the）；也可说 take the bus。问怎么去：How do you get to …?'),
  ]),

  U(8, { en: 'Shopping', zh: '买东西' }, '🛍️', 2, 'A2', {
    scene: { en: 'You are buying clothes at a market.', zh: '你在市场上买衣服。' },
    goals: [{ en: 'Ask how much things cost', zh: '问价钱' }, { en: 'Talk about colours and say something is too expensive', zh: '说颜色，说太贵了' }, { en: 'Pay and get your change', zh: '付钱，找零' }],
  }, [
    L({ en: 'How much is it?', zh: '多少钱？' }, '买 东西 卖 钱 块', [
      S('你/nǐ 买/mǎi 什么/shénme ？', 'What are you buying?', ['What do you want to buy?']),
      S('我/wǒ 去/qù 商店/shāngdiàn 买/mǎi 东西/dōngxi 。', "I'm going to the shop to buy some things.", ["I'm going shopping.", 'I go to the shop to buy things.']),
      S('这/zhè 个/gè 多少/duōshao 钱/qián ？', 'How much is this?', ['How much does this cost?']),
      S('十/shí 块/kuài 钱/qián 。', 'Ten yuan.', ['10 yuan.', 'Ten kuai.']),
    ],
    'The currency is the yuan (元). In speech people say 块: 十块钱 (ten yuan). Purpose follows the place: 去商店买东西 (go to the shop to buy things).',
    '问价钱：How much is this? / How much does it cost? 回答：It\'s ten yuan. 目的用 to + 动词：I\'m going to the shop to buy some things.'),
    L({ en: 'Clothes', zh: '衣服' }, '衣服 件 裤子 鞋 双 穿', [
      S('我/wǒ 想/xiǎng 买/mǎi 一/yī 件/jiàn 衣服/yīfu 。', "I'd like to buy some clothes.", ['I want to buy a top.', "I'd like to buy a shirt."]),
      S('这/zhè 双/shuāng 鞋/xié 很/hěn 漂亮/piàoliang 。', 'These shoes are very nice.', ['These shoes are beautiful.', 'This pair of shoes is very nice.']),
      S('她/tā 穿/chuān 什么/shénme ？', 'What is she wearing?', ['What does she wear?']),
      S('我/wǒ 喜欢/xǐhuan 这/zhè 件/jiàn 衣服/yīfu 。', 'I like this top.', ['I like this shirt.', 'I like these clothes.']),
    ],
    'Measure words carry meaning: 件 for clothes worn on the top half, 双 for pairs (鞋, chopsticks), 条 for trousers. 这 + measure word + noun: 这双鞋 (this pair of shoes).',
    'clothes（衣服）永远是复数。成对的东西：a pair of shoes / trousers，trousers 本身也是复数：These trousers are nice. 穿着：She is wearing a red dress.'),
    L({ en: 'Colours and prices', zh: '颜色和价钱' }, '贵 便宜 颜色 红色 蓝色 白色 黑色', [
      S('这/zhè 件/jiàn 衣服/yīfu 太/tài 贵/guì 了/le ！', 'This top is too expensive!', ["It's too expensive!", 'These clothes are too expensive!']),
      S('有/yǒu 便宜/piányi 一点儿/yīdiǎnr 的/de 吗/ma ？', 'Do you have a cheaper one?', ['Do you have anything cheaper?', 'Is there a cheaper one?']),
      S('你/nǐ 喜欢/xǐhuan 什么/shénme 颜色/yánsè ？', 'What colour do you like?', ['What color do you like?', 'Which colour do you like?']),
      S('我/wǒ 喜欢/xǐhuan 蓝色/lánsè 。', 'I like blue.'),
    ],
    'Adjective + 一点儿 means "a bit more …": 便宜一点儿 (a bit cheaper). Add 的 to make "one": 便宜一点儿的 (a cheaper one). Colours end in 色 (colour): 红色, 蓝色.',
    '比较级：cheap → cheaper，expensive → more expensive。问有没有：Do you have a cheaper one? 颜色英式 colour，美式 color。'),
    L({ en: 'Paying', zh: '付钱' }, '可以 手机 支付 找 一共 用', [
      S('一共/yīgòng 多少/duōshao 钱/qián ？', 'How much is it altogether?', ['How much is it in total?']),
      S('一共/yīgòng 五十/wǔshí 块/kuài 。', "It's fifty yuan altogether.", ['Fifty yuan altogether.', 'Fifty yuan in total.']),
      S('我/wǒ 可以/kěyǐ 用/yòng 手机/shǒujī 支付/zhīfù 吗/ma ？', 'Can I pay by phone?', ['Can I pay with my phone?']),
      S('找/zhǎo 你/nǐ 五/wǔ 块/kuài 。', "Here's five yuan change.", ['Your change is five yuan.', 'Five yuan change.']),
    ],
    '可以 asks for permission: 我可以…吗? (may I…?). 用 means "use / with": 用手机支付 (pay with a phone). In China, paying by phone is everywhere.',
    '请求许可：Can I …? / May I …? 付款方式：pay by card / by phone / in cash。一共：altogether / in total。找零：Here\'s your change.'),
  ]),

  U(9, { en: 'Daily life', zh: '日常生活' }, '🏀', 2, 'A2', {
    scene: { en: 'You invite a friend to do something fun this weekend.', zh: '你邀请朋友这个周末一起去玩。' },
    goals: [{ en: 'Describe your daily routine', zh: '说说你每天做什么' }, { en: 'Talk about hobbies and sports', zh: '聊爱好和运动' }, { en: 'Invite someone, and accept or say no politely', zh: '邀请别人，礼貌地接受或拒绝' }],
  }, [
    L({ en: 'My day', zh: '我的一天' }, '起床 工作 学习 每天 回家', [
      S('我/wǒ 每天/měitiān 早上/zǎoshang 六/liù 点/diǎn 起床/qǐchuáng 。', 'I get up at six every morning.', ['I get up at 6 every morning.']),
      S('他/tā 在/zài 医院/yīyuàn 工作/gōngzuò 。', 'He works at a hospital.', ['He works in a hospital.']),
      S('你/nǐ 每天/měitiān 学习/xuéxí 汉语/Hànyǔ 吗/ma ？', 'Do you study Chinese every day?'),
      S('我/wǒ 晚上/wǎnshang 七/qī 点/diǎn 回家/huíjiā 。', 'I go home at seven in the evening.', ['I go home at 7 pm.']),
    ],
    'Where you do something comes before the verb with 在: 在医院工作 (at hospital work). The order is: who + when + where + what: 我每天早上在家学习.',
    '一般现在时描述日常习惯：I get up at six. 第三人称单数加 -s：He works at a hospital. every day / every morning 一般放句尾。'),
    L({ en: 'Free time', zh: '业余时间' }, '看 电视 听 音乐 唱歌 跳舞', [
      S('我/wǒ 喜欢/xǐhuan 听/tīng 音乐/yīnyuè 。', 'I like listening to music.', ['I like to listen to music.']),
      S('她/tā 每天/měitiān 晚上/wǎnshang 看/kàn 电视/diànshì 。', 'She watches TV every evening.', ['She watches TV every night.']),
      S('你/nǐ 喜欢/xǐhuan 唱歌/chànggē 吗/ma ？', 'Do you like singing?', ['Do you like to sing?']),
      S('我/wǒ 不/bù 喜欢/xǐhuan 跳舞/tiàowǔ 。', "I don't like dancing.", ['I do not like dancing.', "I don't like to dance."]),
    ],
    '喜欢 can be followed by a whole activity: 喜欢听音乐. 看 covers watch, read and look: 看电视, 看书. Many activities are verb + object words: 唱歌 (sing song), 跳舞 (jump dance).',
    'like + -ing：I like listening to music. 固定搭配：watch TV, listen to music（listen 后面要加 to）, read a book。'),
    L({ en: 'Sports', zh: '运动' }, '跑步 游泳 打 篮球 踢 足球 能', [
      S('你/nǐ 会/huì 游泳/yóuyǒng 吗/ma ？', 'Can you swim?'),
      S('我/wǒ 喜欢/xǐhuan 打/dǎ 篮球/lánqiú 。', 'I like playing basketball.', ['I like to play basketball.']),
      S('他们/tāmen 星期六/xīngqīliù 踢/tī 足球/zúqiú 。', 'They play football on Saturdays.', ['They play soccer on Saturday.', 'They play football on Saturday.']),
      S('今天/jīntiān 我/wǒ 不/bù 能/néng 跑步/pǎobù 。', "I can't run today.", ['I cannot go running today.', "I can't go running today."]),
    ],
    '打 is used for ball games played with the hands (打篮球), 踢 for football (踢足球). 会 = can because you learnt how; 能 = can because you are able or allowed right now: 我会游泳, 但是今天不能游泳.',
    'play + 球类运动（不加 the）：play basketball, play football。go + -ing：go swimming, go running。能力用 can：Can you swim?'),
    L({ en: "Let's go together", zh: '一起去吧' }, '一起 吧 时间 有空 电影', [
      S('我们/wǒmen 一起/yīqǐ 看/kàn 电影/diànyǐng 吧/ba ！', "Let's watch a film together!", ["Let's watch a movie together!"]),
      S('你/nǐ 明天/míngtiān 有空/yǒukòng 吗/ma ？', 'Are you free tomorrow?'),
      S('好/hǎo 的/de ！', 'OK!', ['Sure!', 'Great!', 'All right!']),
      S('对不起/duìbuqǐ ， 我/wǒ 没有/méiyǒu 时间/shíjiān 。', "Sorry, I don't have time.", ["Sorry, I haven't got time.", "Sorry, I'm busy."]),
    ],
    '吧 at the end turns a sentence into a suggestion: 我们一起去吧 (let\'s go together). 一起 (together) goes before the verb. 好的 is a friendly "OK".',
    '建议用 Let\'s + 动词原形：Let\'s watch a film! 问有没有空：Are you free tomorrow? 礼貌拒绝：Sorry, I can\'t. / Sorry, I don\'t have time.'),
  ]),

  U(10, { en: 'Weather and travel', zh: '天气和旅行' }, '✈️', 2, 'A2', {
    scene: { en: 'A friend asks about a trip you took and your plans for next month.', zh: '朋友问你上次的旅行和下个月的计划。' },
    goals: [{ en: 'Talk about the weather', zh: '谈天气' }, { en: 'Say where you went and what you have done', zh: '说你去过哪儿、做过什么' }, { en: 'Talk about plans and give reasons', zh: '说计划，说原因' }],
  }, [
    L({ en: 'The weather', zh: '天气' }, '天气 热 冷 下雨 怎么样 冬天', [
      S('今天/jīntiān 天气/tiānqì 怎么样/zěnmeyàng ？', "What's the weather like today?", ['How is the weather today?']),
      S('今天/jīntiān 很/hěn 热/rè 。', "It's hot today.", ["It's very hot today."]),
      S('明天/míngtiān 会/huì 下雨/xiàyǔ 。', 'It will rain tomorrow.', ["It's going to rain tomorrow."]),
      S('北京/Běijīng 的/de 冬天/dōngtiān 很/hěn 冷/lěng 。', 'Winter in Beijing is cold.', ['Beijing winters are very cold.', 'In Beijing, winter is very cold.']),
    ],
    '怎么样 asks "how is it?": 天气怎么样? 会 can also mean "will probably": 明天会下雨. Weather words act like adjectives, so use 很: 今天很热.',
    '谈天气用 it 作主语：It\'s hot. It will rain. 问天气：What\'s the weather like? 季节 winter, summer 前一般不加冠词：Winter in Beijing is cold.'),
    L({ en: 'Last year', zh: '去年' }, '去年 已经 旅游 上海 饭 没', [
      S('我/wǒ 去年/qùnián 去/qù 了/le 上海/Shànghǎi 。', 'I went to Shanghai last year.', ['Last year I went to Shanghai.']),
      S('你/nǐ 吃/chī 饭/fàn 了/le 吗/ma ？', 'Have you eaten?', ['Have you eaten yet?', 'Did you eat?']),
      S('我/wǒ 已经/yǐjīng 吃/chī 了/le 。', "I've already eaten.", ['I have already eaten.']),
      S('我/wǒ 没/méi 吃/chī 饭/fàn 。', "I haven't eaten.", ["I didn't eat.", 'I have not eaten.']),
    ],
    '了 after a verb shows the action is completed: 我去了上海. The negative uses 没 and drops 了: 我没吃饭 (never 我没吃了). 你吃饭了吗? is also a friendly greeting, like "how are you?".',
    '一般过去时：动词加 -ed，常用动词不规则：go → went, eat → ate。现在完成时 have + 过去分词：I\'ve already eaten. Have you eaten yet? 否定：I haven\'t eaten.'),
    L({ en: 'Have you ever…?', zh: '你去过吗？' }, '过 比 觉得 有意思 最', [
      S('你/nǐ 去/qù 过/guo 中国/Zhōngguó 吗/ma ？', 'Have you ever been to China?', ['Have you been to China?']),
      S('我/wǒ 没/méi 去/qù 过/guo 。', "I've never been.", ["No, I haven't.", 'I have never been there.']),
      S('北京/Běijīng 比/bǐ 上海/Shànghǎi 冷/lěng 。', 'Beijing is colder than Shanghai.'),
      S('我/wǒ 觉得/juéde 汉语/Hànyǔ 很/hěn 有意思/yǒuyìsi 。', 'I think Chinese is very interesting.', ['I find Chinese very interesting.', 'I think Chinese is interesting.']),
    ],
    'Verb + 过 = "have ever done": 去过中国. Negative: 没 + verb + 过. Comparisons: A 比 B + adjective, with no 很: 北京比上海冷 (never 北京比上海很冷). 觉得 means "think / feel" for opinions.',
    '经历：Have you ever been to …? 回答：Yes, I have. / No, I\'ve never been. 比较级：短形容词加 -er（colder），长形容词加 more（more interesting）+ than。表达看法：I think …'),
    L({ en: 'Plans and reasons', zh: '计划和原因' }, '因为 所以 下 准备 考试 为什么', [
      S('下/xià 个/gè 月/yuè 我/wǒ 要/yào 去/qù 北京/Běijīng 。', "I'm going to Beijing next month.", ["Next month I'm going to Beijing.", 'I will go to Beijing next month.']),
      S('你/nǐ 为什么/wèishénme 学/xué 汉语/Hànyǔ ？', 'Why do you study Chinese?', ['Why are you learning Chinese?']),
      S('因为/yīnwèi 我/wǒ 想/xiǎng 去/qù 中国/Zhōngguó 工作/gōngzuò 。', 'Because I want to work in China.', ['Because I want to go and work in China.']),
      S('因为/yīnwèi 下雨/xiàyǔ ， 所以/suǒyǐ 我/wǒ 不/bù 去/qù 了/le 。', "It's raining, so I'm not going any more.", ["Because it's raining, I'm not going.", "It's raining, so I'm not going."]),
    ],
    '要 + verb can mean "going to" for plans: 我要去北京. 下个月 is next month, 下个星期 next week. Chinese happily uses both halves: 因为…所以… (because… so…). 不…了 means "not any more".',
    '计划用 be going to + 动词：I\'m going to visit Beijing. 原因：because；结果：so。注意：英语里 because 和 so 不能在同一句里一起用（中文“因为…所以…”可以）。'),
  ]),
];

export const LESSONS: LangLesson[] = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (lessonId: string) => UNITS.find((u) => u.lessons.some((l) => l.id === lessonId));
export const SENTENCES: LangSentence[] = LESSONS.flatMap((l) => l.sentences);
export const sentenceById = (id: string) => SENTENCES.find((s) => s.id === id);

/** Units open without Plus. */
export const LANG_FREE_UNITS = 2;
export const langLessonOpen = (lessonId: string, pro: boolean) => pro || (unitOf(lessonId)?.n ?? 99) <= LANG_FREE_UNITS;

/** Text helpers. */
export const zhText = (s: LangSentence) => s.tokens.map((t) => t.zh).join('');
export const pyText = (s: LangSentence) => s.tokens.map((t) => (t.punct ? t.zh.replace('。', '.').replace('？', '?').replace('！', '!').replace('，', ',').replace('、', ',').replace('：', ':') : ` ${t.py}`)).join('').trim();
export const wordsOf = (lesson: LangLesson): LangWord[] => lesson.words.map((z) => WORD[z]!).filter(Boolean);
export const nameOf = (zh: string) => NAMES[zh];
export { sentenceCount as SENTENCE_COUNT };
