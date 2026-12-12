import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import lexicon from 'chinese-lexicon';
import getRadical from 'cnchar-radical';

const require = createRequire(import.meta.url);
const source = dirname(require.resolve('hanzi-writer-data/package.json'));
const output = fileURLToPath(new URL('../public/writing-data/', import.meta.url));
const notice =
  '2026-12-13: regrouped Hanzi Writer Data 2.0.1 into 64 JSON files, sorting by Unicode code point and retaining stroke outlines and medians. © 1999 Arphic Technology Co., Ltd. and © 2016 Shaunak Kishore. Arphic Public License, see ARPHICPL.TXT.';

// GB 2312 levels 1 and 2. Five slots at the end of level 1 are unassigned.
const base = new Set();
const decoder = new TextDecoder('gb18030', { fatal: true });
for (let row = 0xb0; row <= 0xf7; row++) {
  for (let col = 0xa1; col <= (row === 0xd7 ? 0xf9 : 0xfe); col++) {
    base.add(decoder.decode(new Uint8Array([row, col])));
  }
}
if (base.size !== 6763) throw new Error('GB 2312 decoding failed');

// Fill gaps in the bundled dictionaries. Give a single common reading for
// lookup, while lesson words and sentences determine contextual readings.
const readings = {
  劐: 'huō',
  阢: 'wù',
  墼: 'jī',
  坶: 'mǔ',
  垸: 'yuàn',
  墚: 'liáng',
  茺: 'chōng',
  荮: 'zhòu',
  莶: 'xiān',
  葜: 'qiā',
  蒈: 'kǎi',
  掭: 'tiàn',
  撖: 'hàn',
  嗌: 'ài',
  岈: 'yá',
  岜: 'bā',
  崾: 'yǎo',
  馇: 'chā',
  怊: 'chāo',
  沲: 'tuó',
  浞: 'zhuó',
  缍: 'duǒ',
  桊: 'juàn',
  楱: 'zòu',
  榍: 'xiè',
  轷: 'hū',
  軎: 'wèi',
  犋: 'jù',
  毪: 'mú',
  肷: 'qiǎn',
  脎: 'sà',
  肀: 'yù',
  泶: 'xué',
  砘: 'dùn',
  碹: 'xuàn',
  碥: 'biǎn',
  罱: 'lǎn',
  铘: 'yé',
  铴: 'tāng',
  锍: 'liǔ',
  锪: 'huō',
  镙: 'luó',
  鹱: 'hù',
  疰: 'zhù',
  痃: 'xuán',
  癍: 'bān',
  耖: 'chào',
  耠: 'huō',
  耢: 'lào',
  耥: 'tǎng',
  耱: 'mò',
  筻: 'gàng',
  筢: 'pá',
  箅: 'bì',
  箢: 'yuān',
  舯: 'zhōng',
  舾: 'xī',
  鐾: 'bèi',
  鲴: 'gù',
  鲺: 'shī',
  鳋: 'sāo',
  鳘: 'mǐn',
  鞒: 'qiáo',
  鞔: 'mán',
  齄: 'zhā',
  儿: 'ér',
  鄂: 'è',
  奥: 'ào',
  炔: 'quē',
  卜: 'bǔ',
  疸: 'dǎn',
  长: 'cháng',
  着: 'zhe',
  重: 'zhòng',
  相: 'xiāng',
  转: 'zhuǎn',
  腊: 'là',
  冯: 'féng',
  仆: 'pú',
  呵: 'hē',
  贾: 'jiǎ',
  怔: 'zhèng',
  菲: 'fēi',
  佛: 'fó',
  炸: 'zhá',
};

