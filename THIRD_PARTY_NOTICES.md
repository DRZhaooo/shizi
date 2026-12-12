# 拾字的许可与数据来源

拾字的应用代码、独立编写的课程与知识卡采用 [MIT 许可](LICENSE)。下列数据和依赖各自保留原许可。分发静态站时，请同时保留构建生成的 `licenses.txt`、`writing-data/credits.txt` 与同目录下的许可文件。

## 字形与笔顺

[笔画分片](public/writing-data/) 中的 `0.json` 至 `63.json` 采用 **[Arphic Public License](public/writing-data/ARPHICPL.TXT)**。

- 字形来自 David Chanin 维护的 [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data#license) 2.0.1，经由 Shaunak Kishore 的 [Make Me a Hanzi 图形数据](https://github.com/skishore/makemeahanzi/blob/master/COPYING) 提取自文鼎 PL KaitiM GB 与 PL UKai 字型。文鼎字型版权归 Arphic Technology Co., Ltd.（1999）所有。
- 拾字选取 6,816 个汉字，保留笔画轮廓与中线，按 Unicode 码位排序，并按码位除以 64 的余数分片。每个分片开头的 `_notice` 记录修改方式与日期。
- 复制或修改分片时，请原样附上 `ARPHICPL.TXT`，标明修改内容和日期，并按同一许可提供修改后的字形数据。字形文件按现状提供，不附带担保。

## 检索字表与常用字

[字库索引](public/writing-data/index.json) 和 [常用千字](app/data/characters.ts) 中的词表数据按 **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)** 共享。再次发布这部分改编数据时，请署名、链接许可、标明改动，并沿用相同许可。文件中的独立程序逻辑仍适用 MIT。

- **字词和读音**取自社区维护、MDBG 发布的 [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)（2019-04-23 版）。该词典沿用 Paul Andrew Denisowski 的 CEDICT（© 1997、1998）。拾字筛选简体字与常用词，按具体读音匹配例词，补录部分读音与短语，并对常用字重新分组。
- **部首和结构**取自 theajack 的 [cnchar-radical](https://github.com/theajack/cnchar) 3.2.6，见 [随附的 MIT 许可](public/writing-data/cnchar-MIT.txt)。拾字统一了结构名称，订正了部分条目，并根据笔画轮廓统计笔画数。
- **选词工具**为 Peter Olson 的 [chinese-lexicon](https://github.com/peterolson/chinese-lexicon) 1.0.43。该工具在数据准备阶段运行，软件包声明使用 [ISC 许可](https://opensource.org/license/isc)。词典内容按上述 CC-CEDICT 条款处理。
- **候选词筛选**参考该工具整合的词频和分级信息。上游列出的统计来源包括 [北京语言大学 BCC 语料库](https://bcc.blcu.edu.cn/)、[Cai 与 Brysbaert 的 SUBTLEX-CH](https://doi.org/10.1371/journal.pone.0010729)、[Jun Da 的汉字频率研究](https://lingua.mtsu.edu/chinese-computing/) 与 [Unicode Unihan](https://www.unicode.org/charts/unihan.html)。拾字不附带这些原始语料、频率数值或排名表。使用原表请查看各自的条款，包括 [Jun Da 的版权说明](https://lingua.mtsu.edu/chinese-computing/copyright.html)。

## 藏画阁与诗词

[古画图录](ARTWORKS.md) 逐件列出来源、署名、馆藏与使用标记，构建时同步到 `art/credits.md`。请随画库保留图录。克利夫兰艺术博物馆的图像使用馆方 [CC0 开放资源](https://www.clevelandart.org/open-access)。其他古画的文件页和公有领域标记见图录里的维基共享资源链接。

[唐诗与宋词节选](app/data/poems.ts) 来自公有领域的古典作品，按通行简体字形整理。各篇注释中列有查阅链接。练习提示和赏读文字由项目编写。

## 前端依赖与插画

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| [React、React DOM 与 Scheduler](https://github.com/facebook/react/blob/main/LICENSE) | 界面与交互 | MIT，Meta Platforms, Inc. and affiliates |
| [Lucide React](https://github.com/lucide-icons/lucide/blob/main/LICENSE) | 界面图标 | ISC，Lucide Contributors。来自 Feather 的部分按 MIT 许可，Cole Bemis |

[构建脚本](scripts/bundle-pages.mjs) 将所用版本的依赖许可全文写入静态站的 `licenses.txt`。具体依赖版本见 [package-lock.json](package-lock.json)。

百字卷和四时画笺的山水插画由 AI 为拾字生成，保存为 WebP。对这些插画中项目方有权许可的部分，沿用项目 MIT 许可。界面调用设备字体和系统语音，项目未打包系统字库或语音文件。
