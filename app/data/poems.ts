export type Verse = { title: string; author: string; line: string; note: string };

// 节选按通行简体字形标点，保留原句中的重复字。各篇附校读链接，赏读提示为原创。
export const poems: Record<'唐诗' | '宋词', Verse[]> = {
  唐诗: [
    // https://www.wenmai.net/quantangshi/poems/7635
    {
      title: '春晓',
      author: '孟浩然',
      line: '夜来风雨声，花落知多少。',
      note: '从昨夜听见的雨声，想到今晨还没看见的落花，末尾的问句给读者留了一幅画。',
    },
    // https://www.wenlinshe.com/chapter/gushici/du-fu-shi-xuan/du-fu-shi-xuan-chun-ye-xi-yu.html
    {
      title: '春夜喜雨',
      author: '杜甫',
      line: '随风潜入夜，润物细无声。',
      note: '把“潜”换成“落”读一遍，听听哪个字更像一场悄悄到来的雨。',
    },
    // https://www.wenmai.net/quantangshi/poems/5733
    {
      title: '山居秋暝',
      author: '王维',
      line: '明月松间照，清泉石上流。',
      note: '先仰头看月光穿过松枝，再低头看泉水流过石头，两行诗就有了高低层次。',
    },
    // https://www.gushiwen.cn/mingju/juv_bd7ebfce9632.aspx
    {
      title: '独坐敬亭山',
      author: '李白',
      line: '相看两不厌，只有敬亭山。',
      note: '一个“相”字让山也回望诗人，试着把窗外的树写成一位老朋友。',
    },
    // https://www.wenmai.net/quantangshi/poems/12896
    {
      title: '登鹳雀楼',
      author: '王之涣',
      line: '白日依山尽，黄河入海流。',
      note: '顺着“尽”和“流”看过去，落日消失在山后，河水却还在往远处走。',
    },
    // https://www.gushiwen.cn/gushiwen_1adb635b84.aspx
    {
      title: '次北固山下',
      author: '王湾',
      line: '海日生残夜，江春入旧年。',
      note: '“残夜”里已经有太阳，“旧年”里已经有春意，写变化时可以让新旧景物同时出现。',
    },
    // https://www.wenmai.net/quantangshi/poems/17792
    {
      title: '江雪',
      author: '柳宗元',
      line: '千山鸟飞绝，万径人踪灭。',
      note: '先找天上的飞鸟，再找路上的脚印，两样都找不到，雪后的寂静就写出来了。',
    },
    // https://www.classicalchineseliterature.org/article.php?article=問劉十九&class=0&lang=cs&p=0
    {
      title: '问刘十九',
      author: '白居易',
      line: '晚来天欲雪，能饮一杯无？',
      note: '先说天快下雪了，再轻轻问一句，像朋友在门口招呼你进屋。',
    },
    // https://www.gushiwen.cn/mingju/juv.aspx?id=fdf6b01307fd
    {
      title: '送杜少府之任蜀州',
      author: '王勃',
      line: '海内存知己，天涯若比邻。',
      note: '把“天涯”和“比邻”放在一起，写出了朋友之间能跨过千里的亲近。',
    },
    // https://www.wenmai.net/quantangshi/poems/1539
    {
      title: '游子吟',
      author: '孟郊',
      line: '慈母手中线，游子身上衣。',
      note: '母亲手里的线连着孩子身上的衣，写牵挂时也可以从一件小物说起。',
    },
  ],
  宋词: [
    // https://www.gushiwen.cn/mingju/juv.aspx?id=ce57cb58c7fb
    {
      title: '清平乐·村居',
      author: '辛弃疾',
      line: '茅檐低小，溪上青青草。',
      note: '视线从低矮的屋檐移向溪边，沿着这一片绿草，还能看见谁？',
    },
    // https://www.sxftc.edu.cn/ggkb/info/1064/1153.htm
    {
      title: '望海潮·东南形胜',
      author: '柳永',
      line: '有三秋桂子，十里荷花。',
      note: '“三秋”点出时节，“十里”铺开水面，两个数词各有用处。',
    },
    // https://www.gushiwen.cn/shiwenv_faf9dc70bff2.aspx
    {
      title: '苏幕遮·燎沉香',
      author: '周邦彦',
      line: '水面清圆，一一风荷举。',
      note: '一个“举”字写活了风里的荷叶，读“一一”时，想象它们一片接一片地抬起来。',
    },
    // https://zh.wikisource.org/zh-hans/如夢令_(李清照)/如夢令_(常記溪亭日暮)
    {
      title: '如梦令·常记溪亭日暮',
      author: '李清照',
      line: '争渡，争渡，惊起一滩鸥鹭。',
      note: '把“争渡”连读两遍再读“惊起”，听听船上的急切怎样传到了水鸟那里。',
    },
    // https://hanyu.baidu.com/shici/detail?pid=ca3b8467ded34e6faacb8bc29fc266da
    {
      title: '天仙子·水调数声持酒听',
      author: '张先',
      line: '云破月来花弄影。',
      note: '“破、来、弄”三个动词，让云、月、花在七个字里接连动起来。',
    },
    // https://www.tsscyq.net/songci/beisong/yuanxi.html
    {
      title: '生查子·元夕',
      author: '欧阳修',
      line: '月上柳梢头，人约黄昏后。',
      note: '用月亮升到柳梢的位置来报时，试着也用一种景物写出傍晚。',
    },
    // https://hanyu.baidu.com/shici/detail?pid=b69c1b9a18c46d02b61382941c2b11c5
    {
      title: '临江仙·梦后楼台高锁',
      author: '晏几道',
      line: '落花人独立，微雨燕双飞。',
      note: '把“独”与“双”圈出来，两只燕子飞过，独自站着的人就更显孤单。',
    },
    // https://longyusheng.org/ci/jiangjie/5.html
    {
      title: '一剪梅·舟过吴江',
      author: '蒋捷',
      line: '红了樱桃，绿了芭蕉。',
      note: '“红”和“绿”后面各加一个“了”，颜色的变化就带出了时间的流逝。',
    },
    // https://www.zgsshh.com/Works_body.asp?id=1178&qx=146
    {
      title: '卜算子·咏梅',
      author: '陆游',
      line: '驿外断桥边，寂寞开无主。',
      note: '从驿站外慢慢走到断桥边，沿着地点的变化，找一找梅花开在哪里。',
    },
    // https://www.gushiwen.cn/shiwenv_632c5beb84eb.aspx
    {
      title: '水调歌头·明月几时有',
      author: '苏轼',
      line: '但愿人长久，千里共婵娟。',
      note: '“千里”把两个人隔开，一个“共”字又让他们望见了同一轮月亮。',
    },
  ],
};
