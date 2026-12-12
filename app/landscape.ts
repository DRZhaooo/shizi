import { today } from './model';

export const numerals = '一二三四五六七八九十';
export const scenes = [
  ['松迎客', '山风吹过老松，第一抹秋色落在江边。'],
  ['瀑穿云', '水从云里来，穿过石缝，落成一道白练。'],
  ['临水阁', '推开窗，一庭秋色，半屋水光。'],
  ['桥边人家', '石桥那头传来碗筷声，正好赶上一餐热饭。'],
  ['柳岸渡', '柳梢拂过船篷，到了该启程的时候。'],
  ['一帆远', '托江上过路的船，捎去一封回信。'],
  ['塔上秋', '登塔回望，来时的路在水面绕了一个弯。'],
  ['枫染汀', '一树红枫照进水里，也照亮了心事。'],
  ['千峰青', '近山浓，远山淡。一路走过的故事，慢慢有了层次。'],
  ['亭听涛', '行到松亭坐下，听江水说完最后一句。'],
] as const;

export const painting = './scroll.webp';
export const paperWidth = 2000,
  paperHeight = 620;
export const partWidth = paperWidth / scenes.length;

// Describe each shared edge once. Walking the path in reverse gives the
// neighbouring piece its matching socket without stretching the landscape.
function edge(index: number, reverse = false) {
  const x = index * partWidth;
  const h = paperHeight;
  if (!index || index === scenes.length) return 'L' + x + ' ' + (reverse ? 0 : h);
  const sign = index % 2 ? 1 : -1;
  const y = [0, 320, 216, 375, 260, 337, 219, 373, 278, 355][index];
  const dir = reverse ? -1 : 1;
  const at = (dx: number, dy: number) => x + sign * dx + ' ' + (y + dir * dy);
  return (
    'L' +
    at(0, -48) +
    ' C' +
    at(0, -16) +
    ' ' +
    at(18, -39) +
    ' ' +
    at(37, -39) +
    ' C' +
    at(87, -39) +
    ' ' +
    at(87, 39) +
    ' ' +
    at(37, 39) +
    ' C' +
    at(18, 39) +
    ' ' +
    at(0, 16) +
    ' ' +
    at(0, 48) +
    ' L' +
    x +
    ' ' +
    (reverse ? 0 : h)
  );
}

export function seam(index: number) {
  return 'M' + index * partWidth + ' 0 ' + edge(index);
}
export function piece(index: number) {
  return seam(index + 1) + ' L' + index * partWidth + ' ' + paperHeight + ' ' + edge(index, true) + ' Z';
}

// Ink rises a little further with each character. Make the wet edge uneven
// so it looks like a wash on paper instead of a straight progress bar.
export function inkFront(index: number) {
  const x = index * partWidth - 84;
  let d = 'M' + x + ' 0';
  for (let i = 1; i <= 46; i++) {
    const y = (Math.sin(i * 0.42 + index) * 13 + Math.cos(i * 0.82) * 6 + Math.sin(i * 27) * 3).toFixed(1);
    d += ' L' + (x + i * 8) + ' ' + y;
  }
  return d + ' v680 h-368 Z';
}

let loaded: Promise<HTMLImageElement> | undefined;
export function scrollImage() {
  if (!loaded)
    loaded = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        loaded = undefined;
        reject(new Error('Unable to load the scroll'));
      };
      image.src = painting;
    });
  return loaded;
}

// Only artwork and a dated colophon are included in the keepsake.
export async function saveScroll() {
  const image = await scrollImage();
  const page = document.createElement('canvas');
  page.width = 2160;
  page.height = 1120;
  const ctx = page.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  ctx.fillStyle = '#faf4e6';
  ctx.fillRect(0, 0, page.width, page.height);
  ctx.strokeStyle = '#ab8a55';
  ctx.lineWidth = 2;
  ctx.strokeRect(35, 35, 2090, 1050);
  ctx.strokeRect(43, 43, 2074, 1034);
  ctx.drawImage(image, 80, 80, 2000, 800);
  ctx.strokeRect(80, 80, 2000, 800);
  ctx.fillStyle = '#203f3b';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px "Kaiti SC",KaiTi,serif';
  ctx.fillText('百字山水卷', 94, 978);
  ctx.fillStyle = '#615941';
  ctx.font = '35px "Songti SC",serif';
  ctx.fillText('十章百字，山河入画。', 470, 982);
  ctx.font = '32px Georgia,serif';
  ctx.textAlign = 'right';
  ctx.fillText(today().replaceAll('-', '  .  '), 1920, 982);
  ctx.translate(2016, 981);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#af3f28';
  ctx.fillRect(-38, -64, 76, 128);
  ctx.strokeStyle = '#af3f28';
  ctx.lineWidth = 3;
  ctx.strokeRect(-44, -70, 88, 140);
  ctx.fillStyle = '#fffbec';
  ctx.font = 'bold 49px "Songti SC",serif';
  ctx.textAlign = 'center';
  ctx.fillText('拾', 0, -27);
  ctx.fillText('字', 0, 29);
  const link = document.createElement('a');
  link.download = '拾字-百字山水卷-' + today() + '.png';
  link.href = page.toDataURL('image/png');
  document.body.append(link);
  link.click();
  link.remove();
}