const shape = {};
for (const char of '丨丿丶匚刂亠冫冖讠卩阝廴艹扌彳彡犭夂饣忄丬氵宀辶彐屮纟灬礻疒衤刀') {
  shape[char] = { radical: char, struct: '独体结构' };
}
for (const [struct, entries] of Object.entries({
  左右结构: '棒木 爆火 钞钅 仇亻 刺刂 弹弓 赌贝 棍木 剑刂 狙犭 炮火 枪木 死歹 酮酉 硝石 淫氵 炸火',
  上下结构: '币巾 毒母 箭竹 杀木 驽马 合口 最日',
  独体结构: '叉又 我戈 事亅 年干 天大 果木 见见 再冂',
  半包围结构: '周冂',
})) {
  for (const [char, radical] of entries.split(' ')) shape[char] = { radical, struct };
}

// Filter the lexicon's candidate lists down to short, familiar words. Match
// the reading of this character within each word (e.g. 长度, not 长官).
const skipWord =
  /妈的|操你|操他|屌|妓|猥亵|淫|嫖|贱人|混蛋|笨蛋|蠢货|傻逼|强奸|性欲|乳房|胸部|屁股|阴茎|阴道|性交|性爱|色情|卖身|毒品|吸毒|纳粹|赌博|精液|干掉|暴君|[死杀枪炮屁屎尸]|孬种|傻子|蠢驴|猪头|小子|老娘|瞎子/;
const skipGloss =
  /vulgar|obscene|derogatory|penis|vagina|porn|fuck|prostitut|intercourse|genital|bitch|masturbat|expletive|dialect|transliteration/i;
// Common proper names, neutral tones and everyday expressions which are
// missing or low in the source rankings.
const preferred = {
  的: '我的 好的',
  一: '一起 一天',
  是: '是的 但是',
  了: '好了 到了',
  人: '家人 人们',
  个: '个人 各个',
  中: '中心 中国',
  和: '和平 和气',
  国: '国家 中国',
  以: '可以 以前',
  行: '行走 行动',
  都: '都是 都有',
  又: '又见 又来',
  很: '很好 很多',
  太: '太阳 太空',
  斯: '斯文',
  二: '第二 二月',
  比: '比较 比赛',
  小: '小心 小时',
  让: '让步 礼让',
  期: '日期 期待',
  便: '方便 便利',
  罗: '罗列 罗盘',
  克: '克服 千克',
  呢: '你呢',
  吗: '好吗 在吗',
  吧: '走吧 好吧',
  亲: '亲人 亲切',
  干: '干活 能干',
  给: '交给 送给',
  京: '北京 南京',
  河: '河流 黄河',
  热: '热水 热情',
  雷: '打雷 雷声',
  汉: '汉字 汉语',
  死: '生死 死角',
  杀: '杀菌 消杀',
  枪: '水枪',
  炮: '鞭炮 礼炮',
  尼: '尼龙 尼姑',
  欧: '欧洲 欧元',
  俄: '俄语 俄文',
  洛: '洛阳 洛河',
  宋: '宋朝 宋词',
  宫: '故宫 宫殿',
  佛: '佛像 佛教',
  娘: '新娘 爹娘',
  勒: '勾勒',
  掉: '掉落 扔掉',
  朱: '朱红 朱砂',
  吴: '吴语 吴国',
  赵: '姓赵 赵国',
  蒋: '姓蒋',
  莱: '蓬莱',
  韩: '韩语 韩国',
  玛: '玛瑙',
  弗: '弗如',
  瑞: '瑞雪 祥瑞',
  秦: '秦朝 秦岭',
  艘: '一艘 两艘',
  腊: '腊月 腊肉',
  彭: '姓彭',
  曹: '姓曹',
  孟: '孟子 孟春',
  娜: '娜娜',
  邓: '姓邓',
  澳: '澳门 澳洲',
  魏: '北魏 魏国',
  吾: '吾辈',
  沈: '沈阳 姓沈',
  穆: '肃穆',
  吕: '姓吕',
  冯: '姓冯',
  袁: '姓袁',
  仆: '仆人',
  郭: '姓郭 城郭',
  呵: '呵护 呵气',
  翰: '翰林',
  傅: '师傅 姓傅',
  璃: '琉璃 玻璃',
  鹏: '大鹏',
  薛: '姓薛',
  卿: '爱卿',
  冈: '山冈',
  贾: '姓贾',
  锡: '锡纸 无锡',
  潘: '姓潘',
  啥: '为啥',
  禧: '千禧',
  玑: '珠玑',
  棵: '一棵 两棵',
  浙: '浙江',
  妮: '妮子',
  圳: '深圳',
  谭: '姓谭',
  甫: '杜甫',
  陕: '陕西',
  浦: '浦东',
  萍: '浮萍',
  怔: '发怔',
};
function exampleWords(char, pinyin) {
  const examples = [];
  for (const { word } of lexicon.getEntries(char)[0]?.statistics?.topWords || []) {
    if (!/^\p{Unified_Ideograph}{2}$/u.test(word) || !word.includes(char) || skipWord.test(word)) continue;
    const entry = lexicon
      .getEntries(word)
      .find(
        (e) =>
          e.simp === word &&
          !/[A-Z]/.test(e.pinyin) &&
          e.pinyin.replaceAll("'", '').split('\u200b')[word.indexOf(char)] === pinyin,
      );
    if (!entry || skipGloss.test(entry.definitions.join(' '))) continue;
    const { hskLevel, bookWordRank, movieWordRank } = entry.statistics;
    const frequency = Math.min(bookWordRank || Infinity, movieWordRank || Infinity);
    if (hskLevel > 6 && frequency > 25_000) continue;
    examples.push({ word, hskLevel });
  }
  const common = examples.sort((a, b) => a.hskLevel - b.hskLevel).map((e) => e.word);
  return [...new Set([...(preferred[char]?.split(' ') || []), ...common])].slice(0, 3);
}

const index = {};
const shards = Array.from({ length: 64 }, () => ({ _notice: notice }));
// Use code point order in exported files. Frequency tables stay outside the app.
const chars = readdirSync(source)
  .filter((file) => /^\p{Unified_Ideograph}\.json$/u.test(file))
  .map((file) => file.slice(0, -5))
  .sort((a, b) => a.codePointAt(0) - b.codePointAt(0));

for (const char of chars) {
  const { radical, struct: structure } = shape[char] || getRadical(char)[0];
  // Include additional simplified characters where both sources have entries.
  if (!base.has(char) && !(lexicon.simpDict[char] && radical && structure)) continue;
  const pinyin = readings[char] || lexicon.getEntries(char)[0]?.pinyin.toLowerCase();
  if (!pinyin || !radical || !structure) throw new Error('Missing dictionary data for ' + char);

  const { strokes, medians } = JSON.parse(readFileSync(join(source, char + '.json'), 'utf8'));
  const validPath = (path) => /^M [MLCQZ0-9. -]+Z$/.test(path);
  const validPoint = (point) => point.length === 2 && point.every(Number.isFinite);
  if (
    !strokes.length ||
    strokes.length !== medians.length ||
    !strokes.every(validPath) ||
    !medians.every((line) => line.length >= 2 && line.every(validPoint))
  ) {
    throw new Error('Invalid strokes for ' + char);
  }
  const words = exampleWords(char, pinyin);
  index[char] = { pinyin, radical, structure: structure.replace(/结构$/, ''), count: strokes.length, words };
  shards[char.codePointAt(0) % 64][char] = { strokes, medians };
}

for (const char of base) {
  if (!index[char]) throw new Error('Missing GB 2312 character ' + char);
}
for (const [char, { words }] of Object.entries(index)) {
  if (!words.every((w) => w.includes(char) && w.length === 2 && [...w].every((c) => index[c]))) {
    throw new Error('Invalid example word for ' + char);
  }
}
mkdirSync(output, { recursive: true });
for (const [id, shard] of shards.entries()) {
  writeFileSync(join(output, id + '.json'), JSON.stringify(shard));
}
writeFileSync(join(output, 'index.json'), JSON.stringify(index));
copyFileSync(join(source, 'ARPHICPL.TXT'), join(output, 'ARPHICPL.TXT'));
copyFileSync(require.resolve('cnchar-radical/LICENSE'), join(output, 'cnchar-MIT.txt'));
console.log('Local writing data prepared for', Object.keys(index).length, 'characters.');
